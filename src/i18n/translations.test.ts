import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatBDTLocale,
  formatChartDateLabel,
  formatMonthLabelLocale,
  formatTime12hLocale,
  toBanglaDigits,
  TRANSLATIONS,
  translateBazarCategory,
  translateComplaintCategory,
  translateComplaintStatus,
  translateMemberStatus,
  translateNoticePriority,
  translatePaidFrom,
  translatePaymentMethod,
  translateRole,
} from './translations.ts';
import { generateCsvContent } from '../utils/calculations.ts';

function collectKeys(obj: unknown, prefix = ''): string[] {
  if (Array.isArray(obj)) {
    return obj.map((_, idx) => `${prefix}[${idx}]`);
  }
  if (obj && typeof obj === 'object') {
    const out: string[] = [];
    for (const [k, v] of Object.entries(obj)) {
      const next = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === 'object') {
        out.push(...collectKeys(v, next));
      } else {
        out.push(next);
      }
    }
    return out.sort();
  }
  return [];
}

function getValueAtPath(obj: unknown, path: string): unknown {
  const tokens = path.replace(/\[(\d+)\]/g, '.$1').split('.');
  let cur: unknown = obj;
  for (const tok of tokens) {
    if (cur && typeof cur === 'object' && tok in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[tok];
    } else {
      return undefined;
    }
  }
  return cur;
}

test('English and Bangla translation dictionaries have 100% key parity and non-empty strings', () => {
  const enKeys = collectKeys(TRANSLATIONS.en);
  const bnKeys = collectKeys(TRANSLATIONS.bn);
  assert.deepEqual(bnKeys, enKeys);

  for (const key of enKeys) {
    const enVal = getValueAtPath(TRANSLATIONS.en, key);
    const bnVal = getValueAtPath(TRANSLATIONS.bn, key);
    assert.equal(typeof enVal, 'string', `en key ${key} should be string`);
    assert.equal(typeof bnVal, 'string', `bn key ${key} should be string`);
    assert.ok((enVal as string).trim().length > 0, `en key ${key} must not be empty`);
    assert.ok((bnVal as string).trim().length > 0, `bn key ${key} must not be empty`);
  }
});

test('toBanglaDigits and formatBDTLocale preserve financial values in BDT (৳)', () => {
  assert.equal(toBanglaDigits('2026-12-23'), '২০২৬-১২-২৩');
  assert.equal(formatBDTLocale(6540, 'en'), '৳6,540');
  assert.equal(formatBDTLocale(6540, 'bn'), '৳৬,৫৪০');
  assert.equal(formatBDTLocale(-240, 'bn'), '-৳২৪০');
  assert.equal(formatBDTLocale(160, 'bn', true), '+৳১৬০');
  assert.equal(formatBDTLocale(0, 'bn', true), '৳০');
});

test('formatTime12hLocale and formatChartDateLabel localize time and dates cleanly', () => {
  assert.equal(formatTime12hLocale('06:00', 'en'), '6:00 AM');
  assert.equal(formatTime12hLocale('21:00', 'en'), '9:00 PM');
  assert.equal(formatTime12hLocale('06:00', 'bn'), 'সকাল ৬:০০');
  assert.equal(formatTime12hLocale('21:00', 'bn'), 'রাত ৯:০০');
  assert.equal(formatChartDateLabel('2026-12-23', 'en'), '23 Dec');
  assert.equal(formatChartDateLabel('2026-12-23', 'bn'), '২৩ ডিসে');
  assert.equal(formatMonthLabelLocale('December 2026', 'en'), 'December 2026');
  assert.equal(formatMonthLabelLocale('December 2026', 'bn'), 'ডিসেম্বর ২০২৬');
});

test('all domain enum translators return localized Bangla labels', () => {
  assert.equal(translateRole('Manager', 'bn'), 'ম্যানেজার');
  assert.equal(translateMemberStatus('active', 'bn'), 'সক্রিয়');
  assert.equal(translateBazarCategory('Vegetables & Fish', 'bn'), 'সবজি ও মাছ');
  assert.equal(translatePaidFrom('Mess Fund', 'bn'), 'মেস ফান্ড');
  assert.equal(translatePaymentMethod('bKash', 'bn'), 'বিকাশ');
  assert.equal(translateNoticePriority('Important', 'bn'), 'জরুরি');
  assert.equal(translateComplaintCategory('Food Quality', 'bn'), 'খাবারের মান');
  assert.equal(translateComplaintStatus('Resolved', 'bn'), 'সমাধান হয়েছে');
});

test('generateCsvContent localizes headers and role/status values for Bangla', () => {
  const csvBn = generateCsvContent(
    [
      {
        member: {
          id: 'm1',
          name: 'Arifur Rahman',
          phone: '017',
          email: '',
          role: 'Manager',
          joinDate: '2026-12-01',
          status: 'active',
        },
        totalMeals: 7,
        deductedMeals: 6,
        totalDeposits: 3500,
        mealCost: 240,
        fixedCost: 450,
        totalCost: 690,
        balance: 2810,
      },
    ],
    40,
    'bn',
  );
  assert.ok(csvBn.includes('সদস্যের নাম'));
  assert.ok(csvBn.includes('ম্যানেজার'));
  assert.ok(csvBn.includes('সক্রিয়'));
  assert.ok(csvBn.includes('2810')); // Raw numeric BDT value preserved!
});
