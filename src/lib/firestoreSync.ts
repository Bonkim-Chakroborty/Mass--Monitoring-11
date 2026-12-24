import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { LIMITS, makeDeductionRef } from '../utils/calculations';
import type {
  AccountTransaction,
  BazarEntry,
  Complaint,
  DailyDeductionBatch,
  DepositEntry,
  MealEntry,
  Member,
  MessSettings,
  Notice,
  RiceLog,
} from '../types/mess';

function clip(value: string | undefined, max: number): string {
  return (value ?? '').trim().slice(0, max);
}

export interface WorkspaceSnapshot {
  settings: MessSettings | null;
  members: Member[];
  meals: MealEntry[];
  deposits: DepositEntry[];
  bazars: BazarEntry[];
  riceLogs: RiceLog[];
  notices: Notice[];
  complaints: Complaint[];
  dailyDeductions: DailyDeductionBatch[];
  accountTransactions: AccountTransaction[];
}

export async function loadWorkspaceFromCloud(uid: string): Promise<WorkspaceSnapshot> {
  const fetchCollection = async <T,>(colName: string, maxDocs = 200): Promise<T[]> => {
    try {
      const q = query(
        collection(db, colName),
        where('ownerId', '==', uid),
        limit(maxDocs),
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        const { ownerId: _o, createdAt: _c, updatedAt: _u, ...rest } = data;
        return {
          id: d.id,
          ...(data.createdAt && typeof data.createdAt?.toDate === 'function'
            ? { createdAt: data.createdAt.toDate().toISOString() }
            : {}),
          ...rest,
        } as T;
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, colName);
    }
  };

  let settings: MessSettings | null = null;
  try {
    const settingsSnap = await getDoc(doc(db, 'messSettings', uid));
    if (settingsSnap.exists()) {
      const data = settingsSnap.data();
      const { ownerId: _o, createdAt: _c, updatedAt: _u, ...rest } = data;
      settings = rest as MessSettings;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `messSettings/${uid}`);
  }

  const [
    members,
    meals,
    deposits,
    bazars,
    riceLogs,
    notices,
    complaints,
    dailyDeductions,
    accountTransactions,
  ] = await Promise.all([
    fetchCollection<Member>('messMembers', 100),
    fetchCollection<MealEntry>('messMeals', 300),
    fetchCollection<DepositEntry>('messDeposits', 200),
    fetchCollection<BazarEntry>('messBazars', 200),
    fetchCollection<RiceLog>('messRiceLogs', 200),
    fetchCollection<Notice>('messNotices', 100),
    fetchCollection<Complaint>('messComplaints', 100),
    fetchCollection<DailyDeductionBatch>('messDeductions', 100),
    fetchCollection<AccountTransaction>('messAccountTransactions', 400),
  ]);

  return {
    settings,
    members,
    meals,
    deposits,
    bazars,
    riceLogs,
    notices,
    complaints,
    dailyDeductions,
    accountTransactions,
  };
}

export async function saveSettingsToCloud(uid: string, settings: MessSettings): Promise<void> {
  const path = `messSettings/${uid}`;
  const updatable = {
    messName: clip(settings.messName, LIMITS.NAME_MAX),
    managerName: clip(settings.managerName, LIMITS.NAME_MAX),
    address: clip(settings.address, LIMITS.ITEMS_MAX),
    fixedMealRate: Math.max(1, Math.round(Number(settings.fixedMealRate) || 40)),
    mealWindowOpen: clip(settings.mealWindowOpen, 5) || '06:00',
    mealWindowClose: clip(settings.mealWindowClose, 5) || '21:00',
    managerOpeningBalance: Math.max(0, Math.round(Number(settings.managerOpeningBalance) || 0)),
    monthlyFixedCost: Math.max(0, Math.round(Number(settings.monthlyFixedCost) || 0)),
    monthLabel: clip(settings.monthLabel, 40),
    riceAlertThresholdKg: Math.max(0, Math.round(Number(settings.riceAlertThresholdKg) || 0)),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = doc(db, 'messSettings', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, updatable);
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...updatable,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertMemberCloud(uid: string, member: Member, isCreate: boolean): Promise<void> {
  const path = `messMembers/${member.id}`;
  const updatable = {
    name: clip(member.name, LIMITS.NAME_MAX),
    phone: clip(member.phone, LIMITS.PHONE_MAX),
    email: clip(member.email, LIMITS.EMAIL_MAX),
    role: member.role,
    joinDate: clip(member.joinDate, 10),
    status: member.status,
    updatedAt: serverTimestamp(),
  };
  try {
    if (isCreate) {
      await setDoc(doc(db, 'messMembers', member.id), {
        ownerId: uid,
        ...updatable,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'messMembers', member.id), updatable);
    }
  } catch (error) {
    handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteMemberCloud(memberId: string): Promise<void> {
  const path = `messMembers/${memberId}`;
  try {
    await deleteDoc(doc(db, 'messMembers', memberId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertMealCloud(uid: string, meal: MealEntry, isCreate: boolean): Promise<void> {
  const path = `messMeals/${meal.id}`;
  const updatable = {
    status: meal.status,
    finalized: Boolean(meal.finalized),
    note: clip(meal.note, LIMITS.NOTE_MAX),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isCreate) {
      await setDoc(doc(db, 'messMeals', meal.id), {
        ownerId: uid,
        date: clip(meal.date, 10),
        memberId: clip(meal.memberId, 128),
        ...updatable,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'messMeals', meal.id), updatable);
    }
  } catch (error) {
    handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

/**
 * Executes an atomic Firestore transaction for the daily meal deduction:
 * - Reads `messDeductions/{deductionId}` inside the transaction to prevent duplicates.
 * - Creates the immutable batch record, finalizes every member's daily meal status,
 *   creates separate member meal deduction transactions (fixed rate each),
 *   and creates the separate manager deduction transaction (total = ON count * rate).
 * - If any read or write fails, Firestore rolls back the entire transaction atomically.
 */
export async function runAtomicDailyDeductionCloud(
  uid: string,
  params: {
    date: string;
    members: Member[];
    meals: MealEntry[];
    fixedMealRate: number;
    managerMemberId: string;
    executedBy: string;
  },
): Promise<{
  batch: DailyDeductionBatch;
  newTransactions: AccountTransaction[];
}> {
  const deductionRef = makeDeductionRef(params.date);
  const batchDocId = `${uid.slice(0, 8)}_${deductionRef}`;
  const batchRef = doc(db, 'messDeductions', batchDocId);
  const activeMembers = params.members.filter((m) => m.status === 'active');
  const onMembers = activeMembers.filter((member) => {
    const entry = params.meals.find((m) => m.date === params.date && m.memberId === member.id);
    return entry?.status === 'ON';
  });

  if (onMembers.length === 0) {
    throw new Error(`No members are marked Meal ON for ${params.date}.`);
  }

  const rate = Math.round(params.fixedMealRate);
  if (rate <= 0) {
    throw new Error('Fixed meal rate must be greater than ৳0.');
  }

  const totalAmount = onMembers.length * rate;
  const executedAt = new Date().toISOString();

  try {
    await runTransaction(db, async (tx) => {
      const existingBatch = await tx.get(batchRef);
      if (existingBatch.exists()) {
        throw new Error(`Daily deduction already executed for ${params.date} (${deductionRef}).`);
      }

      // Read all active members' meal docs before performing any writes (Firestore transaction requirement)
      const mealSnapshots = await Promise.all(
        activeMembers.map(async (member) => {
          const entry = params.meals.find((m) => m.date === params.date && m.memberId === member.id);
          const mealDocId = entry?.id ?? `${uid.slice(0, 8)}_${params.date}_${member.id}`;
          const mealRef = doc(db, 'messMeals', mealDocId);
          const snap = await tx.get(mealRef);
          return { member, entry, mealRef, snap };
        }),
      );

      // 1. Write immutable daily deduction batch lock document
      tx.set(batchRef, {
        ownerId: uid,
        date: params.date,
        mealRate: rate,
        onMemberIds: onMembers.map((m) => m.id),
        onCount: onMembers.length,
        totalAmount,
        managerMemberId: params.managerMemberId,
        executedBy: clip(params.executedBy, LIMITS.NAME_MAX) || 'Manager',
        executedAt,
        createdAt: serverTimestamp(),
      });

      // 2. Finalize every active member's daily meal status inside the same transaction
      for (const { member, entry, mealRef, snap } of mealSnapshots) {
        if (snap.exists()) {
          if (snap.data().finalized !== true) {
            tx.update(mealRef, {
              finalized: true,
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          tx.set(mealRef, {
            ownerId: uid,
            date: params.date,
            memberId: member.id,
            status: entry?.status === 'ON' ? 'ON' : 'OFF',
            finalized: true,
            note: clip(entry?.note, LIMITS.NOTE_MAX),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      // 3. Write separate immutable transaction for each Meal ON member
      for (const member of onMembers) {
        const memTxId = `${uid.slice(0, 8)}_tx_mem_${params.date}_${member.id}`;
        tx.set(doc(db, 'messAccountTransactions', memTxId), {
          ownerId: uid,
          deductionRef,
          date: params.date,
          accountType: 'member',
          memberId: member.id,
          kind: 'member_meal_deduction',
          amount: rate,
          description: clip(`Daily meal charge (${member.name}) · ${params.date}`, LIMITS.ITEMS_MAX),
          createdAt: serverTimestamp(),
        });
      }

      // 4. Write separate immutable transaction for Manager total deduction
      const mgrTxId = `${uid.slice(0, 8)}_tx_mgr_${params.date}`;
      tx.set(doc(db, 'messAccountTransactions', mgrTxId), {
        ownerId: uid,
        deductionRef,
        date: params.date,
        accountType: 'manager',
        memberId: params.managerMemberId,
        kind: 'manager_meal_deduction',
        amount: totalAmount,
        description: clip(
          `Total daily meal expense (${onMembers.length} × ৳${rate}) · ${params.date}`,
          LIMITS.ITEMS_MAX,
        ),
        createdAt: serverTimestamp(),
      });
    });

    const batch: DailyDeductionBatch = {
      id: deductionRef,
      date: params.date,
      mealRate: rate,
      onMemberIds: onMembers.map((m) => m.id),
      onCount: onMembers.length,
      totalAmount,
      managerMemberId: params.managerMemberId,
      executedBy: params.executedBy,
      executedAt,
    };

    const newTransactions: AccountTransaction[] = [
      ...onMembers.map((member) => ({
        id: `tx_mem_${params.date}_${member.id}`,
        deductionRef,
        date: params.date,
        accountType: 'member' as const,
        memberId: member.id,
        kind: 'member_meal_deduction' as const,
        amount: rate,
        description: `Daily meal charge (${member.name}) · ${params.date}`,
        createdAt: executedAt,
      })),
      {
        id: `tx_mgr_${params.date}`,
        deductionRef,
        date: params.date,
        accountType: 'manager' as const,
        memberId: params.managerMemberId,
        kind: 'manager_meal_deduction' as const,
        amount: totalAmount,
        description: `Total daily meal expense (${onMembers.length} × ৳${rate}) · ${params.date}`,
        createdAt: executedAt,
      },
    ];

    return { batch, newTransactions };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `messDeductions/${batchDocId}`);
  }
}

export async function createDepositCloud(uid: string, deposit: DepositEntry): Promise<void> {
  const path = `messDeposits/${deposit.id}`;
  try {
    await setDoc(doc(db, 'messDeposits', deposit.id), {
      ownerId: uid,
      date: clip(deposit.date, 10),
      memberId: clip(deposit.memberId, 128),
      amount: Math.max(1, Math.round(Number(deposit.amount) || 0)),
      method: deposit.method,
      note: clip(deposit.note, LIMITS.NOTE_MAX),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteDepositCloud(depositId: string): Promise<void> {
  const path = `messDeposits/${depositId}`;
  try {
    await deleteDoc(doc(db, 'messDeposits', depositId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createBazarCloud(uid: string, bazar: BazarEntry): Promise<void> {
  const path = `messBazars/${bazar.id}`;
  try {
    await setDoc(doc(db, 'messBazars', bazar.id), {
      ownerId: uid,
      date: clip(bazar.date, 10),
      shopperId: clip(bazar.shopperId, 128),
      items: clip(bazar.items, LIMITS.ITEMS_MAX),
      category: bazar.category,
      amount: Math.max(1, Math.round(Number(bazar.amount) || 0)),
      paidFrom: bazar.paidFrom,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteBazarCloud(bazarId: string): Promise<void> {
  const path = `messBazars/${bazarId}`;
  try {
    await deleteDoc(doc(db, 'messBazars', bazarId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createRiceLogCloud(uid: string, log: RiceLog): Promise<void> {
  const path = `messRiceLogs/${log.id}`;
  try {
    await setDoc(doc(db, 'messRiceLogs', log.id), {
      ownerId: uid,
      date: clip(log.date, 10),
      type: log.type,
      quantityKg: Math.max(0.1, Number(log.quantityKg) || 0),
      costBdt: Math.max(0, Math.round(Number(log.costBdt) || 0)),
      memberId: clip(log.memberId, 128),
      note: clip(log.note, LIMITS.NOTE_MAX),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteRiceLogCloud(logId: string): Promise<void> {
  const path = `messRiceLogs/${logId}`;
  try {
    await deleteDoc(doc(db, 'messRiceLogs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertNoticeCloud(uid: string, notice: Notice, isCreate: boolean): Promise<void> {
  const path = `messNotices/${notice.id}`;
  const updatable = {
    title: clip(notice.title, LIMITS.TITLE_MAX),
    body: clip(notice.body, LIMITS.BODY_MAX),
    priority: notice.priority,
    pinned: Boolean(notice.pinned),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isCreate) {
      await setDoc(doc(db, 'messNotices', notice.id), {
        ownerId: uid,
        date: clip(notice.date, 10),
        authorName: clip(notice.authorName, LIMITS.NAME_MAX),
        ...updatable,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'messNotices', notice.id), updatable);
    }
  } catch (error) {
    handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteNoticeCloud(noticeId: string): Promise<void> {
  const path = `messNotices/${noticeId}`;
  try {
    await deleteDoc(doc(db, 'messNotices', noticeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertComplaintCloud(uid: string, complaint: Complaint, isCreate: boolean): Promise<void> {
  const path = `messComplaints/${complaint.id}`;
  const updatable = {
    title: clip(complaint.title, LIMITS.TITLE_MAX),
    description: clip(complaint.description, LIMITS.BODY_MAX),
    category: complaint.category,
    status: complaint.status,
    updatedAt: serverTimestamp(),
  };
  try {
    if (isCreate) {
      await setDoc(doc(db, 'messComplaints', complaint.id), {
        ownerId: uid,
        memberId: clip(complaint.memberId, 128),
        date: clip(complaint.date, 10),
        ...updatable,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'messComplaints', complaint.id), updatable);
    }
  } catch (error) {
    handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteComplaintCloud(complaintId: string): Promise<void> {
  const path = `messComplaints/${complaintId}`;
  try {
    await deleteDoc(doc(db, 'messComplaints', complaintId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleWorkspaceToCloud(
  uid: string,
  payload: { settings: MessSettings; members: Member[] },
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'messSettings', uid), {
      ownerId: uid,
      messName: clip(payload.settings.messName, LIMITS.NAME_MAX),
      managerName: clip(payload.settings.managerName, LIMITS.NAME_MAX),
      address: clip(payload.settings.address, LIMITS.ITEMS_MAX),
      fixedMealRate: Math.max(1, Math.round(payload.settings.fixedMealRate)),
      mealWindowOpen: clip(payload.settings.mealWindowOpen, 5) || '06:00',
      mealWindowClose: clip(payload.settings.mealWindowClose, 5) || '21:00',
      managerOpeningBalance: Math.max(0, Math.round(payload.settings.managerOpeningBalance)),
      monthlyFixedCost: Math.max(0, Math.round(payload.settings.monthlyFixedCost)),
      monthLabel: clip(payload.settings.monthLabel, 40),
      riceAlertThresholdKg: Math.max(0, Math.round(payload.settings.riceAlertThresholdKg)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const m of payload.members) {
      batch.set(doc(db, 'messMembers', `${uid.slice(0, 6)}_${m.id}`), {
        ownerId: uid,
        name: clip(m.name, LIMITS.NAME_MAX),
        phone: clip(m.phone, LIMITS.PHONE_MAX),
        email: clip(m.email, LIMITS.EMAIL_MAX),
        role: m.role,
        joinDate: m.joinDate,
        status: m.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'messSettings/batch');
  }
}
