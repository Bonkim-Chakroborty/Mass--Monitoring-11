import type {
  BazarCategory,
  ComplaintCategory,
  ComplaintStatus,
  DepositEntry,
  MemberRole,
  MemberStatus,
  NoticePriority,
} from '../types/mess';

export type Language = 'en' | 'bn';

export interface TranslationDict {
  app: {
    brandName: string;
    pageTitle: string;
    syncingCloud: string;
    languageLabel: string;
    englishOption: string;
    banglaOption: string;
    closeDialog: string;
    cancel: string;
    save: string;
    delete: string;
    edit: string;
    all: string;
    date: string;
    note: string;
    status: string;
    action: string;
    actions: string;
    amount: string;
    member: string;
    unknownMember: string;
    messStore: string;
    refPrefix: string;
    currencySymbol: string;
    kgUnit: string;
    daysUnit: string;
  };
  nav: {
    mainNavigationAria: string;
    openMenuAria: string;
    closeMenuAria: string;
    closeOverlayAria: string;
    dashboard: string;
    members: string;
    meals: string;
    money: string;
    bazar: string;
    rice: string;
    transactions: string;
    notices: string;
    complaints: string;
    noticesComplaints: string;
    dues: string;
    budget: string;
    receipts: string;
    notifications: string;
    activityLog: string;
    reports: string;
    approvals: string;
    rolePermissions: string;
    adminDashboard: string;
    systemSettings: string;
    myDashboard: string;
    myMeal: string;
    myAccount: string;
    mealHistory: string;
    paymentsReceipts: string;
    myProfile: string;
    settings: string;
    logout: string;
  };
  topBar: {
    searchLabel: string;
    searchPlaceholder: string;
    noMatches: string;
    notifications: string;
    itemsCount: string;
    allCaughtUp: string;
    lowRiceAlert: string;
    lowRiceDetail: string;
    complaintPrefix: string;
    pinnedNoticePrefix: string;
    cloudSynced: string;
    messManagerRole: string;
    localPreview: string;
    signInCloud: string;
    syncedFirestore: string;
  };
  auth: {
    signedOutSubtitle: string;
    signInGoogle: string;
    continueDashboard: string;
  };
  errors: {
    renderFallback: string;
    quotaReached: string;
    unableToLoad: string;
    reloadApp: string;
    couldNotLoadCloud: string;
    signInCancelled: string;
    noManagerFound: string;
    couldNotExecuteDeduction: string;
    rateMustBePositive: string;
    noOnMembers: string;
    alreadyDeductedError: string;
    managerNotFound: string;
    simulatedFailure: string;
  };
  toasts: {
    signedInCloud: string;
    addedMember: string;
    updatedMember: string;
    removedMember: string;
    listLockedDeducted: string;
    allSetStatus: string;
    deductionSuccess: string;
    mealWindowUpdated: string;
    depositRecorded: string;
    depositDeleted: string;
    bazarSaved: string;
    bazarRemoved: string;
    riceStockAdded: string;
    riceUsageLogged: string;
    riceLogDeleted: string;
    noticePublished: string;
    noticeDeleted: string;
    complaintSubmitted: string;
    complaintStatusUpdated: string;
    complaintDeleted: string;
    sampleMembersLoaded: string;
    previewReset: string;
    settingsSaved: string;
  };
  roles: Record<MemberRole, string>;
  memberStatuses: Record<MemberStatus, string>;
  bazarCategories: Record<BazarCategory, string>;
  paidFrom: Record<'Mess Fund' | 'Personal', string>;
  paymentMethods: Record<DepositEntry['method'], string>;
  noticePriorities: Record<NoticePriority, string>;
  complaintCategories: Record<ComplaintCategory, string>;
  complaintStatuses: Record<ComplaintStatus, string>;
  txCategories: {
    deposit: string;
    riceStock: string;
    memberDeduction: string;
    managerDeduction: string;
  };
  txSources: {
    messFund: string;
    managerAccount: string;
    memberAccount: string;
  };
  dashboard: {
    overviewTitle: string;
    windowLabel: string;
    fixedRateLabel: string;
    addBazarExpense: string;
    statsAria: string;
    totalMembers: string;
    registeredSub: string;
    todayMealOn: string;
    dailyTotalSub: string;
    todayMealOff: string;
    dayLockedDeducted: string;
    windowOpen: string;
    windowLocked: string;
    totalBalance: string;
    mgrShortSub: string;
    todayMealCollection: string;
    fixedRateSub: string;
    monthlyExpenses: string;
    deductedSub: string;
    chartMemberActivity: string;
    chartDailyMeals: string;
    chartIncomeVsExpenses: string;
    chartSubtitle: string;
    chartTabAria: string;
    tabFinance: string;
    tabMeals: string;
    tabActivity: string;
    depositsLegend: string;
    expensesLegend: string;
    totalOnDays7d: string;
    dailyActiveLegend: string;
    tooltipExpense: string;
    tooltipOnMembers: string;
    tooltipDailyMealOn: string;
    tooltipMembers: string;
    tooltipMealOn: string;
    collectionOverviewTitle: string;
    ofCollectedSub: string;
    openMoneyAria: string;
    spentLabel: string;
    balanceLeft: string;
    totalExpenses: string;
    noData: string;
    todayMealStatusTitle: string;
    singleRatioSub: string;
    openMealsAria: string;
    membersUnit: string;
    mealOnLabel: string;
    mealOffLabel: string;
    countMembers: string;
    todayMealListTitle: string;
    finalizedDeducted: string;
    perOnRate: string;
    manage: string;
    chargeCol: string;
    dailyStatusCol: string;
    statusOn: string;
    statusOff: string;
    recentTransactionsTitle: string;
    recentTransactionsSub: string;
    viewAll: string;
    recentComplaintsTitle: string;
    memberFeedbackSub: string;
    recentNoticesTitle: string;
    messAnnouncementsSub: string;
    noNotices: string;
    pinnedLabel: string;
    samplePreviewBadge: string;
    totalMemberBalance: string;
    todayMealOnListTitle: string;
    noComplaints: string;
    resolve: string;
  };
  members: {
    title: string;
    subtitle: string;
    addMember: string;
    filterLabel: string;
    searchPlaceholder: string;
    filterAll: string;
    filterActive: string;
    filterInactive: string;
    emptyState: string;
    addFirstMember: string;
    colMember: string;
    colRoleJoined: string;
    colMeals: string;
    colDeposits: string;
    colBalance: string;
    colStatus: string;
    colActions: string;
    editAria: string;
    removeAria: string;
    modalEditTitle: string;
    modalAddTitle: string;
    validationName: string;
    validationPhone: string;
    validationDeposit: string;
    fieldFullName: string;
    placeholderName: string;
    fieldPhone: string;
    placeholderPhone: string;
    fieldJoinDate: string;
    fieldEmail: string;
    placeholderEmail: string;
    fieldRole: string;
    fieldStatus: string;
    fieldOpeningDeposit: string;
    placeholderDeposit: string;
    saveChanges: string;
  };
  meals: {
    title: string;
    subtitlePrefix: string;
    subtitleSuffix: string;
    selectDateLabel: string;
    allOn: string;
    allOff: string;
    statusFinalizedLocked: string;
    statusWindowOpen: string;
    statusWindowExpired: string;
    nowLabel: string;
    overrideOn: string;
    overrideOff: string;
    openingTime: string;
    closingTime: string;
    updateWindow: string;
    atomicTitle: string;
    onMembersFormula: string;
    completedSummary: string;
    pendingSummary: string;
    permanentLockActive: string;
    cannotRunTwice: string;
    alreadyDeducted: string;
    processing: string;
    lockAndDeduct: string;
    listTitle: string;
    listSummary: string;
    lockedOutsideWindow: string;
    colMember: string;
    colRole: string;
    colDailyStatus: string;
    colCharge: string;
    colAccountState: string;
    toggleAria: string;
    mealOn: string;
    mealOff: string;
    stateDeductedOnce: string;
    stateNotCharged: string;
    statePending: string;
    stateNoCharge: string;
    auditLogTitle: string;
    auditLogSubtitle: string;
    colDateRef: string;
    colFinalOnMembers: string;
    colRate: string;
    colManagerDebit: string;
    colExecutedBy: string;
    auditOnCount: string;
  };
  money: {
    title: string;
    subtitle: string;
    recordDeposit: string;
    managerBalanceCard: string;
    managerBalanceSub: string;
    totalCollectedCard: string;
    totalMemberDebitsCard: string;
    totalDueCard: string;
    balancesTableTitle: string;
    balancesTableSubtitle: string;
    colMember: string;
    colDeposits: string;
    colMealDebits: string;
    colFixed: string;
    colBalance: string;
    deductedDaysSub: string;
    depositHistoryTitle: string;
    emptyDeposits: string;
    deleteDepositAria: string;
    modalTitle: string;
    validationMember: string;
    validationAmount: string;
    fieldMember: string;
    fieldAmount: string;
    placeholderAmount: string;
    fieldMethod: string;
    fieldDate: string;
    fieldNote: string;
    placeholderNote: string;
    saveDeposit: string;
  };
  bazar: {
    title: string;
    subtitle: string;
    addEntry: string;
    allCategories: string;
    emptyState: string;
    colDate: string;
    colItems: string;
    colShopper: string;
    colCategorySource: string;
    colAmount: string;
    colAction: string;
    deleteAria: string;
    modalTitle: string;
    validationItems: string;
    validationAmount: string;
    fieldItems: string;
    placeholderItems: string;
    fieldAmount: string;
    placeholderAmount: string;
    fieldDate: string;
    fieldShopper: string;
    fieldPaidFrom: string;
    fieldCategory: string;
    saveExpense: string;
  };
  rice: {
    title: string;
    subtitle: string;
    logUsage: string;
    addStock: string;
    remainingStock: string;
    lowSuffix: string;
    totalStockedIn: string;
    consumedSoFar: string;
    estimatedDaysLeft: string;
    reserveLabel: string;
    avgDailyUse: string;
    logTitle: string;
    colDate: string;
    colEntry: string;
    colNote: string;
    colQuantity: string;
    colCost: string;
    colAction: string;
    entryStockAdded: string;
    entryConsumed: string;
    deleteAria: string;
    modalAddTitle: string;
    modalUsageTitle: string;
    validationQty: string;
    validationCost: string;
    defaultPurchaseNote: string;
    defaultCookingNote: string;
    fieldQty: string;
    fieldDate: string;
    fieldCost: string;
    fieldPurchasedBy: string;
    fieldNote: string;
    placeholderStockNote: string;
    placeholderUsageNote: string;
    saveEntry: string;
  };
  transactions: {
    title: string;
    depositsLabel: string;
    debitsLabel: string;
    tabAll: string;
    tabDeposits: string;
    tabMemberDebits: string;
    tabManagerDebits: string;
    tabBazar: string;
    tabRice: string;
    searchLabel: string;
    searchPlaceholder: string;
    emptyState: string;
    colDate: string;
    colDescRef: string;
    colAccount: string;
    colCategory: string;
    colAmount: string;
    defaultDepositTitle: string;
    ricePurchaseTitle: string;
    memberMealChargeDesc: string;
    managerMealExpenseDesc: string;
  };
  notices: {
    title: string;
    subtitle: string;
    postNotice: string;
    emptyState: string;
    pinnedPrefix: string;
    postedBy: string;
    pinAria: string;
    unpinAria: string;
    deleteAria: string;
    modalTitle: string;
    validationRequired: string;
    fieldTitle: string;
    placeholderTitle: string;
    fieldMessage: string;
    placeholderMessage: string;
    fieldPriority: string;
    pinToTop: string;
    publishNotice: string;
  };
  complaints: {
    title: string;
    subtitle: string;
    logComplaint: string;
    filterAll: string;
    emptyState: string;
    submittedByLine: string;
    statusSelectAria: string;
    deleteAria: string;
    modalTitle: string;
    validationRequired: string;
    fieldSubject: string;
    placeholderSubject: string;
    fieldSubmittedBy: string;
    fieldCategory: string;
    fieldDetails: string;
    placeholderDetails: string;
    submit: string;
  };
  reports: {
    title: string;
    subtitle: string;
    printPdf: string;
    exportingPdf: string;
    pdfDownloaded: string;
    pdfFailed: string;
    exportCsv: string;
    fixedRateCard: string;
    totalOnDaysSub: string;
    managerDeductedCard: string;
    balanceSub: string;
    totalDepositsCard: string;
    memberDebitsSub: string;
    purchasesCard: string;
    fixedChargesSub: string;
    sheetTitle: string;
    colMember: string;
    colDeductedDays: string;
    colMealDebits: string;
    colFixedCost: string;
    colTotalCost: string;
    colDeposits: string;
    colFinalSettlement: string;
    refundLabel: string;
    dueLabel: string;
    csvFilenameSuffix: string;
    csvHeaders: string[];
    printGeneratedNote: string;
  };
  settings: {
    title: string;
    subtitle: string;
    cloudConnectedTitle: string;
    cloudConnectTitle: string;
    cloudConnectedDesc: string;
    cloudConnectDesc: string;
    loadSampleMembers: string;
    configTitle: string;
    fieldMessName: string;
    fieldManagerName: string;
    fieldAddress: string;
    fieldFixedMealRate: string;
    fieldManagerOpeningBalance: string;
    fieldWindowOpen: string;
    fieldWindowClose: string;
    fieldMonthLabel: string;
    fieldMonthlyFixedCost: string;
    fieldRiceThreshold: string;
    validationNamesRequired: string;
    validationRatePositive: string;
    saveSettings: string;
    resetPreviewData: string;
    languageSectionTitle: string;
    languageSectionDesc: string;
  };
  phase3Auth: {
    openSignIn: string;
    signedInAs: string;
    tabLogin: string;
    tabSetup: string;
    tabRegister: string;
    tabPassword: string;
    titleLogin: string;
    titleSetup: string;
    titleRegister: string;
    titlePassword: string;
    setupHint: string;
    usernameLabel: string;
    displayNameLabel: string;
    phoneLabel: string;
    emailLabel: string;
    passwordLabel: string;
    currentPasswordLabel: string;
    newPasswordLabel: string;
    submitLogin: string;
    submitSetup: string;
    submitRegister: string;
    submitPassword: string;
    googleButton: string;
    orDivider: string;
    logoutButton: string;
    closeAria: string;
    registerSuccess: string;
    passwordSuccess: string;
  };
  authPages: {
    brandSubtitle: string;
    roleSuperAdmin: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    confirmPasswordLabel: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    addressLabel: string;
    addressPlaceholder: string;
    requestedRoleLabel: string;
    requestedRoleMember: string;
    requestedRoleManager: string;
    setupSecretLabel: string;
    setupSecretPlaceholder: string;
    currentPasswordLabel: string;
    newPasswordLabel: string;
    showPassword: string;
    hidePassword: string;
    loginTitle: string;
    loginSubtitle: string;
    loginSubmit: string;
    forgotPasswordLink: string;
    noAccountPrompt: string;
    createAccountLink: string;
    superAdminPortalLink: string;
    backToLogin: string;
    superAdminTitle: string;
    superAdminSubtitle: string;
    superAdminBadge: string;
    superAdminLoginSubmit: string;
    superAdminSetupTitle: string;
    superAdminSetupSubtitle: string;
    superAdminSetupNotice: string;
    superAdminSetupSubmit: string;
    superAdminLockedBanner: string;
    registerTitle: string;
    registerSubtitle: string;
    registerApprovalNote: string;
    registerSubmit: string;
    alreadyHaveAccount: string;
    passwordMismatchError: string;
    forgotTitle: string;
    forgotSubtitle: string;
    forgotSubmit: string;
    forgotSentNotice: string;
    resetTokenHint: string;
    goToResetLink: string;
    resetTitle: string;
    resetSubtitle: string;
    resetTokenLabel: string;
    resetSubmit: string;
    resetSuccessNotice: string;
    pendingTitle: string;
    pendingSubtitle: string;
    pendingHint: string;
    pendingApplicantLabel: string;
    pendingRoleLabel: string;
    checkStatusButton: string;
    rejectedTitle: string;
    rejectedSubtitle: string;
    rejectedNoteLabel: string;
    rejectedHint: string;
    logoutConfirmTitle: string;
    logoutConfirmDesc: string;
    logoutCancel: string;
    logoutConfirmButton: string;
    signingOut: string;
    checkingSession: string;
    roleRestrictedTitle: string;
    roleRestrictedDesc: string;
    goToMyDashboard: string;
  };
  approvals: {
    pageTitle: string;
    pageSubtitle: string;
    tabPendingMembers: string;
    tabPendingManagers: string;
    tabApproved: string;
    tabRejected: string;
    emptyList: string;
    colApplicant: string;
    colRoleRequested: string;
    colContact: string;
    colSubmitted: string;
    colStatus: string;
    colActions: string;
    statusPending: string;
    statusApproved: string;
    statusRejected: string;
    detailsTitle: string;
    fieldFullName: string;
    fieldEmail: string;
    fieldPhone: string;
    fieldAddress: string;
    fieldRequestedRole: string;
    fieldCurrentRole: string;
    fieldSubmittedAt: string;
    fieldReviewedAt: string;
    fieldExistingNote: string;
    reviewNoteLabel: string;
    reviewNotePlaceholder: string;
    approveButton: string;
    rejectButton: string;
    approvedToast: string;
    rejectedToast: string;
    pendingBadgeCount: string;
    refreshButton: string;
    selectApplicantPrompt: string;
    managerApprovalWarning: string;
    memberApprovalNote: string;
    superAdminOnlyNotice: string;
  };
  memberPortal: {
    welcomeTitle: string;
    welcomeSubtitle: string;
    cardBalance: string;
    cardDeposited: string;
    cardMealCost: string;
    cardTodayMeal: string;
    cardMealRate: string;
    cardCurrentDue: string;
    mealOnLabel: string;
    mealOffLabel: string;
    mealNotSet: string;
    windowOpenLabel: string;
    windowClosedLabel: string;
    finalizedLabel: string;
    turnMealOn: string;
    turnMealOff: string;
    mealWindowHours: string;
    mealLockedHint: string;
    mealUpdatedNotice: string;
    recentTransactionsTitle: string;
    latestNoticesTitle: string;
    noTransactionsYet: string;
    noMealsYet: string;
    noNoticesYet: string;
    noComplaintsYet: string;
    noNotificationsYet: string;
    accountTitle: string;
    accountSubtitle: string;
    totalOtherCharges: string;
    mealHistoryTitle: string;
    mealHistorySubtitle: string;
    colDate: string;
    colStatus: string;
    colLocked: string;
    colNote: string;
    lockedYes: string;
    lockedNo: string;
    paymentsTitle: string;
    paymentsSubtitle: string;
    colRef: string;
    colType: string;
    colAmount: string;
    colBalanceAfter: string;
    noticesTitle: string;
    noticesSubtitle: string;
    pinnedLabel: string;
    notificationsTitle: string;
    notificationsSubtitle: string;
    complaintsTitle: string;
    complaintsSubtitle: string;
    submitComplaintTitle: string;
    complaintTitleLabel: string;
    complaintCategoryLabel: string;
    complaintDescLabel: string;
    complaintSubmitBtn: string;
    complaintSubmittedNotice: string;
    resolutionNoteLabel: string;
    profileTitle: string;
    profileSubtitle: string;
    fieldRole: string;
    fieldStatus: string;
    fieldPhone: string;
    fieldAddress: string;
    changePasswordBtn: string;
    settingsTitle: string;
    settingsSubtitle: string;
    securitySectionTitle: string;
    securitySectionDesc: string;
    noLinkedMemberWarning: string;
    viewAllLink: string;
    loadingText: string;
    personalNote: string;
  };
  assistantPortal: {
    title: string;
    subtitle: string;
    assignedModulesHeading: string;
    noModulesTitle: string;
    noModulesDesc: string;
    openModuleBtn: string;
    personalSectionHeading: string;
    badgeAssigned: string;
  };
  adminRoles: {
    pageTitle: string;
    pageSubtitle: string;
    colUser: string;
    colRole: string;
    colStatus: string;
    colPermissions: string;
    saveRoleBtn: string;
    savePermsBtn: string;
    activeLabel: string;
    inactiveLabel: string;
    lockedOwnerLabel: string;
    superAdminOnlyWarning: string;
    updatedRoleToast: string;
    updatedPermsToast: string;
    updatedStatusToast: string;
    selectUserPrompt: string;
    nonDelegableNote: string;
    assistantNote: string;
  };
  phase1: {
    homeBreadcrumb: string;
    statusInDevelopment: string;
    statusReadOnlyPreview: string;
    apiNotConnectedNote: string;
    devPlaceholderAuth: string;
    rolePreviewLabel: string;
    roleAdmin: string;
    roleManager: string;
    roleAssistantManager: string;
    roleMember: string;
    backToDashboard: string;
    plannedEndpointsHeading: string;
    plannedCapabilitiesHeading: string;
    mandatoryRulesNote: string;
    tabNotices: string;
    tabComplaints: string;
    noticesComplaintsTitle: string;
    noticesComplaintsSubtitle: string;
    duesTitle: string;
    duesSubtitle: string;
    duesDesc: string;
    duesCaps: string[];
    budgetTitle: string;
    budgetSubtitle: string;
    budgetDesc: string;
    budgetCaps: string[];
    receiptsTitle: string;
    receiptsSubtitle: string;
    receiptsDesc: string;
    receiptsCaps: string[];
    notificationsTitle: string;
    notificationsSubtitle: string;
    notificationsDesc: string;
    notificationsCaps: string[];
    notificationsLivePreviewTitle: string;
    notificationsEmpty: string;
    activityLogTitle: string;
    activityLogSubtitle: string;
    activityLogDesc: string;
    activityLogCaps: string[];
    activityLogAuditPreviewTitle: string;
    activityLogEmpty: string;
    colDate: string;
    colRef: string;
    colAction: string;
    colAmount: string;
    colExecutedBy: string;
    auditBatchSummary: string;
    openNotificationsPage: string;
    emptyStateDefault: string;
    goToRelatedModule: string;
  };
  phase4: {
    common: {
      loading: string;
      retry: string;
      close: string;
      save: string;
      saving: string;
      cancel: string;
      search: string;
      filterAll: string;
      month: string;
      dateFrom: string;
      dateTo: string;
      previous: string;
      next: string;
      pageOf: string;
      noData: string;
      exportCsv: string;
      downloadPdf: string;
      print: string;
      view: string;
      actions: string;
      status: string;
      notes: string;
      reference: string;
    };
    notifications: {
      title: string;
      subtitle: string;
      liveConnected: string;
      tabAll: string;
      tabMeal: string;
      tabFinancial: string;
      tabSystem: string;
      unreadOnly: string;
      showArchived: string;
      markAllRead: string;
      markRead: string;
      markUnread: string;
      archive: string;
      unarchive: string;
      remove: string;
      openLink: string;
      unreadBadge: string;
      empty: string;
      preferencesTitle: string;
      preferencesBtn: string;
      prefMeal: string;
      prefFinancial: string;
      prefSystem: string;
      prefReminders: string;
      prefEmail: string;
      prefPush: string;
      prefSms: string;
      pushNotice: string;
      prefsSaved: string;
      allMarkedRead: string;
    };
    due: {
      title: string;
      subtitle: string;
      totalDue: string;
      totalPaid: string;
      partialCount: string;
      unpaidCount: string;
      tabMembers: string;
      tabHistory: string;
      searchPlaceholder: string;
      statusPaid: string;
      statusPartial: string;
      statusUnpaid: string;
      sendReminders: string;
      remindersSent: string;
      colMember: string;
      colPrevDue: string;
      colNewCharges: string;
      colPayments: string;
      colCurrentDue: string;
      colLastPayment: string;
      colStatus: string;
      recordPayment: string;
      viewStatement: string;
      modalTitle: string;
      fieldAmount: string;
      fieldMethod: string;
      fieldDate: string;
      fieldRef: string;
      fieldNotes: string;
      submitPayment: string;
      paymentSuccess: string;
      statementTitle: string;
      ledgerTxTitle: string;
      receiptsTitle: string;
      advanceCredit: string;
      emptyMembers: string;
      emptyHistory: string;
      colReceipt: string;
    };
    activity: {
      title: string;
      subtitle: string;
      immutableBadge: string;
      searchPlaceholder: string;
      roleAll: string;
      moduleAll: string;
      colTime: string;
      colActor: string;
      colRole: string;
      colModule: string;
      colAction: string;
      colSummary: string;
      colIp: string;
      detailsTitle: string;
      previousValue: string;
      newValue: string;
      empty: string;
      scopeGlobal: string;
      scopeManagement: string;
      scopeSelf: string;
      redactedNote: string;
    };
    budget: {
      title: string;
      subtitle: string;
      createBudget: string;
      editBudget: string;
      totalBudget: string;
      actualExpenses: string;
      remainingBudget: string;
      usagePercent: string;
      mealRefTitle: string;
      mealRefHint: string;
      chartTitle: string;
      chartAllocated: string;
      chartActual: string;
      chartPrevMonth: string;
      compareTitle: string;
      alertOk: string;
      alertWarning: string;
      alertOverspent: string;
      catBazar: string;
      catRice: string;
      catOther: string;
      catMaintenance: string;
      catEmergency: string;
      prevMonthLabel: string;
      modalTitleCreate: string;
      modalTitleEdit: string;
      fieldMonth: string;
      fieldExpectedIncome: string;
      fieldExpectedExpenses: string;
      fieldNotes: string;
      categoriesHeading: string;
      saveSuccess: string;
      empty: string;
      noBudgetForMonth: string;
      remainingLabel: string;
    };
    receipts: {
      title: string;
      subtitle: string;
      searchPlaceholder: string;
      verifyTitle: string;
      verifyPlaceholder: string;
      verifyBtn: string;
      verifyValid: string;
      verifyInvalid: string;
      colReceiptNo: string;
      colMember: string;
      colDate: string;
      colMethod: string;
      colAmount: string;
      colStatus: string;
      confirmed: string;
      previewTitle: string;
      receivedFrom: string;
      receivedBy: string;
      paymentMethod: string;
      previousDue: string;
      remainingDue: string;
      txReference: string;
      pdfNote: string;
      empty: string;
      authorizedSignature: string;
      officialReceipt: string;
      verifiedBadge: string;
    };
  };
}

export const TRANSLATIONS: Record<Language, TranslationDict> = {
  en: {
    app: {
      brandName: 'MESS MANAGER',
      pageTitle: 'MESS MANAGER — Smart Mess Dashboard',
      syncingCloud: 'Syncing your mess workspace from Firestore...',
      languageLabel: 'Language',
      englishOption: 'EN',
      banglaOption: 'বাংলা',
      closeDialog: 'Close dialog',
      cancel: 'Cancel',
      save: 'Save',
      delete: 'Delete',
      edit: 'Edit',
      all: 'All',
      date: 'Date',
      note: 'Note',
      status: 'Status',
      action: 'Action',
      actions: 'Actions',
      amount: 'Amount',
      member: 'Member',
      unknownMember: 'Unknown Member',
      messStore: 'Mess Store',
      refPrefix: 'Ref',
      currencySymbol: '৳',
      kgUnit: 'kg',
      daysUnit: 'days',
    },
    nav: {
      mainNavigationAria: 'Main navigation',
      openMenuAria: 'Open navigation menu',
      closeMenuAria: 'Close navigation menu',
      closeOverlayAria: 'Close overlay',
      dashboard: 'Dashboard',
      members: 'Members',
      meals: 'Meal Management',
      money: 'Money Management',
      bazar: 'Bazar Management',
      rice: 'Rice Management',
      transactions: 'Transactions',
      notices: 'Notices',
      complaints: 'Complaints',
      noticesComplaints: 'Notices & Complaints',
      dues: 'Due Management',
      budget: 'Monthly Budget',
      receipts: 'Payment Receipts',
      notifications: 'Notifications',
      activityLog: 'Activity Log',
      reports: 'Reports & Analytics',
      approvals: 'Approval Center',
      rolePermissions: 'Roles & Permissions',
      adminDashboard: 'Admin Dashboard',
      systemSettings: 'System Settings',
      myDashboard: 'My Dashboard',
      myMeal: 'My Meal',
      myAccount: 'My Account',
      mealHistory: 'Meal History',
      paymentsReceipts: 'Payments & Receipts',
      myProfile: 'My Profile',
      settings: 'Settings',
      logout: 'Logout',
    },
    topBar: {
      searchLabel: 'Search members, transactions, notices',
      searchPlaceholder: 'Search members, bazar, transactions...',
      noMatches: 'No matching records for "{query}"',
      notifications: 'Notifications',
      itemsCount: '{count} items',
      allCaughtUp: 'All caught up.',
      lowRiceAlert: 'Low rice stock alert',
      lowRiceDetail: '{remaining} kg remaining (threshold {threshold} kg)',
      complaintPrefix: 'Complaint: {title}',
      pinnedNoticePrefix: 'Pinned notice: {title}',
      cloudSynced: 'Cloud synced',
      messManagerRole: 'Mess Manager',
      localPreview: 'Local preview workspace',
      signInCloud: 'Sign in to Cloud Sync',
      syncedFirestore: 'Synced with Firestore',
    },
    auth: {
      signedOutSubtitle:
        'You have signed out of your workspace. Sign in with Google to sync your mess records or continue with the preview dashboard.',
      signInGoogle: 'Sign in with Google',
      continueDashboard: 'Continue to Dashboard',
    },
    errors: {
      renderFallback: 'Something went wrong while rendering the workspace.',
      quotaReached:
        'Daily database quota has been reached. Please try again tomorrow after midnight Pacific.',
      unableToLoad: 'Unable to load MESS MANAGER',
      reloadApp: 'Reload App',
      couldNotLoadCloud: 'Could not load cloud data. Check connection.',
      signInCancelled: 'Google sign-in was cancelled or blocked.',
      noManagerFound: 'No manager member found to deduct from.',
      couldNotExecuteDeduction: 'Could not execute daily deduction.',
      rateMustBePositive: 'Fixed meal rate must be greater than ৳0.',
      noOnMembers: 'No members are marked Meal ON for {date}. Nothing to deduct.',
      alreadyDeductedError: 'Daily deduction already completed for {date} ({ref}).',
      managerNotFound: 'Authorized manager account not found.',
      simulatedFailure: 'Simulated transaction failure — entire deduction rolled back.',
    },
    toasts: {
      signedInCloud: 'Signed in to Google Cloud Sync.',
      addedMember: 'Added {name}.',
      updatedMember: 'Updated {name}.',
      removedMember: 'Removed {name}.',
      listLockedDeducted: 'Daily meal list is locked & already deducted.',
      allSetStatus: 'All active members set to Meal {status}.',
      deductionSuccess: 'Deducted {rate} × {count} = {total}.',
      mealWindowUpdated: 'Meal window updated ({open} – {close}).',
      depositRecorded: 'Deposit recorded.',
      depositDeleted: 'Deposit deleted.',
      bazarSaved: 'Bazar expense saved.',
      bazarRemoved: 'Bazar entry removed.',
      riceStockAdded: 'Rice stock added.',
      riceUsageLogged: 'Rice usage logged.',
      riceLogDeleted: 'Rice log deleted.',
      noticePublished: 'Notice published.',
      noticeDeleted: 'Notice deleted.',
      complaintSubmitted: 'Complaint submitted.',
      complaintStatusUpdated: 'Marked as {status}.',
      complaintDeleted: 'Complaint deleted.',
      sampleMembersLoaded: 'Sample members loaded to your cloud workspace.',
      previewReset: 'Preview workspace reset.',
      settingsSaved: 'Settings saved successfully.',
    },
    roles: {
      Manager: 'Manager',
      'Assistant Manager': 'Assistant Manager',
      Member: 'Member',
    },
    memberStatuses: {
      active: 'Active',
      inactive: 'Inactive',
    },
    bazarCategories: {
      'Vegetables & Fish': 'Vegetables & Fish',
      'Meat & Poultry': 'Meat & Poultry',
      'Grocery & Spices': 'Grocery & Spices',
      'Cooking Oil & Gas': 'Cooking Oil & Gas',
      Utilities: 'Utilities',
      Other: 'Other',
    },
    paidFrom: {
      'Mess Fund': 'Mess Fund',
      Personal: 'Personal',
    },
    paymentMethods: {
      Cash: 'Cash',
      bKash: 'bKash',
      Nagad: 'Nagad',
      Bank: 'Bank',
    },
    noticePriorities: {
      Normal: 'Normal',
      Important: 'Important',
    },
    complaintCategories: {
      'Food Quality': 'Food Quality',
      'Bazar & Cost': 'Bazar & Cost',
      Hygiene: 'Hygiene',
      Timing: 'Timing',
      Other: 'Other',
    },
    complaintStatuses: {
      Open: 'Open',
      'In Review': 'In Review',
      Resolved: 'Resolved',
    },
    txCategories: {
      deposit: 'Deposit',
      riceStock: 'Rice Stock',
      memberDeduction: 'Member Meal Deduction',
      managerDeduction: 'Manager Deduction',
    },
    txSources: {
      messFund: 'Mess Fund',
      managerAccount: 'Manager Account',
      memberAccount: 'Member Account',
    },
    dashboard: {
      overviewTitle: '{messName} Overview',
      windowLabel: 'Window {open} – {close}',
      fixedRateLabel: 'Fixed rate {rate}/meal',
      addBazarExpense: 'Add Bazar Expense',
      statsAria: 'Key mess statistics',
      totalMembers: 'Total Members',
      registeredSub: '{count} registered',
      todayMealOn: "Today's Meal ON",
      dailyTotalSub: '{total} daily total',
      todayMealOff: "Today's Meal OFF",
      dayLockedDeducted: 'Day locked & deducted',
      windowOpen: 'Window open',
      windowLocked: 'Window locked',
      totalBalance: 'Total Balance',
      mgrShortSub: 'Mgr: {amount}',
      todayMealCollection: "Today's Meal Collection",
      fixedRateSub: 'Fixed rate {rate}',
      monthlyExpenses: 'Monthly Expenses',
      deductedSub: 'Deducted {amount}',
      chartMemberActivity: 'Member Activity',
      chartDailyMeals: 'Daily Meal Statistics',
      chartIncomeVsExpenses: 'Income vs Expenses',
      chartSubtitle: 'Daily meal count & accounting · {month}',
      chartTabAria: 'Analytics view selector',
      tabFinance: 'Income vs Expenses',
      tabMeals: 'Daily Meals',
      tabActivity: 'Member Activity',
      depositsLegend: 'Deposits:',
      expensesLegend: 'Expenses:',
      totalOnDays7d: 'Total Meal ON days (7d):',
      dailyActiveLegend: 'Daily active members with Meal ON',
      tooltipExpense: 'Meal / Bazar Expense',
      tooltipOnMembers: '{count} ON members',
      tooltipDailyMealOn: 'Daily Meal ON',
      tooltipMembers: '{count} members',
      tooltipMealOn: 'Meal ON',
      collectionOverviewTitle: 'Meal Collection Overview',
      ofCollectedSub: 'Of {amount} collected',
      openMoneyAria: 'Open Money Management',
      spentLabel: 'spent',
      balanceLeft: 'Balance Left',
      totalExpenses: 'Total Expenses',
      noData: 'No Data',
      todayMealStatusTitle: "Today's Meal Status",
      singleRatioSub: 'Single daily ON/OFF ratio',
      openMealsAria: 'Open Meal Management',
      membersUnit: 'members',
      mealOnLabel: 'Meal ON',
      mealOffLabel: 'Meal OFF',
      countMembers: '{count} members',
      todayMealListTitle: "Today's Meal List",
      finalizedDeducted: 'Finalized & deducted',
      perOnRate: '{rate} per ON',
      manage: 'Manage',
      chargeCol: 'Charge',
      dailyStatusCol: 'Daily Status',
      statusOn: 'ON',
      statusOff: 'OFF',
      recentTransactionsTitle: 'Recent Transactions',
      recentTransactionsSub: 'Deposits, expenses & deductions',
      viewAll: 'View all',
      recentComplaintsTitle: 'Recent Complaints',
      memberFeedbackSub: 'Member feedback',
      recentNoticesTitle: 'Recent Notices',
      messAnnouncementsSub: 'Single mess announcements',
      noNotices: 'No notices published yet.',
      pinnedLabel: 'Pinned',
      samplePreviewBadge: 'Frontend preview sample data',
      totalMemberBalance: 'Total Member Balance',
      todayMealOnListTitle: "Today's Meal ON Members",
      noComplaints: 'No complaints logged.',
      resolve: 'Resolve',
    },
    members: {
      title: 'Mess Members',
      subtitle: '{active} active · {total} total members',
      addMember: 'Add Member',
      filterLabel: 'Filter members',
      searchPlaceholder: 'Search by name, phone, or role...',
      filterAll: 'All',
      filterActive: 'Active',
      filterInactive: 'Inactive',
      emptyState: 'No members match your current filter.',
      addFirstMember: 'Add First Member',
      colMember: 'Member',
      colRoleJoined: 'Role & Joined',
      colMeals: 'Meals',
      colDeposits: 'Deposits',
      colBalance: 'Balance',
      colStatus: 'Status',
      colActions: 'Actions',
      editAria: 'Edit {name}',
      removeAria: 'Remove {name}',
      modalEditTitle: 'Edit Member',
      modalAddTitle: 'Add New Member',
      validationName: 'Please enter the member name.',
      validationPhone: 'Please enter a valid phone number.',
      validationDeposit: 'Initial deposit must be 0 or greater.',
      fieldFullName: 'Full Name *',
      placeholderName: 'e.g., Mehedi Hasan',
      fieldPhone: 'Phone Number *',
      placeholderPhone: '+880 17...',
      fieldJoinDate: 'Join Date',
      fieldEmail: 'Email (optional)',
      placeholderEmail: 'member@email.com',
      fieldRole: 'Role',
      fieldStatus: 'Status',
      fieldOpeningDeposit: 'Opening Meal Deposit in ৳ (optional)',
      placeholderDeposit: 'e.g., 2000',
      saveChanges: 'Save Changes',
    },
    meals: {
      title: 'Single Daily Meal Management',
      subtitlePrefix: 'One ON/OFF status per member per day · Fixed charge',
      subtitleSuffix: 'per ON member',
      selectDateLabel: 'Select date',
      allOn: 'All ON',
      allOff: 'All OFF',
      statusFinalizedLocked: 'Daily List Finalized & Locked',
      statusWindowOpen: 'Meal Window Open',
      statusWindowExpired: 'Meal Window Expired & Locked',
      nowLabel: 'Now {time}',
      overrideOn: 'Manager Override ON',
      overrideOff: 'Manager Override',
      openingTime: 'Opening Time',
      closingTime: 'Closing Time',
      updateWindow: 'Update Window',
      atomicTitle: 'Atomic Daily Account Deduction',
      onMembersFormula: '{count} ON members × {rate} =',
      completedSummary:
        'Completed for {date}: {count} members charged {rate} each and {total} deducted from Manager account. Duplicate deduction blocked.',
      pendingSummary:
        'Executes one atomic transaction: deducts {rate} from each of the {count} Meal ON member accounts and {total} from the Manager account as separate audit entries. Meal OFF members are charged ৳0.',
      permanentLockActive: 'Permanent lock active',
      cannotRunTwice: 'Cannot be executed twice for the same day',
      alreadyDeducted: 'Already Deducted',
      processing: 'Processing...',
      lockAndDeduct: 'Lock & Deduct {total}',
      listTitle: 'Daily Meal List · {date}',
      listSummary: '{on} ON · {off} OFF · Total charge',
      lockedOutsideWindow: 'Locked outside window · Enable Manager Override to edit',
      colMember: 'Member',
      colRole: 'Role',
      colDailyStatus: 'Daily Status',
      colCharge: 'Charge',
      colAccountState: 'Account State',
      toggleAria: 'Set daily meal {next} for {name}',
      mealOn: 'Meal ON',
      mealOff: 'Meal OFF',
      stateDeductedOnce: 'Deducted once',
      stateNotCharged: 'Not charged',
      statePending: 'Pending deduction',
      stateNoCharge: 'No charge',
      auditLogTitle: 'Permanent Daily Deduction Audit Log',
      auditLogSubtitle: 'Immutable daily snapshots stored after lock & atomic double-entry deduction',
      colDateRef: 'Date & Ref',
      colFinalOnMembers: 'Final ON Members',
      colRate: 'Rate',
      colManagerDebit: 'Manager Debit',
      colExecutedBy: 'Executed By',
      auditOnCount: '{count} ON:',
    },
    money: {
      title: 'Money Management',
      subtitle: 'Member deposits, fixed rate ({rate}/day), and Manager account balance',
      recordDeposit: 'Record Deposit',
      managerBalanceCard: 'Manager Account Balance',
      managerBalanceSub: 'Opening {opening} · Deducted {deducted}',
      totalCollectedCard: 'Total Deposits Collected',
      totalMemberDebitsCard: 'Total Member Meal Debits',
      totalDueCard: 'Total Member Due',
      balancesTableTitle: 'Member Account Balances',
      balancesTableSubtitle: 'Deposits minus deducted daily meal charges & fixed fees',
      colMember: 'Member',
      colDeposits: 'Deposits',
      colMealDebits: 'Meal Debits',
      colFixed: 'Fixed',
      colBalance: 'Balance',
      deductedDaysSub: '{count} deducted days',
      depositHistoryTitle: 'Deposit History',
      emptyDeposits: 'No deposits recorded yet.',
      deleteDepositAria: 'Delete deposit from {name}',
      modalTitle: 'Record Member Deposit',
      validationMember: 'Please select a member.',
      validationAmount: 'Please enter a deposit amount greater than ৳0.',
      fieldMember: 'Member *',
      fieldAmount: 'Amount (৳) *',
      placeholderAmount: 'e.g., 1500',
      fieldMethod: 'Method',
      fieldDate: 'Date',
      fieldNote: 'Note (optional)',
      placeholderNote: 'e.g., Mid-month deposit',
      saveDeposit: 'Save Deposit',
    },
    bazar: {
      title: 'Bazar Management',
      subtitle: '{count} trips logged · Total',
      addEntry: 'Add Bazar Entry',
      allCategories: 'All Categories',
      emptyState: 'No bazar expenses in this category yet.',
      colDate: 'Date',
      colItems: 'Items Purchased',
      colShopper: 'Shopper',
      colCategorySource: 'Category & Source',
      colAmount: 'Amount',
      colAction: 'Action',
      deleteAria: 'Delete bazar entry {items}',
      modalTitle: 'Add Bazar Expense',
      validationItems: 'Please describe the items purchased.',
      validationAmount: 'Amount must be greater than ৳0.',
      fieldItems: 'Items Purchased *',
      placeholderItems: 'e.g., Chicken 3kg, potato, onion, spices',
      fieldAmount: 'Amount (৳) *',
      placeholderAmount: 'e.g., 1250',
      fieldDate: 'Date',
      fieldShopper: 'Shopper',
      fieldPaidFrom: 'Paid From',
      fieldCategory: 'Category',
      saveExpense: 'Save Expense',
    },
    rice: {
      title: 'Rice Management',
      subtitle: 'Track shared rice stock, daily cooking usage, and restock thresholds',
      logUsage: 'Log Usage',
      addStock: 'Add Rice Stock',
      remainingStock: 'Remaining Stock',
      lowSuffix: '· Low',
      totalStockedIn: 'Total Stocked In',
      consumedSoFar: 'Consumed So Far',
      estimatedDaysLeft: 'Estimated Days Left',
      reserveLabel: 'Current sack reserve ({pct}%)',
      avgDailyUse: 'Avg daily use: {avg} kg/day · Alert at {threshold} kg',
      logTitle: 'Rice Stock & Usage Log',
      colDate: 'Date',
      colEntry: 'Entry',
      colNote: 'Note',
      colQuantity: 'Quantity',
      colCost: 'Cost',
      colAction: 'Action',
      entryStockAdded: 'Stock Added',
      entryConsumed: 'Consumed',
      deleteAria: 'Delete rice log {note}',
      modalAddTitle: 'Add Rice Stock',
      modalUsageTitle: 'Log Daily Rice Usage',
      validationQty: 'Quantity in kg must be greater than 0.',
      validationCost: 'Please enter a valid cost in BDT.',
      defaultPurchaseNote: 'Rice stock purchase',
      defaultCookingNote: 'Daily cooking',
      fieldQty: 'Quantity (kg) *',
      fieldDate: 'Date',
      fieldCost: 'Total Cost (৳) *',
      fieldPurchasedBy: 'Purchased By',
      fieldNote: 'Note',
      placeholderStockNote: 'Miniket 50kg sack',
      placeholderUsageNote: 'Daily rice cooking',
      saveEntry: 'Save Entry',
    },
    transactions: {
      title: 'Transactions & Audit Trail',
      depositsLabel: 'Deposits:',
      debitsLabel: 'Debits:',
      tabAll: 'All',
      tabDeposits: 'Deposits',
      tabMemberDebits: 'Member Debits',
      tabManagerDebits: 'Manager Debits',
      tabBazar: 'Bazar',
      tabRice: 'Rice',
      searchLabel: 'Search transactions',
      searchPlaceholder: 'Search description, member, reference...',
      emptyState: 'No transactions found.',
      colDate: 'Date',
      colDescRef: 'Description & Ref',
      colAccount: 'Account',
      colCategory: 'Category',
      colAmount: 'Amount',
      defaultDepositTitle: 'Meal Fund Deposit',
      ricePurchaseTitle: 'Rice Stock Purchase ({qty} kg)',
      memberMealChargeDesc: 'Daily meal charge ({name}) · {date}',
      managerMealExpenseDesc: 'Total daily meal expense ({count} × {rate}) · {date}',
    },
    notices: {
      title: 'Notice Board',
      subtitle: 'Share announcements, feast menus, and deposit reminders with all members',
      postNotice: 'Post Notice',
      emptyState: 'No notices posted yet.',
      pinnedPrefix: 'Pinned · ',
      postedBy: 'Posted by {author}',
      pinAria: 'Pin {title}',
      unpinAria: 'Unpin {title}',
      deleteAria: 'Delete notice {title}',
      modalTitle: 'Post New Notice',
      validationRequired: 'Please enter both a notice title and message.',
      fieldTitle: 'Title *',
      placeholderTitle: 'e.g., Monthly meeting on Sunday',
      fieldMessage: 'Message *',
      placeholderMessage: 'Write details for all mess members...',
      fieldPriority: 'Priority',
      pinToTop: 'Pin to top',
      publishNotice: 'Publish Notice',
    },
    complaints: {
      title: 'Complaints & Feedback',
      subtitle: '{unresolved} unresolved · {total} total',
      logComplaint: 'Log Complaint',
      filterAll: 'All',
      emptyState: 'No complaints in this view.',
      submittedByLine: '{category} · Submitted by {name} · {date}',
      statusSelectAria: 'Status for {title}',
      deleteAria: 'Delete complaint {title}',
      modalTitle: 'Log Member Complaint',
      validationRequired: 'Please enter both a title and description.',
      fieldSubject: 'Subject *',
      placeholderSubject: 'e.g., Meal was served cold',
      fieldSubmittedBy: 'Submitted By',
      fieldCategory: 'Category',
      fieldDetails: 'Details *',
      placeholderDetails: 'Describe the issue briefly...',
      submit: 'Submit',
    },
    reports: {
      title: 'Monthly Settlement Report',
      subtitle: '{messName} · {month} · Fixed meal rate {rate}',
      printPdf: 'Export PDF',
      exportingPdf: 'Generating PDF...',
      pdfDownloaded: 'PDF report downloaded.',
      pdfFailed: 'Could not generate PDF. Please try again.',
      exportCsv: 'Export CSV',
      fixedRateCard: 'Fixed Daily Meal Rate',
      totalOnDaysSub: '{count} total ON member-days',
      managerDeductedCard: 'Manager Total Deducted',
      balanceSub: 'Balance: {amount}',
      totalDepositsCard: 'Total Deposits',
      memberDebitsSub: 'Member meal debits: {amount}',
      purchasesCard: 'Bazar & Rice Purchases',
      fixedChargesSub: 'Fixed charges: {amount}',
      sheetTitle: 'Member-by-Member Settlement Sheet',
      colMember: 'Member',
      colDeductedDays: 'Deducted Days',
      colMealDebits: 'Meal Debits',
      colFixedCost: 'Fixed Cost',
      colTotalCost: 'Total Cost',
      colDeposits: 'Deposits',
      colFinalSettlement: 'Final Settlement',
      refundLabel: 'Refund {amount}',
      dueLabel: 'Due {amount}',
      csvFilenameSuffix: 'settlement',
      csvHeaders: [
        'Member Name',
        'Role',
        'Status',
        'Total ON Days',
        'Deducted Days',
        'Fixed Meal Rate (BDT)',
        'Deducted Meal Cost (BDT)',
        'Fixed Cost (BDT)',
        'Total Cost (BDT)',
        'Total Deposits (BDT)',
        'Balance (BDT)',
      ],
      printGeneratedNote: 'Generated by MESS MANAGER · All amounts in BDT (৳)',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Single mess configuration, fixed daily meal rate, time window, and Firestore cloud sync',
      cloudConnectedTitle: 'Cloud Sync Connected',
      cloudConnectTitle: 'Connect Google Cloud Sync',
      cloudConnectedDesc:
        'Signed in as {email}. Your single mess records sync privately to Firestore.',
      cloudConnectDesc:
        'Sign in with Google to save members, daily meal logs, and atomic deduction audit trails in the cloud.',
      loadSampleMembers: 'Load Sample Members',
      configTitle: 'Single Mess & Meal Rules Configuration',
      fieldMessName: 'Mess Name',
      fieldManagerName: 'Authorized Manager Name',
      fieldAddress: 'Mess Address',
      fieldFixedMealRate: 'Fixed Daily Meal Rate (৳) *',
      fieldManagerOpeningBalance: 'Manager Opening Balance (৳)',
      fieldWindowOpen: 'Daily Meal Window Open',
      fieldWindowClose: 'Daily Meal Window Close (Auto-Lock)',
      fieldMonthLabel: 'Active Month Label',
      fieldMonthlyFixedCost: 'Monthly Fixed Cost / Member (৳)',
      fieldRiceThreshold: 'Rice Low Stock Alert (kg)',
      validationNamesRequired: 'Mess name and manager name are required.',
      validationRatePositive: 'Fixed meal rate must be greater than ৳0.',
      saveSettings: 'Save Settings',
      resetPreviewData: 'Reset Preview Data',
      languageSectionTitle: 'Interface Language',
      languageSectionDesc: 'Choose English or বাংলা. Stored financial amounts remain unchanged in BDT (৳).',
    },
    phase3Auth: {
      openSignIn: 'Account / Sign In',
      signedInAs: 'Signed in as {name} ({role})',
      tabLogin: 'Sign In',
      tabSetup: 'Admin Setup',
      tabRegister: 'Register',
      tabPassword: 'Password',
      titleLogin: 'Sign in to MESS MANAGER',
      titleSetup: 'Create Initial Admin Account',
      titleRegister: 'Request Member Registration',
      titlePassword: 'Change Password',
      setupHint: 'No Admin exists yet. Create the first Admin account to unlock backend management.',
      usernameLabel: 'Username',
      displayNameLabel: 'Full Name',
      phoneLabel: 'Phone Number',
      emailLabel: 'Email (optional)',
      passwordLabel: 'Password',
      currentPasswordLabel: 'Current Password',
      newPasswordLabel: 'New Password (min 8 chars)',
      submitLogin: 'Sign In',
      submitSetup: 'Create Admin Account',
      submitRegister: 'Submit Registration',
      submitPassword: 'Update Password',
      googleButton: 'Continue with Google',
      orDivider: 'or',
      logoutButton: 'Sign Out',
      closeAria: 'Close sign in dialog',
      registerSuccess: 'Registration submitted. An Admin must approve your account before sign-in.',
      passwordSuccess: 'Password updated. Please sign in again.',
    },
    authPages: {
      brandSubtitle: 'Single-Mess Operations & Accounting',
      roleSuperAdmin: 'Super Admin',
      emailLabel: 'Email Address',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'Password',
      confirmPasswordLabel: 'Confirm Password',
      fullNameLabel: 'Full Name',
      fullNamePlaceholder: 'Enter your full name',
      phoneLabel: 'Phone Number',
      phonePlaceholder: '01XXXXXXXXX',
      addressLabel: 'Address / Room Info',
      addressPlaceholder: 'House, road, or mess room note',
      requestedRoleLabel: 'Requested Account Type',
      requestedRoleMember: 'Member',
      requestedRoleManager: 'Manager (Requires Super Admin Approval)',
      setupSecretLabel: 'Setup Secret (Server Configured)',
      setupSecretPlaceholder: 'Enter setup secret',
      currentPasswordLabel: 'Current Password',
      newPasswordLabel: 'New Password (min 8 characters)',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
      loginTitle: 'Sign in to your account',
      loginSubtitle: 'Use your registered email and password to access your dashboard.',
      loginSubmit: 'Sign In',
      forgotPasswordLink: 'Forgot password?',
      noAccountPrompt: 'New to this mess?',
      createAccountLink: 'Apply for an account',
      superAdminPortalLink: 'Super Admin Login',
      backToLogin: 'Back to Member / Manager Login',
      superAdminTitle: 'Super Admin Portal',
      superAdminSubtitle: 'Protected sign-in exclusively for the single website owner account.',
      superAdminBadge: 'Owner Access Only',
      superAdminLoginSubmit: 'Sign in as Super Admin',
      superAdminSetupTitle: 'Initialize Single Super Admin',
      superAdminSetupSubtitle: 'No Super Admin exists yet. Create your private owner credentials now. This setup locks permanently after creation.',
      superAdminSetupNotice: 'Only ONE Super Admin account is allowed by the database. Store your password securely.',
      superAdminSetupSubmit: 'Create & Lock Super Admin',
      superAdminLockedBanner: 'Super Admin is already initialized and permanently locked to a single account.',
      registerTitle: 'Create an application',
      registerSubtitle: 'Apply as a Mess Member or Manager. Your account remains pending until Super Admin approval.',
      registerApprovalNote: 'Public registration can never request Super Admin or Admin access.',
      registerSubmit: 'Submit Application',
      alreadyHaveAccount: 'Already have an account?',
      passwordMismatchError: 'Passwords do not match.',
      forgotTitle: 'Reset your password',
      forgotSubtitle: 'Enter your registered email address to request a one-time reset token.',
      forgotSubmit: 'Request Reset Link',
      forgotSentNotice: 'If an active account matches this email, a reset token has been generated.',
      resetTokenHint: 'Development reset token (email server not configured):',
      goToResetLink: 'Enter reset token & new password',
      resetTitle: 'Set a new password',
      resetSubtitle: 'Paste your one-time reset token and choose a strong new password.',
      resetTokenLabel: 'Reset Token',
      resetSubmit: 'Update Password',
      resetSuccessNotice: 'Password updated successfully. You can now sign in.',
      pendingTitle: 'Waiting for Super Admin Approval',
      pendingSubtitle: 'Your application has been received and is currently under review.',
      pendingHint: 'You cannot access any dashboard until the Super Admin approves your account.',
      pendingApplicantLabel: 'Applicant Email',
      pendingRoleLabel: 'Requested Role',
      checkStatusButton: 'Back to Sign In',
      rejectedTitle: 'Application Rejected',
      rejectedSubtitle: 'Your registration request was not approved by the Super Admin.',
      rejectedNoteLabel: 'Super Admin Note',
      rejectedHint: 'If you believe this was a mistake, please contact the mess owner directly.',
      logoutConfirmTitle: 'Confirm Logout',
      logoutConfirmDesc: 'Are you sure you want to end your session? You will need to sign in again to access your dashboard.',
      logoutCancel: 'Cancel',
      logoutConfirmButton: 'Yes, Logout',
      signingOut: 'Signing out...',
      checkingSession: 'Verifying session...',
      roleRestrictedTitle: 'Access Restricted',
      roleRestrictedDesc: 'You do not have permission to open this page with your current role.',
      goToMyDashboard: 'Go to My Dashboard',
    },
    approvals: {
      pageTitle: 'Approval Center',
      pageSubtitle: 'Review Member and Manager registration applications. Only the Super Admin can approve or reject accounts.',
      tabPendingMembers: 'Pending Members',
      tabPendingManagers: 'Pending Manager Applications',
      tabApproved: 'Approved Accounts',
      tabRejected: 'Rejected Applications',
      emptyList: 'No applications in this category yet.',
      colApplicant: 'Applicant',
      colRoleRequested: 'Requested Role',
      colContact: 'Phone',
      colSubmitted: 'Submitted',
      colStatus: 'Status',
      colActions: 'Actions',
      statusPending: 'Pending',
      statusApproved: 'Approved',
      statusRejected: 'Rejected',
      detailsTitle: 'Application Details',
      fieldFullName: 'Full Name',
      fieldEmail: 'Email',
      fieldPhone: 'Phone Number',
      fieldAddress: 'Address',
      fieldRequestedRole: 'Requested Role',
      fieldCurrentRole: 'Current Assigned Role',
      fieldSubmittedAt: 'Submitted On',
      fieldReviewedAt: 'Reviewed On',
      fieldExistingNote: 'Review Note',
      reviewNoteLabel: 'Approval / Rejection Note (optional)',
      reviewNotePlaceholder: 'Add a short note for this decision...',
      approveButton: 'Approve Account',
      rejectButton: 'Reject Application',
      approvedToast: 'Account approved and activated.',
      rejectedToast: 'Application rejected.',
      pendingBadgeCount: '{count} pending',
      refreshButton: 'Refresh',
      selectApplicantPrompt: 'Select an application from the list to view full details and take action.',
      managerApprovalWarning: 'Approving grants Manager permissions to manage meals, deposits, and bazar entries.',
      memberApprovalNote: 'Approving activates this member account with Member dashboard access only.',
      superAdminOnlyNotice: 'Protected Super Admin Action',
    },
    memberPortal: {
      welcomeTitle: 'Welcome, {name}',
      welcomeSubtitle: 'Your personal meal status, balance, and mess updates.',
      cardBalance: 'My Current Balance',
      cardDeposited: 'Total Deposited',
      cardMealCost: 'Total Meal Cost',
      cardTodayMeal: "Today's Meal",
      cardMealRate: 'Fixed Meal Rate',
      cardCurrentDue: 'Current Due',
      mealOnLabel: 'ON',
      mealOffLabel: 'OFF',
      mealNotSet: 'Not Set',
      windowOpenLabel: 'Window Open',
      windowClosedLabel: 'Window Locked',
      finalizedLabel: 'Finalized for Today',
      turnMealOn: 'Turn Meal ON',
      turnMealOff: 'Turn Meal OFF',
      mealWindowHours: 'Daily window: {open} – {close} (Asia/Dhaka)',
      mealLockedHint: 'Meal changes are locked outside the manager time window or after daily finalization.',
      mealUpdatedNotice: 'Your daily meal status has been updated.',
      recentTransactionsTitle: 'My Recent Payments & Deductions',
      latestNoticesTitle: 'Latest Notices',
      noTransactionsYet: 'No personal transactions recorded yet.',
      noMealsYet: 'No meal history recorded yet.',
      noNoticesYet: 'No notices published yet.',
      noComplaintsYet: 'You have not submitted any complaints yet.',
      noNotificationsYet: 'No new notifications right now.',
      accountTitle: 'My Account',
      accountSubtitle: 'Summary of your personal deposits, meal deductions, and current balance.',
      totalOtherCharges: 'Other Charges',
      mealHistoryTitle: 'Meal History',
      mealHistorySubtitle: 'Your daily ON/OFF meal log.',
      colDate: 'Date',
      colStatus: 'Status',
      colLocked: 'Lock',
      colNote: 'Note',
      lockedYes: 'Locked',
      lockedNo: 'Open',
      paymentsTitle: 'Payments & Receipts',
      paymentsSubtitle: 'Your personal deposit receipts and daily meal charge entries.',
      colRef: 'Reference',
      colType: 'Type',
      colAmount: 'Amount',
      colBalanceAfter: 'Balance After',
      noticesTitle: 'Notices',
      noticesSubtitle: 'Official announcements from your mess management.',
      pinnedLabel: 'Pinned',
      notificationsTitle: 'Notifications',
      notificationsSubtitle: 'Your personal meal window alerts, notices, and complaint updates.',
      complaintsTitle: 'Complaints',
      complaintsSubtitle: 'Submit an issue and track only your own submitted complaints.',
      submitComplaintTitle: 'Submit a Complaint',
      complaintTitleLabel: 'Subject',
      complaintCategoryLabel: 'Category',
      complaintDescLabel: 'Details',
      complaintSubmitBtn: 'Submit Complaint',
      complaintSubmittedNotice: 'Complaint submitted successfully.',
      resolutionNoteLabel: 'Resolution Note',
      profileTitle: 'My Profile',
      profileSubtitle: 'Your personal account information and role.',
      fieldRole: 'Role',
      fieldStatus: 'Account Status',
      fieldPhone: 'Phone Number',
      fieldAddress: 'Address',
      changePasswordBtn: 'Change Password',
      settingsTitle: 'Settings',
      settingsSubtitle: 'Manage your language preference and account security.',
      securitySectionTitle: 'Account Security',
      securitySectionDesc: 'Update your sign-in password to keep your member account secure.',
      noLinkedMemberWarning: 'No member ledger profile is linked to this account yet. Contact the Super Admin.',
      viewAllLink: 'View All',
      loadingText: 'Loading your data...',
      personalNote: 'Private to your account only',
    },
    assistantPortal: {
      title: 'Assistant Manager Dashboard',
      subtitle: 'Access is limited strictly to the modules explicitly assigned by the Super Admin.',
      assignedModulesHeading: 'Assigned Management Modules',
      noModulesTitle: 'No Management Permissions Assigned Yet',
      noModulesDesc: 'The Super Admin has not assigned any management modules to your account yet. You can still manage your own daily meal and view notices.',
      openModuleBtn: 'Open Module',
      personalSectionHeading: 'My Personal Access',
      badgeAssigned: 'Assigned',
    },
    adminRoles: {
      pageTitle: 'Roles & Permissions',
      pageSubtitle: 'Assign verified user roles and grant explicit module permissions to Assistant Managers.',
      colUser: 'User',
      colRole: 'Role',
      colStatus: 'Status',
      colPermissions: 'Explicit Permissions',
      saveRoleBtn: 'Update Role',
      savePermsBtn: 'Save Permissions',
      activeLabel: 'Active',
      inactiveLabel: 'Inactive',
      lockedOwnerLabel: 'Locked Owner',
      superAdminOnlyWarning: 'Super Admin Exclusive',
      updatedRoleToast: 'User role updated.',
      updatedPermsToast: 'User permissions updated.',
      updatedStatusToast: 'Account status updated.',
      selectUserPrompt: 'Select an account to manage its role or explicit permissions.',
      nonDelegableNote: 'Approval Center and Role Management can never be delegated to non-Super Admin accounts.',
      assistantNote: 'Assistant Managers only see modules explicitly granted below.',
    },
    phase1: {
      homeBreadcrumb: 'Home',
      statusInDevelopment: 'Phase 1 · Development Placeholder',
      statusReadOnlyPreview: 'Read-only preview from local state',
      apiNotConnectedNote: 'Not yet connected to the future Node.js / Express + SQL backend API.',
      devPlaceholderAuth: 'Development placeholder role',
      rolePreviewLabel: 'Preview Role (Dev Placeholder)',
      roleAdmin: 'Admin',
      roleManager: 'Manager',
      roleAssistantManager: 'Assistant Manager',
      roleMember: 'Member',
      backToDashboard: 'Back to Dashboard',
      plannedEndpointsHeading: 'Planned Backend API Endpoints',
      plannedCapabilitiesHeading: 'Planned Module Scope',
      mandatoryRulesNote: 'Follows single-mess rule, single daily ON/OFF meal status, fixed daily meal rate, and atomic non-duplicate ledger deductions.',
      tabNotices: 'Notices',
      tabComplaints: 'Complaints',
      noticesComplaintsTitle: 'Notices & Complaints',
      noticesComplaintsSubtitle: 'Shared announcements and member feedback for this single mess',
      duesTitle: 'Due Management',
      duesSubtitle: 'Overdue balances, aging summaries, and reminder workflows',
      duesDesc: 'Full automated due tracking and SMS/push payment reminders will connect to the PostgreSQL/MySQL ledger API in the next phase.',
      duesCaps: [
        'Track per-member overdue balances separated from active meal deposits',
        'Schedule automated payment reminders before the monthly closing date',
        'Record verified due settlements with immutable ledger references',
      ],
      budgetTitle: 'Monthly Budget',
      budgetSubtitle: 'Category spending limits and budget-vs-actual tracking',
      budgetDesc: 'Configurable monthly budget targets for bazar, rice, and fixed utility costs will be implemented with server-side persistence in the next phase.',
      budgetCaps: [
        'Set monthly caps for bazar, rice stock, gas, and fixed shared expenses',
        'Monitor live variance against recorded bazar and rice expenses',
        'Alert managers when monthly spend crosses configured thresholds',
      ],
      receiptsTitle: 'Payment Receipts',
      receiptsSubtitle: 'Immutable numbered receipts for member deposits',
      receiptsDesc: 'Server-generated bilingual PDF payment receipts and digital verification for bKash, Nagad, Bank, and Cash deposits are planned for the backend phase.',
      receiptsCaps: [
        'Auto-assign sequential receipt numbers on every verified member deposit',
        'Generate bilingual Bangla and English downloadable PDF receipts',
        'Preserve permanent verification history for manager audits',
      ],
      notificationsTitle: 'Notifications',
      notificationsSubtitle: 'In-app alerts, meal window reminders, and future mobile push delivery',
      notificationsDesc: 'Real-time notification delivery (Web + future Android FCM push) will connect to the backend service in the next phase. Current active alerts are shown below as a read-only preview.',
      notificationsCaps: [
        'Daily meal window opening and closing lock countdown alerts',
        'Low rice stock and overdue balance reminder notifications',
        'Per-user read/unread sync across web and future Android app',
      ],
      notificationsLivePreviewTitle: 'Current Active Alerts Preview',
      notificationsEmpty: 'No active alerts right now.',
      activityLogTitle: 'Activity Log',
      activityLogSubtitle: 'Append-only audit trail across members, meals, and accounting',
      activityLogDesc: 'Full server-side RBAC activity auditing (logins, overrides, edits, deletions) is planned for the backend phase. Existing atomic daily meal deduction batches are shown below.',
      activityLogCaps: [
        'Record who changed every meal status, override, deposit, or setting',
        'Store immutable before/after values with ISO timestamps',
        'Filter audit records by role, member, date range, and ledger reference',
      ],
      activityLogAuditPreviewTitle: 'Atomic Daily Deduction Batches',
      activityLogEmpty: 'No deduction batches recorded yet.',
      colDate: 'Date',
      colRef: 'Reference',
      colAction: 'Summary',
      colAmount: 'Total Amount',
      colExecutedBy: 'Executed By',
      auditBatchSummary: '{count} ON × {rate}',
      openNotificationsPage: 'View all notifications',
      emptyStateDefault: 'No records to display yet.',
      goToRelatedModule: 'Open related module',
    },
    phase4: {
      common: {
        loading: 'Loading...',
        retry: 'Retry',
        close: 'Close',
        save: 'Save',
        saving: 'Saving...',
        cancel: 'Cancel',
        search: 'Search',
        filterAll: 'All',
        month: 'Month',
        dateFrom: 'From Date',
        dateTo: 'To Date',
        previous: 'Previous',
        next: 'Next',
        pageOf: 'Page {page} of {pages}',
        noData: 'No records found.',
        exportCsv: 'Export CSV',
        downloadPdf: 'Download PDF',
        print: 'Print',
        view: 'View',
        actions: 'Actions',
        status: 'Status',
        notes: 'Notes',
        reference: 'Reference',
      },
      notifications: {
        title: 'Notification Center',
        subtitle: 'Live meal, financial, and system alerts saved in your account.',
        liveConnected: 'Live updates enabled',
        tabAll: 'All',
        tabMeal: 'Meal',
        tabFinancial: 'Financial',
        tabSystem: 'System',
        unreadOnly: 'Unread only',
        showArchived: 'Show archived',
        markAllRead: 'Mark all read',
        markRead: 'Mark read',
        markUnread: 'Mark unread',
        archive: 'Archive',
        unarchive: 'Restore',
        remove: 'Delete',
        openLink: 'Open',
        unreadBadge: '{count} unread',
        empty: 'No notifications match this filter.',
        preferencesTitle: 'Notification Preferences',
        preferencesBtn: 'Preferences',
        prefMeal: 'Meal confirmations, locks & overrides',
        prefFinancial: 'Payments, deposits & receipts',
        prefSystem: 'Notices, approvals & complaints',
        prefReminders: 'Due & closing-time reminders',
        prefEmail: 'Email delivery (requires SMTP provider)',
        prefPush: 'Browser Push / FCM (requires VAPID/FCM keys)',
        prefSms: 'SMS alerts (requires SMS gateway)',
        pushNotice: 'In-app and live SSE notifications are active now. External Web Push/FCM, email, and SMS delivery require provider credentials in server environment variables.',
        prefsSaved: 'Notification preferences saved.',
        allMarkedRead: 'All notifications marked as read.',
      },
      due: {
        title: 'Due Management',
        subtitle: 'Member-wise dues computed directly from the PostgreSQL ledger.',
        totalDue: 'Total Outstanding Due',
        totalPaid: 'Total Collected',
        partialCount: 'Partially Paid',
        unpaidCount: 'Unpaid Members',
        tabMembers: 'Member Dues',
        tabHistory: 'Payment History',
        searchPlaceholder: 'Search member, phone, or email...',
        statusPaid: 'Paid',
        statusPartial: 'Partially Paid',
        statusUnpaid: 'Unpaid',
        sendReminders: 'Send Due Reminders',
        remindersSent: 'Due reminders sent to {count} member(s).',
        colMember: 'Member',
        colPrevDue: 'Prev. Due',
        colNewCharges: 'New Charges',
        colPayments: 'Payments',
        colCurrentDue: 'Current Due',
        colLastPayment: 'Last Payment',
        colStatus: 'Status',
        recordPayment: 'Record Payment',
        viewStatement: 'Statement',
        modalTitle: 'Record Due Payment',
        fieldAmount: 'Payment Amount (৳)',
        fieldMethod: 'Payment Method',
        fieldDate: 'Payment Date',
        fieldRef: 'Reference (optional)',
        fieldNotes: 'Notes',
        submitPayment: 'Confirm & Generate Receipt',
        paymentSuccess: 'Payment recorded. Receipt {receipt} generated.',
        statementTitle: 'Member Due Statement',
        ledgerTxTitle: 'Ledger Entries',
        receiptsTitle: 'Issued Receipts',
        advanceCredit: 'Advance credit',
        emptyMembers: 'No member due records match this filter.',
        emptyHistory: 'No confirmed payments recorded yet.',
        colReceipt: 'Receipt',
      },
      activity: {
        title: 'Activity Log',
        subtitle: 'Immutable, append-only audit trail with automatic secret redaction.',
        immutableBadge: 'Append-Only · Tamper-Proof',
        searchPlaceholder: 'Search actor, action, or summary...',
        roleAll: 'All Roles',
        moduleAll: 'All Modules',
        colTime: 'Time',
        colActor: 'Actor',
        colRole: 'Role',
        colModule: 'Module',
        colAction: 'Action',
        colSummary: 'Summary',
        colIp: 'IP Address',
        detailsTitle: 'Audit Log Details',
        previousValue: 'Previous Value',
        newValue: 'New Value',
        empty: 'No activity logs match your filters.',
        scopeGlobal: 'Global Audit Scope',
        scopeManagement: 'Management Scope',
        scopeSelf: 'Personal Activity Only',
        redactedNote: 'Sensitive credentials, tokens, and hashes are permanently redacted before storage.',
      },
      budget: {
        title: 'Monthly Budget',
        subtitle: 'Category budgets compared against approved Bazar & Rice spending.',
        createBudget: 'Create Budget',
        editBudget: 'Edit Budget',
        totalBudget: 'Total Allocated Budget',
        actualExpenses: 'Actual Expenses',
        remainingBudget: 'Remaining Budget',
        usagePercent: 'Budget Usage',
        mealRefTitle: 'Daily Meal Deductions (Informational Reference)',
        mealRefHint: 'Tracked separately from Bazar & Rice actuals so meal costs are never double-counted.',
        chartTitle: 'Allocated vs Actual by Category',
        chartAllocated: 'Allocated',
        chartActual: 'Actual',
        chartPrevMonth: 'Previous Month',
        compareTitle: 'Previous Month Comparison',
        alertOk: 'On Track',
        alertWarning: 'Warning (80%+)',
        alertOverspent: 'Overspent (100%+)',
        catBazar: 'Bazar',
        catRice: 'Rice',
        catOther: 'Other Expenses',
        catMaintenance: 'Maintenance',
        catEmergency: 'Emergency Expenses',
        prevMonthLabel: 'Prev. Month',
        modalTitleCreate: 'Create Monthly Budget',
        modalTitleEdit: 'Edit Monthly Budget',
        fieldMonth: 'Budget Month (YYYY-MM)',
        fieldExpectedIncome: 'Expected Income (৳)',
        fieldExpectedExpenses: 'Expected Expenses (৳)',
        fieldNotes: 'Budget Notes',
        categoriesHeading: 'Category Allocations (৳)',
        saveSuccess: 'Monthly budget saved successfully.',
        empty: 'No monthly budgets created yet.',
        noBudgetForMonth: 'Create a budget for this month to track category thresholds.',
        remainingLabel: 'Remaining',
      },
      receipts: {
        title: 'Payment Receipts',
        subtitle: 'Collision-safe numbered receipts, verification, printable view & PDF downloads.',
        searchPlaceholder: 'Search receipt #, member, or ref...',
        verifyTitle: 'Verify Receipt Number',
        verifyPlaceholder: 'e.g. MM-202612-00001',
        verifyBtn: 'Verify',
        verifyValid: 'Authentic receipt verified in PostgreSQL.',
        verifyInvalid: 'No confirmed receipt matched this number.',
        colReceiptNo: 'Receipt #',
        colMember: 'Member',
        colDate: 'Date',
        colMethod: 'Method',
        colAmount: 'Amount',
        colStatus: 'Status',
        confirmed: 'Confirmed',
        previewTitle: 'Payment Receipt Preview',
        receivedFrom: 'Received From',
        receivedBy: 'Received By',
        paymentMethod: 'Payment Method',
        previousDue: 'Previous Balance / Due',
        remainingDue: 'Remaining Balance / Due',
        txReference: 'Transaction Reference',
        pdfNote: 'Server-generated PDF uses ASCII-safe BDT formatting; use Print for full Bangla Unicode output.',
        empty: 'No payment receipts issued yet.',
        authorizedSignature: 'Authorized Signature',
        officialReceipt: 'Official Payment Receipt',
        verifiedBadge: 'Verified',
      },
    },
  },
  bn: {
    app: {
      brandName: 'মেস ম্যানেজার',
      pageTitle: 'মেস ম্যানেজার — স্মার্ট মেস ড্যাশবোর্ড',
      syncingCloud: 'ফায়ারস্টোর থেকে মেসের তথ্য সিঙ্ক হচ্ছে...',
      languageLabel: 'ভাষা',
      englishOption: 'EN',
      banglaOption: 'বাংলা',
      closeDialog: 'ডায়ালগ বন্ধ করুন',
      cancel: 'বাতিল',
      save: 'সংরক্ষণ',
      delete: 'মুছুন',
      edit: 'সম্পাদনা',
      all: 'সব',
      date: 'তারিখ',
      note: 'নোট',
      status: 'অবস্থা',
      action: 'অ্যাকশন',
      actions: 'অ্যাকশন',
      amount: 'পরিমাণ',
      member: 'সদস্য',
      unknownMember: 'অজানা সদস্য',
      messStore: 'মেস স্টোর',
      refPrefix: 'রেফ',
      currencySymbol: '৳',
      kgUnit: 'কেজি',
      daysUnit: 'দিন',
    },
    nav: {
      mainNavigationAria: 'প্রধান নেভিগেশন',
      openMenuAria: 'নেভিগেশন মেনু খুলুন',
      closeMenuAria: 'নেভিগেশন মেনু বন্ধ করুন',
      closeOverlayAria: 'ওভারলে বন্ধ করুন',
      dashboard: 'ড্যাশবোর্ড',
      members: 'সদস্যবৃন্দ',
      meals: 'মিল ব্যবস্থাপনা',
      money: 'টাকা ব্যবস্থাপনা',
      bazar: 'বাজার ব্যবস্থাপনা',
      rice: 'চাল ব্যবস্থাপনা',
      transactions: 'লেনদেন',
      notices: 'নোটিশ',
      complaints: 'অভিযোগ',
      noticesComplaints: 'নোটিশ ও অভিযোগ',
      dues: 'বকেয়া ব্যবস্থাপনা',
      budget: 'মাসিক বাজেট',
      receipts: 'পেমেন্ট রসিদ',
      notifications: 'বিজ্ঞপ্তি',
      activityLog: 'কার্যক্রম লগ',
      reports: 'রিপোর্ট ও বিশ্লেষণ',
      approvals: 'অনুমোদন কেন্দ্র',
      rolePermissions: 'ভূমিকা ও অনুমতি',
      adminDashboard: 'অ্যাডমিন ড্যাশবোর্ড',
      systemSettings: 'সিস্টেম সেটিংস',
      myDashboard: 'আমার ড্যাশবোর্ড',
      myMeal: 'আমার মিল',
      myAccount: 'আমার হিসাব',
      mealHistory: 'মিলের ইতিহাস',
      paymentsReceipts: 'পেমেন্ট ও রসিদ',
      myProfile: 'আমার প্রোফাইল',
      settings: 'সেটিংস',
      logout: 'লগআউট',
    },
    topBar: {
      searchLabel: 'সদস্য, লেনদেন বা নোটিশ খুঁজুন',
      searchPlaceholder: 'সদস্য, বাজার, লেনদেন খুঁজুন...',
      noMatches: '"{query}" এর জন্য কোনো তথ্য পাওয়া যায়নি',
      notifications: 'বিজ্ঞপ্তি',
      itemsCount: '{count}টি বিজ্ঞপ্তি',
      allCaughtUp: 'সব আপডেট দেখা হয়েছে।',
      lowRiceAlert: 'চালের মজুত কম সতর্কবার্তা',
      lowRiceDetail: 'অবশিষ্ট {remaining} কেজি (সীমা {threshold} কেজি)',
      complaintPrefix: 'অভিযোগ: {title}',
      pinnedNoticePrefix: 'পিন করা নোটিশ: {title}',
      cloudSynced: 'ক্লাউড সিঙ্কড',
      messManagerRole: 'মেস ম্যানেজার',
      localPreview: 'লোকাল প্রিভিউ ওয়ার্কস্পেস',
      signInCloud: 'ক্লাউড সিঙ্কে সাইন ইন করুন',
      syncedFirestore: 'ফায়ারস্টোরের সাথে সিঙ্কড',
    },
    auth: {
      signedOutSubtitle:
        'আপনি ওয়ার্কস্পেস থেকে লগআউট করেছেন। মেসের হিসাব সিঙ্ক করতে গুগল দিয়ে সাইন ইন করুন অথবা প্রিভিউ ড্যাশবোর্ডে চালিয়ে যান।',
      signInGoogle: 'গুগল দিয়ে সাইন ইন করুন',
      continueDashboard: 'ড্যাশবোর্ডে যান',
    },
    errors: {
      renderFallback: 'ওয়ার্কস্পেস লোড করার সময় একটি ত্রুটি ঘটেছে।',
      quotaReached:
        'দৈনিক ডাটাবেজ কোটা পূর্ণ হয়েছে। অনুগ্রহ করে আগামীকাল আবার চেষ্টা করুন।',
      unableToLoad: 'মেস ম্যানেজার লোড করা যাচ্ছে না',
      reloadApp: 'অ্যাপ রিলোড করুন',
      couldNotLoadCloud: 'ক্লাউড ডাটা লোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।',
      signInCancelled: 'গুগল সাইন-ইন বাতিল বা ব্লক করা হয়েছে।',
      noManagerFound: 'টাকা কাটার জন্য কোনো ম্যানেজার অ্যাকাউন্ট পাওয়া যায়নি।',
      couldNotExecuteDeduction: 'দৈনিক মিল কর্তন সম্পন্ন করা যায়নি।',
      rateMustBePositive: 'নির্ধারিত মিল রেট ৳০ এর বেশি হতে হবে।',
      noOnMembers: '{date} তারিখে কোনো সদস্যের মিল চালু (ON) নেই।',
      alreadyDeductedError: '{date} তারিখের দৈনিক কর্তন ইতিমধ্যে সম্পন্ন হয়েছে ({ref})।',
      managerNotFound: 'অনুমোদিত ম্যানেজার অ্যাকাউন্ট পাওয়া যায়নি।',
      simulatedFailure: 'লেনদেন ব্যর্থ হয়েছে — সম্পূর্ণ কর্তন রোলব্যাক করা হয়েছে।',
    },
    toasts: {
      signedInCloud: 'গুগল ক্লাউড সিঙ্কে সাইন ইন সফল হয়েছে।',
      addedMember: '{name} কে যুক্ত করা হয়েছে।',
      updatedMember: '{name} এর তথ্য হালনাগাদ হয়েছে।',
      removedMember: '{name} কে বাদ দেওয়া হয়েছে।',
      listLockedDeducted: 'দৈনিক মিল তালিকা লক করা হয়েছে এবং ইতিমধ্যে টাকা কাটা হয়েছে।',
      allSetStatus: 'সকল সক্রিয় সদস্যের মিল {status} করা হয়েছে।',
      deductionSuccess: 'কর্তন সম্পন্ন: {rate} × {count} = {total}।',
      mealWindowUpdated: 'মিল সময়সীমা হালনাগাদ হয়েছে ({open} – {close})।',
      depositRecorded: 'জমা সফলভাবে সংরক্ষিত হয়েছে।',
      depositDeleted: 'জমার তথ্য মুছে ফেলা হয়েছে।',
      bazarSaved: 'বাজার খরচ সংরক্ষিত হয়েছে।',
      bazarRemoved: 'বাজার এন্ট্রি মুছে ফেলা হয়েছে।',
      riceStockAdded: 'চালের মজুত যুক্ত হয়েছে।',
      riceUsageLogged: 'চালের ব্যবহার সংরক্ষিত হয়েছে।',
      riceLogDeleted: 'চালের লগ মুছে ফেলা হয়েছে।',
      noticePublished: 'নোটিশ প্রকাশিত হয়েছে।',
      noticeDeleted: 'নোটিশ মুছে ফেলা হয়েছে।',
      complaintSubmitted: 'অভিযোগ জমা দেওয়া হয়েছে।',
      complaintStatusUpdated: 'অবস্থা পরিবর্তিত হয়েছে: {status}।',
      complaintDeleted: 'অভিযোগ মুছে ফেলা হয়েছে।',
      sampleMembersLoaded: 'নমুনা সদস্যদের তথ্য ক্লাউডে যুক্ত হয়েছে।',
      previewReset: 'প্রিভিউ ওয়ার্কস্পেস রিসেট করা হয়েছে।',
      settingsSaved: 'সেটিংস সফলভাবে সংরক্ষিত হয়েছে।',
    },
    roles: {
      Manager: 'ম্যানেজার',
      'Assistant Manager': 'সহকারী ম্যানেজার',
      Member: 'সদস্য',
    },
    memberStatuses: {
      active: 'সক্রিয়',
      inactive: 'নিষ্ক্রিয়',
    },
    bazarCategories: {
      'Vegetables & Fish': 'সবজি ও মাছ',
      'Meat & Poultry': 'মাংস ও পোল্ট্রি',
      'Grocery & Spices': 'মুদি ও মসলা',
      'Cooking Oil & Gas': 'তেল ও গ্যাস',
      Utilities: 'ইউটিলিটি বিল',
      Other: 'অন্যান্য',
    },
    paidFrom: {
      'Mess Fund': 'মেস ফান্ড',
      Personal: 'ব্যক্তিগত',
    },
    paymentMethods: {
      Cash: 'নগদ',
      bKash: 'বিকাশ',
      Nagad: 'নগদ (অ্যাপ)',
      Bank: 'ব্যাংক',
    },
    noticePriorities: {
      Normal: 'সাধারণ',
      Important: 'জরুরি',
    },
    complaintCategories: {
      'Food Quality': 'খাবারের মান',
      'Bazar & Cost': 'বাজার ও খরচ',
      Hygiene: 'পরিচ্ছন্নতা',
      Timing: 'সময়সূচি',
      Other: 'অন্যান্য',
    },
    complaintStatuses: {
      Open: 'খোলা',
      'In Review': 'পর্যালোচনাধীন',
      Resolved: 'সমাধান হয়েছে',
    },
    txCategories: {
      deposit: 'জমা',
      riceStock: 'চালের মজুত',
      memberDeduction: 'সদস্য মিল কর্তন',
      managerDeduction: 'ম্যানেজার কর্তন',
    },
    txSources: {
      messFund: 'মেস ফান্ড',
      managerAccount: 'ম্যানেজার অ্যাকাউন্ট',
      memberAccount: 'সদস্য অ্যাকাউন্ট',
    },
    dashboard: {
      overviewTitle: '{messName} সারসংক্ষেপ',
      windowLabel: 'সময়সীমা {open} – {close}',
      fixedRateLabel: 'নির্ধারিত রেট {rate}/মিল',
      addBazarExpense: 'বাজার খরচ যোগ করুন',
      statsAria: 'মেসের প্রধান পরিসংখ্যান',
      totalMembers: 'মোট সদস্য',
      registeredSub: 'নিবন্ধিত {count} জন',
      todayMealOn: 'আজকের মিল চালু (ON)',
      dailyTotalSub: 'দৈনিক মোট {total}',
      todayMealOff: 'আজকের মিল বন্ধ (OFF)',
      dayLockedDeducted: 'লক ও কর্তন সম্পন্ন',
      windowOpen: 'সময়সীমা খোলা',
      windowLocked: 'সময়সীমা বন্ধ',
      totalBalance: 'মোট ব্যালেন্স',
      mgrShortSub: 'ম্যানেজার: {amount}',
      todayMealCollection: 'আজকের মিল কালেকশন',
      fixedRateSub: 'নির্ধারিত রেট {rate}',
      monthlyExpenses: 'মাসিক খরচ',
      deductedSub: 'কর্তন {amount}',
      chartMemberActivity: 'সদস্যদের সক্রিয়তা',
      chartDailyMeals: 'দৈনিক মিল পরিসংখ্যান',
      chartIncomeVsExpenses: 'আয় বনাম খরচ',
      chartSubtitle: 'দৈনিক মিল সংখ্যা ও হিসাব · {month}',
      chartTabAria: 'গ্রাফ নির্বাচন করুন',
      tabFinance: 'আয় বনাম খরচ',
      tabMeals: 'দৈনিক মিল',
      tabActivity: 'সদস্য সক্রিয়তা',
      depositsLegend: 'জমা:',
      expensesLegend: 'খরচ:',
      totalOnDays7d: 'মোট মিল চালু (৭ দিন):',
      dailyActiveLegend: 'দৈনিক মিল চালু থাকা সদস্য',
      tooltipExpense: 'মিল / বাজার খরচ',
      tooltipOnMembers: '{count} জন চালু',
      tooltipDailyMealOn: 'দৈনিক মিল চালু',
      tooltipMembers: '{count} জন সদস্য',
      tooltipMealOn: 'মিল চালু',
      collectionOverviewTitle: 'মিল কালেকশন ওভারভিউ',
      ofCollectedSub: 'মোট সংগ্রহ {amount} এর মধ্যে',
      openMoneyAria: 'টাকা ব্যবস্থাপনা খুলুন',
      spentLabel: 'খরচ',
      balanceLeft: 'অবশিষ্ট ব্যালেন্স',
      totalExpenses: 'মোট খরচ',
      noData: 'তথ্য নেই',
      todayMealStatusTitle: 'আজকের মিল অবস্থা',
      singleRatioSub: 'দৈনিক চালু/বন্ধ অনুপাত',
      openMealsAria: 'মিল ব্যবস্থাপনা খুলুন',
      membersUnit: 'জন',
      mealOnLabel: 'মিল চালু',
      mealOffLabel: 'মিল বন্ধ',
      countMembers: '{count} জন সদস্য',
      todayMealListTitle: 'আজকের মিল তালিকা',
      finalizedDeducted: 'চূড়ান্ত ও কর্তন সম্পন্ন',
      perOnRate: 'প্রতি চালু মিল {rate}',
      manage: 'পরিচালনা',
      chargeCol: 'চার্জ',
      dailyStatusCol: 'দৈনিক অবস্থা',
      statusOn: 'চালু',
      statusOff: 'বন্ধ',
      recentTransactionsTitle: 'সাম্প্রতিক লেনদেন',
      recentTransactionsSub: 'জমা, খরচ ও মিল কর্তন',
      viewAll: 'সব দেখুন',
      recentComplaintsTitle: 'সাম্প্রতিক অভিযোগ',
      memberFeedbackSub: 'সদস্যদের মতামত',
      recentNoticesTitle: 'সাম্প্রতিক নোটিশ',
      messAnnouncementsSub: 'একক মেসের ঘোষণা',
      noNotices: 'এখনো কোনো নোটিশ প্রকাশিত হয়নি।',
      pinnedLabel: 'পিন করা',
      samplePreviewBadge: 'ফ্রন্টএন্ড প্রিভিউ নমুনা তথ্য',
      totalMemberBalance: 'মোট সদস্য ব্যালেন্স',
      todayMealOnListTitle: 'আজকের মিল চালু সদস্য',
      noComplaints: 'কোনো অভিযোগ নেই।',
      resolve: 'সমাধান',
    },
    members: {
      title: 'মেস সদস্যবৃন্দ',
      subtitle: 'সক্রিয় {active} জন · মোট {total} জন সদস্য',
      addMember: 'সদস্য যোগ করুন',
      filterLabel: 'সদস্য ফিল্টার করুন',
      searchPlaceholder: 'নাম, ফোন বা পদবি দিয়ে খুঁজুন...',
      filterAll: 'সব',
      filterActive: 'সক্রিয়',
      filterInactive: 'নিষ্ক্রিয়',
      emptyState: 'বর্তমান ফিল্টারে কোনো সদস্য পাওয়া যায়নি।',
      addFirstMember: 'প্রথম সদস্য যোগ করুন',
      colMember: 'সদস্য',
      colRoleJoined: 'পদবি ও যোগদান',
      colMeals: 'মিল',
      colDeposits: 'জমা',
      colBalance: 'ব্যালেন্স',
      colStatus: 'অবস্থা',
      colActions: 'অ্যাকশন',
      editAria: '{name} সম্পাদনা করুন',
      removeAria: '{name} মুছে ফেলুন',
      modalEditTitle: 'সদস্য তথ্য সম্পাদনা',
      modalAddTitle: 'নতুন সদস্য যোগ করুন',
      validationName: 'অনুগ্রহ করে সদস্যের নাম লিখুন।',
      validationPhone: 'অনুগ্রহ করে সঠিক ফোন নম্বর লিখুন।',
      validationDeposit: 'প্রারম্ভিক জমা ০ বা তার বেশি হতে হবে।',
      fieldFullName: 'পূর্ণ নাম *',
      placeholderName: 'যেমন: মেহেদী হাসান',
      fieldPhone: 'ফোন নম্বর *',
      placeholderPhone: '+880 17...',
      fieldJoinDate: 'যোগদানের তারিখ',
      fieldEmail: 'ইমেইল (ঐচ্ছিক)',
      placeholderEmail: 'member@email.com',
      fieldRole: 'পদবি',
      fieldStatus: 'অবস্থা',
      fieldOpeningDeposit: 'প্রারম্ভিক মিল জমা (৳, ঐচ্ছিক)',
      placeholderDeposit: 'যেমন: 2000',
      saveChanges: 'পরিবর্তন সংরক্ষণ করুন',
    },
    meals: {
      title: 'একক দৈনিক মিল ব্যবস্থাপনা',
      subtitlePrefix: 'প্রতি সদস্যের জন্য দিনে একবার চালু/বন্ধ · নির্ধারিত চার্জ',
      subtitleSuffix: 'প্রতি চালু মিল',
      selectDateLabel: 'তারিখ নির্বাচন করুন',
      allOn: 'সবাই চালু',
      allOff: 'সবাই বন্ধ',
      statusFinalizedLocked: 'দৈনিক তালিকা চূড়ান্ত ও লক করা',
      statusWindowOpen: 'মিল সময়সীমা খোলা',
      statusWindowExpired: 'মিল সময়সীমা শেষ ও লক করা',
      nowLabel: 'এখন {time}',
      overrideOn: 'ম্যানেজার ওভাররাইড চালু',
      overrideOff: 'ম্যানেজার ওভাররাইড',
      openingTime: 'শুরুর সময়',
      closingTime: 'শেষ সময়',
      updateWindow: 'সময়সীমা আপডেট',
      atomicTitle: 'স্বয়ংক্রিয় দৈনিক হিসাব কর্তন',
      onMembersFormula: '{count} জন চালু × {rate} =',
      completedSummary:
        '{date} তারিখের জন্য সম্পন্ন: {count} জন সদস্যের প্রত্যেকের অ্যাকাউন্ট থেকে {rate} এবং ম্যানেজারের অ্যাকাউন্ট থেকে {total} কর্তন করা হয়েছে। পুনরায় কর্তন বন্ধ করা আছে।',
      pendingSummary:
        'একটি অ্যাটমিক লেনদেনে সম্পন্ন হবে: {count} জন চালু সদস্যের প্রত্যেক অ্যাকাউন্ট থেকে {rate} এবং ম্যানেজারের অ্যাকাউন্ট থেকে {total} আলাদা অডিট এন্ট্রি হিসেবে কাটা হবে। বন্ধ সদস্যদের চার্জ ৳০।',
      permanentLockActive: 'স্থায়ী লক সক্রিয়',
      cannotRunTwice: 'একই দিনে দুইবার কর্তন করা যাবে না',
      alreadyDeducted: 'ইতিমধ্যে কর্তন হয়েছে',
      processing: 'প্রক্রিয়াকরণ চলছে...',
      lockAndDeduct: 'লক ও কর্তন ({total})',
      listTitle: 'দৈনিক মিল তালিকা · {date}',
      listSummary: '{on} চালু · {off} বন্ধ · মোট চার্জ',
      lockedOutsideWindow: 'সময়সীমার বাইরে লক করা · সম্পাদনার জন্য ম্যানেজার ওভাররাইড চালু করুন',
      colMember: 'সদস্য',
      colRole: 'পদবি',
      colDailyStatus: 'দৈনিক অবস্থা',
      colCharge: 'চার্জ',
      colAccountState: 'হিসাবের অবস্থা',
      toggleAria: '{name} এর দৈনিক মিল {next} করুন',
      mealOn: 'মিল চালু',
      mealOff: 'মিল বন্ধ',
      stateDeductedOnce: 'একবার কর্তন হয়েছে',
      stateNotCharged: 'চার্জ নেই',
      statePending: 'কর্তন অপেক্ষমাণ',
      stateNoCharge: 'কোনো চার্জ নেই',
      auditLogTitle: 'স্থায়ী দৈনিক কর্তন অডিট লগ',
      auditLogSubtitle: 'লক ও অ্যাটমিক ডাবল-এন্ট্রি কর্তনের পর সংরক্ষিত অপরিবর্তনীয় তালিকা',
      colDateRef: 'তারিখ ও রেফ',
      colFinalOnMembers: 'চূড়ান্ত চালু সদস্যবৃন্দ',
      colRate: 'রেট',
      colManagerDebit: 'ম্যানেজার ডেবিট',
      colExecutedBy: 'সম্পাদনকারী',
      auditOnCount: '{count} জন চালু:',
    },
    money: {
      title: 'টাকা ব্যবস্থাপনা',
      subtitle: 'সদস্যদের জমা, নির্ধারিত রেট ({rate}/দিন) ও ম্যানেজার অ্যাকাউন্ট ব্যালেন্স',
      recordDeposit: 'জমা লিখুন',
      managerBalanceCard: 'ম্যানেজার অ্যাকাউন্ট ব্যালেন্স',
      managerBalanceSub: 'প্রারম্ভিক {opening} · কর্তন {deducted}',
      totalCollectedCard: 'মোট সংগৃহীত জমা',
      totalMemberDebitsCard: 'মোট সদস্য মিল কর্তন',
      totalDueCard: 'মোট বকেয়া',
      balancesTableTitle: 'সদস্য অ্যাকাউন্ট ব্যালেন্স',
      balancesTableSubtitle: 'মোট জমা থেকে কর্তনকৃত মিল চার্জ ও ফিক্সড খরচ বাদ দিয়ে',
      colMember: 'সদস্য',
      colDeposits: 'জমা',
      colMealDebits: 'মিল কর্তন',
      colFixed: 'ফিক্সড',
      colBalance: 'ব্যালেন্স',
      deductedDaysSub: '{count} দিন কর্তন হয়েছে',
      depositHistoryTitle: 'জমার ইতিহাস',
      emptyDeposits: 'এখনও কোনো জমা নথিভুক্ত হয়নি।',
      deleteDepositAria: '{name} এর জমা মুছুন',
      modalTitle: 'সদস্যের জমা নথিভুক্ত করুন',
      validationMember: 'অনুগ্রহ করে একজন সদস্য নির্বাচন করুন।',
      validationAmount: 'অনুগ্রহ করে ৳০ এর বেশি জমার পরিমাণ লিখুন।',
      fieldMember: 'সদস্য *',
      fieldAmount: 'পরিমাণ (৳) *',
      placeholderAmount: 'যেমন: 1500',
      fieldMethod: 'মাধ্যম',
      fieldDate: 'তারিখ',
      fieldNote: 'নোট (ঐচ্ছিক)',
      placeholderNote: 'যেমন: মাসের মধ্যবর্তী জমা',
      saveDeposit: 'জমা সংরক্ষণ করুন',
    },
    bazar: {
      title: 'বাজার ব্যবস্থাপনা',
      subtitle: '{count}টি বাজার এন্ট্রি · মোট',
      addEntry: 'বাজার এন্ট্রি যোগ করুন',
      allCategories: 'সকল বিভাগ',
      emptyState: 'এই বিভাগে এখনও কোনো বাজার খরচ নেই।',
      colDate: 'তারিখ',
      colItems: 'কেনা পণ্যসমূহ',
      colShopper: 'বাজারকারী',
      colCategorySource: 'বিভাগ ও উৎস',
      colAmount: 'পরিমাণ',
      colAction: 'অ্যাকশন',
      deleteAria: 'বাজার এন্ট্রি মুছুন {items}',
      modalTitle: 'বাজার খরচ যোগ করুন',
      validationItems: 'অনুগ্রহ করে কেনা পণ্যের বিবরণ লিখুন।',
      validationAmount: 'পরিমাণ ৳০ এর বেশি হতে হবে।',
      fieldItems: 'কেনা পণ্যসমূহ *',
      placeholderItems: 'যেমন: মুরগি ৩ কেজি, আলু, পেঁয়াজ, মসলা',
      fieldAmount: 'পরিমাণ (৳) *',
      placeholderAmount: 'যেমন: 1250',
      fieldDate: 'তারিখ',
      fieldShopper: 'বাজারকারী',
      fieldPaidFrom: 'পরিশোধের উৎস',
      fieldCategory: 'বিভাগ',
      saveExpense: 'খরচ সংরক্ষণ করুন',
    },
    rice: {
      title: 'চাল ব্যবস্থাপনা',
      subtitle: 'চালের মজুত, দৈনিক রান্নার ব্যবহার এবং পুনরায় ক্রয়ের সীমা ট্র্যাক করুন',
      logUsage: 'ব্যবহার লিখুন',
      addStock: 'চাল মজুত যোগ করুন',
      remainingStock: 'অবশিষ্ট চাল',
      lowSuffix: '· কম',
      totalStockedIn: 'মোট ক্রয়কৃত চাল',
      consumedSoFar: 'মোট ব্যবহৃত চাল',
      estimatedDaysLeft: 'আনুমানিক চলবে',
      reserveLabel: 'বর্তমান মজুত ({pct}%)',
      avgDailyUse: 'গড় দৈনিক ব্যবহার: {avg} কেজি/দিন · সতর্কতা সীমা {threshold} কেজি',
      logTitle: 'চালের মজুত ও ব্যবহার লগ',
      colDate: 'তারিখ',
      colEntry: 'ধরন',
      colNote: 'নোট',
      colQuantity: 'পরিমাণ',
      colCost: 'খরচ',
      colAction: 'অ্যাকশন',
      entryStockAdded: 'মজুত যুক্ত',
      entryConsumed: 'ব্যবহৃত',
      deleteAria: 'চালের লগ মুছুন {note}',
      modalAddTitle: 'চাল মজুত যোগ করুন',
      modalUsageTitle: 'দৈনিক চালের ব্যবহার লিখুন',
      validationQty: 'পরিমাণ (কেজি) অবশ্যই ০ এর বেশি হতে হবে।',
      validationCost: 'অনুগ্রহ করে সঠিক খরচ (টাকা) লিখুন।',
      defaultPurchaseNote: 'চালের মজুত ক্রয়',
      defaultCookingNote: 'দৈনিক রান্না',
      fieldQty: 'পরিমাণ (কেজি) *',
      fieldDate: 'তারিখ',
      fieldCost: 'মোট খরচ (৳) *',
      fieldPurchasedBy: 'ক্রেতা',
      fieldNote: 'নোট',
      placeholderStockNote: 'মিনিকেট ৫০ কেজি বস্তা',
      placeholderUsageNote: 'দৈনিক রান্নার চাল',
      saveEntry: 'সংরক্ষণ করুন',
    },
    transactions: {
      title: 'লেনদেন ও অডিট ট্রেইল',
      depositsLabel: 'জমা:',
      debitsLabel: 'ডেবিট:',
      tabAll: 'সব',
      tabDeposits: 'জমা',
      tabMemberDebits: 'সদস্য কর্তন',
      tabManagerDebits: 'ম্যানেজার কর্তন',
      tabBazar: 'বাজার',
      tabRice: 'চাল',
      searchLabel: 'লেনদেন খুঁজুন',
      searchPlaceholder: 'বিবরণ, সদস্য বা রেফারেন্স খুঁজুন...',
      emptyState: 'কোনো লেনদেন পাওয়া যায়নি।',
      colDate: 'তারিখ',
      colDescRef: 'বিবরণ ও রেফ',
      colAccount: 'অ্যাকাউন্ট',
      colCategory: 'বিভাগ',
      colAmount: 'পরিমাণ',
      defaultDepositTitle: 'মিল ফান্ড জমা',
      ricePurchaseTitle: 'চাল ক্রয় ({qty} কেজি)',
      memberMealChargeDesc: 'দৈনিক মিল চার্জ ({name}) · {date}',
      managerMealExpenseDesc: 'মোট দৈনিক মিল খরচ ({count} × {rate}) · {date}',
    },
    notices: {
      title: 'নোটিশ বোর্ড',
      subtitle: 'সকল সদস্যের সাথে ঘোষণা, খাবারের তালিকা ও জমার তাগিদ শেয়ার করুন',
      postNotice: 'নোটিশ দিন',
      emptyState: 'এখনও কোনো নোটিশ প্রকাশ করা হয়নি।',
      pinnedPrefix: 'পিন করা · ',
      postedBy: 'প্রকাশক: {author}',
      pinAria: '{title} পিন করুন',
      unpinAria: '{title} আনপিন করুন',
      deleteAria: '{title} নোটিশ মুছুন',
      modalTitle: 'নতুন নোটিশ প্রকাশ করুন',
      validationRequired: 'অনুগ্রহ করে নোটিশের শিরোনাম ও বার্তা উভয়ই লিখুন।',
      fieldTitle: 'শিরোনাম *',
      placeholderTitle: 'যেমন: রবিবারে মাসিক মিটিং',
      fieldMessage: 'বার্তা *',
      placeholderMessage: 'সকল সদস্যের জন্য বিস্তারিত লিখুন...',
      fieldPriority: 'গুরুত্ব',
      pinToTop: 'উপরে পিন করুন',
      publishNotice: 'নোটিশ প্রকাশ করুন',
    },
    complaints: {
      title: 'অভিযোগ ও মতামত',
      subtitle: 'অনিষ্পন্ন {unresolved}টি · মোট {total}টি',
      logComplaint: 'অভিযোগ লিখুন',
      filterAll: 'সব',
      emptyState: 'এই তালিকায় কোনো অভিযোগ নেই।',
      submittedByLine: '{category} · দাখিলকারী: {name} · {date}',
      statusSelectAria: '{title} এর অবস্থা',
      deleteAria: '{title} অভিযোগ মুছুন',
      modalTitle: 'সদস্যের অভিযোগ দাখিল করুন',
      validationRequired: 'অনুগ্রহ করে শিরোনাম ও বিবরণ উভয়ই লিখুন।',
      fieldSubject: 'বিষয় *',
      placeholderSubject: 'যেমন: খাবার ঠান্ডা পরিবেশন করা হয়েছে',
      fieldSubmittedBy: 'দাখিলকারী',
      fieldCategory: 'বিভাগ',
      fieldDetails: 'বিস্তারিত *',
      placeholderDetails: 'সমস্যাটি সংক্ষেপে লিখুন...',
      submit: 'জমা দিন',
    },
    reports: {
      title: 'মাসিক হিসাব বিবরণী',
      subtitle: '{messName} · {month} · নির্ধারিত মিল রেট {rate}',
      printPdf: 'PDF ডাউনলোড করুন',
      exportingPdf: 'PDF তৈরি হচ্ছে...',
      pdfDownloaded: 'PDF রিপোর্ট ডাউনলোড হয়েছে।',
      pdfFailed: 'PDF তৈরি করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
      exportCsv: 'CSV ডাউনলোড',
      fixedRateCard: 'নির্ধারিত দৈনিক মিল রেট',
      totalOnDaysSub: 'মোট {count}টি চালু মিল-দিন',
      managerDeductedCard: 'ম্যানেজার মোট কর্তন',
      balanceSub: 'ব্যালেন্স: {amount}',
      totalDepositsCard: 'মোট জমা',
      memberDebitsSub: 'সদস্য মিল কর্তন: {amount}',
      purchasesCard: 'বাজার ও চাল ক্রয়',
      fixedChargesSub: 'ফিক্সড খরচ: {amount}',
      sheetTitle: 'সদস্যভিত্তিক হিসাব বিবরণী',
      colMember: 'সদস্য',
      colDeductedDays: 'কর্তনকৃত দিন',
      colMealDebits: 'মিল কর্তন',
      colFixedCost: 'ফিক্সড খরচ',
      colTotalCost: 'মোট খরচ',
      colDeposits: 'মোট জমা',
      colFinalSettlement: 'চূড়ান্ত হিসাব',
      refundLabel: 'ফেরত {amount}',
      dueLabel: 'বকেয়া {amount}',
      csvFilenameSuffix: 'hisab-report',
      csvHeaders: [
        'সদস্যের নাম',
        'পদবি',
        'অবস্থা',
        'মোট চালু দিন',
        'কর্তনকৃত দিন',
        'নির্ধারিত মিল রেট (BDT)',
        'মিল খরচ (BDT)',
        'ফিক্সড খরচ (BDT)',
        'মোট খরচ (BDT)',
        'মোট জমা (BDT)',
        'ব্যালেন্স (BDT)',
      ],
      printGeneratedNote: 'মেস ম্যানেজার দ্বারা প্রস্তুতকৃত · সকল হিসাব বাংলাদেশি টাকায় (৳)',
    },
    settings: {
      title: 'সেটিংস',
      subtitle: 'একক মেস কনফিগারেশন, নির্ধারিত মিল রেট, সময়সীমা এবং ফায়ারস্টোর ক্লাউড সিঙ্ক',
      cloudConnectedTitle: 'ক্লাউড সিঙ্ক সংযুক্ত',
      cloudConnectTitle: 'গুগল ক্লাউড সিঙ্ক সংযুক্ত করুন',
      cloudConnectedDesc:
        '{email} হিসেবে সাইন ইন করা আছে। আপনার মেসের তথ্য ফায়ারস্টোরে নিরাপদে সিঙ্ক হচ্ছে।',
      cloudConnectDesc:
        'সদস্য, দৈনিক মিল লগ ও অ্যাটমিক কর্তন অডিট ট্রেইল ক্লাউডে সংরক্ষণ করতে গুগল দিয়ে সাইন ইন করুন।',
      loadSampleMembers: 'নমুনা সদস্য লোড করুন',
      configTitle: 'একক মেস ও মিল নিয়মাবলি',
      fieldMessName: 'মেসের নাম',
      fieldManagerName: 'অনুমোদিত ম্যানেজারের নাম',
      fieldAddress: 'মেসের ঠিকানা',
      fieldFixedMealRate: 'নির্ধারিত দৈনিক মিল রেট (৳) *',
      fieldManagerOpeningBalance: 'ম্যানেজার প্রারম্ভিক ব্যালেন্স (৳)',
      fieldWindowOpen: 'দৈনিক মিল শুরুর সময়',
      fieldWindowClose: 'দৈনিক মিল শেষ সময় (স্বয়ংক্রিয় লক)',
      fieldMonthLabel: 'চলতি মাসের নাম',
      fieldMonthlyFixedCost: 'মাসিক ফিক্সড খরচ / সদস্য (৳)',
      fieldRiceThreshold: 'চাল কম মজুত সতর্কতা (কেজি)',
      validationNamesRequired: 'মেসের নাম ও ম্যানেজারের নাম আবশ্যক।',
      validationRatePositive: 'নির্ধারিত মিল রেট ৳০ এর বেশি হতে হবে।',
      saveSettings: 'সেটিংস সংরক্ষণ করুন',
      resetPreviewData: 'প্রিভিউ ডাটা রিসেট করুন',
      languageSectionTitle: 'ইন্টারফেস ভাষা',
      languageSectionDesc: 'ইংরেজি অথবা বাংলা নির্বাচন করুন। সংরক্ষিত আর্থিক হিসাব সর্বদা BDT (৳) তে অপরিবর্তিত থাকবে।',
    },
    phase3Auth: {
      openSignIn: 'অ্যাকাউন্ট / লগইন',
      signedInAs: '{name} ({role}) হিসেবে লগইন আছেন',
      tabLogin: 'লগইন',
      tabSetup: 'অ্যাডমিন সেটআপ',
      tabRegister: 'নিবন্ধন',
      tabPassword: 'পাসওয়ার্ড',
      titleLogin: 'মেস ম্যানেজারে লগইন করুন',
      titleSetup: 'প্রথম অ্যাডমিন অ্যাকাউন্ট তৈরি করুন',
      titleRegister: 'সদস্য নিবন্ধনের আবেদন',
      titlePassword: 'পাসওয়ার্ড পরিবর্তন করুন',
      setupHint: 'এখনো কোনো অ্যাডমিন অ্যাকাউন্ট তৈরি হয়নি। ব্যাকএন্ড পরিচালনার জন্য প্রথম অ্যাডমিন অ্যাকাউন্ট তৈরি করুন।',
      usernameLabel: 'ইউজারনেম',
      displayNameLabel: 'পূর্ণ নাম',
      phoneLabel: 'মোবাইল নম্বর',
      emailLabel: 'ইমেইল (ঐচ্ছিক)',
      passwordLabel: 'পাসওয়ার্ড',
      currentPasswordLabel: 'বর্তমান পাসওয়ার্ড',
      newPasswordLabel: 'নতুন পাসওয়ার্ড (ন্যূনতম ৮ অক্ষর)',
      submitLogin: 'লগইন করুন',
      submitSetup: 'অ্যাডমিন অ্যাকাউন্ট তৈরি করুন',
      submitRegister: 'নিবন্ধন জমা দিন',
      submitPassword: 'পাসওয়ার্ড আপডেট করুন',
      googleButton: 'গুগল দিয়ে চালিয়ে যান',
      orDivider: 'অথবা',
      logoutButton: 'লগআউট করুন',
      closeAria: 'লগইন ডায়ালগ বন্ধ করুন',
      registerSuccess: 'নিবন্ধন জমা হয়েছে। লগইন করার আগে অ্যাডমিনের অনুমোদন প্রয়োজন।',
      passwordSuccess: 'পাসওয়ার্ড আপডেট হয়েছে। অনুগ্রহ করে আবার লগইন করুন।',
    },
    authPages: {
      brandSubtitle: 'একক মেস পরিচালনা ও হিসাবরক্ষক',
      roleSuperAdmin: 'সুপার অ্যাডমিন',
      emailLabel: 'ইমেইল ঠিকানা',
      emailPlaceholder: 'you@example.com',
      passwordLabel: 'পাসওয়ার্ড',
      confirmPasswordLabel: 'পাসওয়ার্ড নিশ্চিত করুন',
      fullNameLabel: 'পূর্ণ নাম',
      fullNamePlaceholder: 'আপনার পূর্ণ নাম লিখুন',
      phoneLabel: 'মোবাইল নম্বর',
      phonePlaceholder: '01XXXXXXXXX',
      addressLabel: 'ঠিকানা / রুম তথ্য',
      addressPlaceholder: 'বাসা, রোড বা রুম নম্বর লিখুন',
      requestedRoleLabel: 'আবেদনকৃত অ্যাকাউন্টের ধরন',
      requestedRoleMember: 'সদস্য',
      requestedRoleManager: 'ম্যানেজার (সুপার অ্যাডমিন অনুমোদন প্রয়োজন)',
      setupSecretLabel: 'সেটআপ সিক্রেট (সার্ভারে নির্ধারিত)',
      setupSecretPlaceholder: 'সেটআপ সিক্রেট লিখুন',
      currentPasswordLabel: 'বর্তমান পাসওয়ার্ড',
      newPasswordLabel: 'নতুন পাসওয়ার্ড (ন্যূনতম ৮ অক্ষর)',
      showPassword: 'পাসওয়ার্ড দেখান',
      hidePassword: 'পাসওয়ার্ড লুকান',
      loginTitle: 'আপনার অ্যাকাউন্টে লগইন করুন',
      loginSubtitle: 'আপনার ড্যাশবোর্ডে প্রবেশ করতে নিবন্ধিত ইমেইল ও পাসওয়ার্ড দিন।',
      loginSubmit: 'লগইন করুন',
      forgotPasswordLink: 'পাসওয়ার্ড ভুলে গেছেন?',
      noAccountPrompt: 'এই মেসে নতুন?',
      createAccountLink: 'অ্যাকাউন্টের জন্য আবেদন করুন',
      superAdminPortalLink: 'সুপার অ্যাডমিন লগইন',
      backToLogin: 'সদস্য / ম্যানেজার লগইনে ফিরুন',
      superAdminTitle: 'সুপার অ্যাডমিন পোর্টাল',
      superAdminSubtitle: 'শুধুমাত্র একক ওয়েবসাইট মালিকের জন্য সংরক্ষিত নিরাপদ লগইন।',
      superAdminBadge: 'শুধুমাত্র মালিকের প্রবেশ',
      superAdminLoginSubmit: 'সুপার অ্যাডমিন হিসেবে লগইন',
      superAdminSetupTitle: 'একক সুপার অ্যাডমিন সেটআপ',
      superAdminSetupSubtitle: 'এখনো কোনো সুপার অ্যাডমিন তৈরি হয়নি। আপনার ব্যক্তিগত লগইন তথ্য সেট করুন। এটি সম্পন্ন হলে স্থায়ীভাবে লক হয়ে যাবে।',
      superAdminSetupNotice: 'ডাটাবেসে শুধুমাত্র একটি সুপার অ্যাডমিন অ্যাকাউন্ট অনুমোদিত। পাসওয়ার্ডটি নিরাপদে সংরক্ষণ করুন।',
      superAdminSetupSubmit: 'তৈরি করে স্থায়ীভাবে লক করুন',
      superAdminLockedBanner: 'সুপার অ্যাডমিন ইতিমধ্যেই সেট করা হয়েছে এবং একটি অ্যাকাউন্টে লক করা আছে।',
      registerTitle: 'নতুন আবেদন জমা দিন',
      registerSubtitle: 'সদস্য বা ম্যানেজার হিসেবে আবেদন করুন। সুপার অ্যাডমিনের অনুমোদনের আগ পর্যন্ত অ্যাকাউন্টটি অপেক্ষমাণ থাকবে।',
      registerApprovalNote: 'সাধারণ নিবন্ধন থেকে সুপার অ্যাডমিন বা অ্যাডমিন ভূমিকা নেওয়া যাবে না।',
      registerSubmit: 'আবেদন জমা দিন',
      alreadyHaveAccount: 'ইতিমধ্যেই অ্যাকাউন্ট আছে?',
      passwordMismatchError: 'দুটি পাসওয়ার্ড এক নয়।',
      forgotTitle: 'পাসওয়ার্ড রিসেট করুন',
      forgotSubtitle: 'ওয়ান-টাইম রিসেট টোকেন পেতে আপনার নিবন্ধিত ইমেইল ঠিকানা লিখুন।',
      forgotSubmit: 'রিসেট লিংক অনুরোধ করুন',
      forgotSentNotice: 'এই ইমেইলের সাথে সক্রিয় অ্যাকাউন্ট থাকলে রিসেট টোকেন তৈরি হয়েছে।',
      resetTokenHint: 'ডেভেলপমেন্ট রিসেট টোকেন (ইমেইল সার্ভার যুক্ত নয়):',
      goToResetLink: 'টোকেন ও নতুন পাসওয়ার্ড দিন',
      resetTitle: 'নতুন পাসওয়ার্ড নির্ধারণ করুন',
      resetSubtitle: 'রিসেট টোকেনটি বসিয়ে একটি শক্তিশালী নতুন পাসওয়ার্ড দিন।',
      resetTokenLabel: 'রিসেট টোকেন',
      resetSubmit: 'পাসওয়ার্ড আপডেট করুন',
      resetSuccessNotice: 'পাসওয়ার্ড সফলভাবে আপডেট হয়েছে। এখন আপনি লগইন করতে পারেন।',
      pendingTitle: 'সুপার অ্যাডমিন অনুমোদনের অপেক্ষায়',
      pendingSubtitle: 'আপনার আবেদনটি জমা হয়েছে এবং বর্তমানে পর্যালোচনাধীন রয়েছে।',
      pendingHint: 'সুপার অ্যাডমিন অনুমোদন না দেওয়া পর্যন্ত আপনি কোনো ড্যাশবোর্ডে প্রবেশ করতে পারবেন না।',
      pendingApplicantLabel: 'আবেদনকারীর ইমেইল',
      pendingRoleLabel: 'আবেদনকৃত ভূমিকা',
      checkStatusButton: 'লগইন পেজে ফিরুন',
      rejectedTitle: 'আবেদন প্রত্যাখ্যাত হয়েছে',
      rejectedSubtitle: 'সুপার অ্যাডমিন আপনার নিবন্ধন আবেদনটি অনুমোদন করেননি।',
      rejectedNoteLabel: 'সুপার অ্যাডমিনের মন্তব্য',
      rejectedHint: 'এটি ভুল মনে হলে অনুগ্রহ করে সরাসরি মেস মালিকের সাথে যোগাযোগ করুন।',
      logoutConfirmTitle: 'লগআউট নিশ্চিত করুন',
      logoutConfirmDesc: 'আপনি কি আপনার সেশন শেষ করতে চান? পুনরায় প্রবেশ করতে আবার লগইন করতে হবে।',
      logoutCancel: 'বাতিল করুন',
      logoutConfirmButton: 'হ্যাঁ, লগআউট করুন',
      signingOut: 'লগআউট হচ্ছে...',
      checkingSession: 'সেশন যাচাই হচ্ছে...',
      roleRestrictedTitle: 'প্রবেশ সংরক্ষিত',
      roleRestrictedDesc: 'আপনার বর্তমান ভূমিকায় এই পেজটি দেখার অনুমতি নেই।',
      goToMyDashboard: 'আমার ড্যাশবোর্ডে যান',
    },
    approvals: {
      pageTitle: 'অনুমোদন কেন্দ্র',
      pageSubtitle: 'সদস্য ও ম্যানেজার নিবন্ধন আবেদন পর্যালোচনা করুন। শুধুমাত্র সুপার অ্যাডমিন অনুমোদন বা প্রত্যাখ্যান করতে পারবেন।',
      tabPendingMembers: 'অপেক্ষমাণ সদস্য',
      tabPendingManagers: 'অপেক্ষমাণ ম্যানেজার আবেদন',
      tabApproved: 'অনুমোদিত অ্যাকাউন্ট',
      tabRejected: 'প্রত্যাখ্যাত আবেদন',
      emptyList: 'এই তালিকায় এখনো কোনো আবেদন নেই।',
      colApplicant: 'আবেদনকারী',
      colRoleRequested: 'আবেদনকৃত ভূমিকা',
      colContact: 'মোবাইল',
      colSubmitted: 'জমার তারিখ',
      colStatus: 'অবস্থা',
      colActions: 'পদক্ষেপ',
      statusPending: 'অপেক্ষমাণ',
      statusApproved: 'অনুমোদিত',
      statusRejected: 'প্রত্যাখ্যাত',
      detailsTitle: 'আবেদনের বিস্তারিত তথ্য',
      fieldFullName: 'পূর্ণ নাম',
      fieldEmail: 'ইমেইল',
      fieldPhone: 'মোবাইল নম্বর',
      fieldAddress: 'ঠিকানা',
      fieldRequestedRole: 'আবেদনকৃত ভূমিকা',
      fieldCurrentRole: 'বর্তমান নির্ধারিত ভূমিকা',
      fieldSubmittedAt: 'আবেদনের সময়',
      fieldReviewedAt: 'পর্যালোচনার সময়',
      fieldExistingNote: 'মন্তব্য',
      reviewNoteLabel: 'অনুমোদন / প্রত্যাখ্যান মন্তব্য (ঐচ্ছিক)',
      reviewNotePlaceholder: 'এই সিদ্ধান্তের জন্য সংক্ষিপ্ত মন্তব্য লিখুন...',
      approveButton: 'অ্যাকাউন্ট অনুমোদন করুন',
      rejectButton: 'আবেদন প্রত্যাখ্যান করুন',
      approvedToast: 'অ্যাকাউন্ট অনুমোদিত ও সক্রিয় করা হয়েছে।',
      rejectedToast: 'আবেদনটি প্রত্যাখ্যান করা হয়েছে।',
      pendingBadgeCount: '{count}টি অপেক্ষমাণ',
      refreshButton: 'রিফ্রেশ',
      selectApplicantPrompt: 'বিস্তারিত দেখতে ও সিদ্ধান্ত নিতে তালিকা থেকে একটি আবেদন নির্বাচন করুন।',
      managerApprovalWarning: 'অনুমোদন দিলে এই অ্যাকাউন্ট মিল, জমা ও বাজার পরিচালনার ম্যানেজার অনুমতি পাবে।',
      memberApprovalNote: 'অনুমোদন দিলে অ্যাকাউন্টটি শুধুমাত্র সদস্য ড্যাশবোর্ডের প্রবেশাধিকার পাবে।',
      superAdminOnlyNotice: 'সংরক্ষিত সুপার অ্যাডমিন কার্যক্রম',
    },
    memberPortal: {
      welcomeTitle: 'স্বাগতম, {name}',
      welcomeSubtitle: 'আপনার ব্যক্তিগত মিল অবস্থা, ব্যালেন্স ও মেসের আপডেট।',
      cardBalance: 'আমার বর্তমান ব্যালেন্স',
      cardDeposited: 'মোট জমা',
      cardMealCost: 'মোট মিল খরচ',
      cardTodayMeal: 'আজকের মিল',
      cardMealRate: 'নির্ধারিত মিল রেট',
      cardCurrentDue: 'বর্তমান বকেয়া',
      mealOnLabel: 'চালু (ON)',
      mealOffLabel: 'বন্ধ (OFF)',
      mealNotSet: 'নির্ধারিত হয়নি',
      windowOpenLabel: 'সময় খোলা আছে',
      windowClosedLabel: 'সময় লক হয়েছে',
      finalizedLabel: 'আজকের হিসাব চূড়ান্ত',
      turnMealOn: 'মিল চালু করুন (ON)',
      turnMealOff: 'মিল বন্ধ করুন (OFF)',
      mealWindowHours: 'দৈনিক সময়সূচি: {open} – {close} (Asia/Dhaka)',
      mealLockedHint: 'নির্ধারিত সময়ের বাইরে বা দৈনিক হিসাব চূড়ান্ত হওয়ার পর মিল পরিবর্তন লক থাকে।',
      mealUpdatedNotice: 'আপনার আজকের মিল অবস্থা আপডেট হয়েছে।',
      recentTransactionsTitle: 'আমার সাম্প্রতিক পেমেন্ট ও কর্তন',
      latestNoticesTitle: 'সর্বশেষ নোটিশ',
      noTransactionsYet: 'এখনো কোনো ব্যক্তিগত লেনদেন নেই।',
      noMealsYet: 'এখনো কোনো মিলের ইতিহাস নেই।',
      noNoticesYet: 'এখনো কোনো নোটিশ প্রকাশিত হয়নি।',
      noComplaintsYet: 'আপনি এখনো কোনো অভিযোগ জমা দেননি।',
      noNotificationsYet: 'এই মুহূর্তে কোনো নতুন বিজ্ঞপ্তি নেই।',
      accountTitle: 'আমার হিসাব',
      accountSubtitle: 'আপনার ব্যক্তিগত জমা, মিল কর্তন ও বর্তমান ব্যালেন্সের সারসংক্ষেপ।',
      totalOtherCharges: 'অন্যান্য চার্জ',
      mealHistoryTitle: 'মিলের ইতিহাস',
      mealHistorySubtitle: 'আপনার দৈনিক চালু/বন্ধ মিলের তালিকা।',
      colDate: 'তারিখ',
      colStatus: 'অবস্থা',
      colLocked: 'লক',
      colNote: 'মন্তব্য',
      lockedYes: 'লকড',
      lockedNo: 'খোলা',
      paymentsTitle: 'পেমেন্ট ও রসিদ',
      paymentsSubtitle: 'আপনার ব্যক্তিগত জমার রসিদ ও দৈনিক মিল খরচের হিসাব।',
      colRef: 'রেফারেন্স',
      colType: 'ধরন',
      colAmount: 'পরিমাণ',
      colBalanceAfter: 'পরবর্তী ব্যালেন্স',
      noticesTitle: 'নোটিশ',
      noticesSubtitle: 'মেস কর্তৃপক্ষের আনুষ্ঠানিক ঘোষণা।',
      pinnedLabel: 'পিন করা',
      notificationsTitle: 'বিজ্ঞপ্তি',
      notificationsSubtitle: 'আপনার মিল সময়সূচি, নোটিশ ও অভিযোগের আপডেট।',
      complaintsTitle: 'অভিযোগ',
      complaintsSubtitle: 'সমস্যা জানান এবং শুধুমাত্র আপনার নিজের অভিযোগগুলোর অবস্থা দেখুন।',
      submitComplaintTitle: 'নতুন অভিযোগ জমা দিন',
      complaintTitleLabel: 'বিষয়',
      complaintCategoryLabel: 'বিভাগ',
      complaintDescLabel: 'বিস্তারিত',
      complaintSubmitBtn: 'অভিযোগ জমা দিন',
      complaintSubmittedNotice: 'অভিযোগ সফলভাবে জমা হয়েছে।',
      resolutionNoteLabel: 'সমাধানের মন্তব্য',
      profileTitle: 'আমার প্রোফাইল',
      profileSubtitle: 'আপনার ব্যক্তিগত অ্যাকাউন্টের তথ্য ও ভূমিকা।',
      fieldRole: 'ভূমিকা',
      fieldStatus: 'অ্যাকাউন্ট অবস্থা',
      fieldPhone: 'মোবাইল নম্বর',
      fieldAddress: 'ঠিকানা',
      changePasswordBtn: 'পাসওয়ার্ড পরিবর্তন করুন',
      settingsTitle: 'সেটিংস',
      settingsSubtitle: 'আপনার পছন্দের ভাষা ও অ্যাকাউন্টের নিরাপত্তা পরিচালনা করুন।',
      securitySectionTitle: 'অ্যাকাউন্ট নিরাপত্তা',
      securitySectionDesc: 'আপনার সদস্য অ্যাকাউন্ট নিরাপদ রাখতে পাসওয়ার্ড পরিবর্তন করুন।',
      noLinkedMemberWarning: 'আপনার অ্যাকাউন্টের সাথে এখনো কোনো সদস্য প্রোফাইল যুক্ত হয়নি। সুপার অ্যাডমিনের সাথে যোগাযোগ করুন।',
      viewAllLink: 'সব দেখুন',
      loadingText: 'আপনার তথ্য লোড হচ্ছে...',
      personalNote: 'শুধুমাত্র আপনার অ্যাকাউন্টের জন্য',
    },
    assistantPortal: {
      title: 'সহকারী ম্যানেজার ড্যাশবোর্ড',
      subtitle: 'সুপার অ্যাডমিন কর্তৃক নির্ধারিত মডিউলগুলোতে শুধুমাত্র প্রবেশাধিকার রয়েছে।',
      assignedModulesHeading: 'বরাদ্দকৃত ব্যবস্থাপনা মডিউল',
      noModulesTitle: 'এখনো কোনো ব্যবস্থাপনা অনুমতি বরাদ্দ হয়নি',
      noModulesDesc: 'সুপার অ্যাডমিন এখনো আপনার অ্যাকাউন্টে কোনো ব্যবস্থাপনা মডিউল বরাদ্দ করেননি। আপনি নিজের মিল ও নোটিশ দেখতে পারবেন।',
      openModuleBtn: 'মডিউল খুলুন',
      personalSectionHeading: 'আমার ব্যক্তিগত প্রবেশাধিকার',
      badgeAssigned: 'বরাদ্দকৃত',
    },
    adminRoles: {
      pageTitle: 'ভূমিকা ও অনুমতি ব্যবস্থাপনা',
      pageSubtitle: 'ব্যবহারকারীর ভূমিকা নির্ধারণ করুন এবং সহকারী ম্যানেজারদের নির্দিষ্ট অনুমতি দিন।',
      colUser: 'ব্যবহারকারী',
      colRole: 'ভূমিকা',
      colStatus: 'অবস্থা',
      colPermissions: 'নির্ধারিত অনুমতি',
      saveRoleBtn: 'ভূমিকা আপডেট করুন',
      savePermsBtn: 'অনুমতি সংরক্ষণ করুন',
      activeLabel: 'সক্রিয়',
      inactiveLabel: 'নিষ্ক্রিয়',
      lockedOwnerLabel: 'লককৃত মালিক',
      superAdminOnlyWarning: 'শুধুমাত্র সুপার অ্যাডমিন',
      updatedRoleToast: 'ব্যবহারকারীর ভূমিকা আপডেট হয়েছে।',
      updatedPermsToast: 'অনুমতি আপডেট হয়েছে।',
      updatedStatusToast: 'অ্যাকাউন্টের অবস্থা আপডেট হয়েছে।',
      selectUserPrompt: 'ভূমিকা বা অনুমতি পরিবর্তন করতে তালিকা থেকে একজন ব্যবহারকারী নির্বাচন করুন।',
      nonDelegableNote: 'অনুমোদন কেন্দ্র এবং ভূমিকা ব্যবস্থাপনা কখনো অন্য কাউকে দেওয়া যাবে না।',
      assistantNote: 'সহকারী ম্যানেজাররা শুধুমাত্র নিচে প্রদত্ত অনুমতিগুলোর মডিউল দেখতে পাবেন।',
    },
    phase1: {
      homeBreadcrumb: 'হোম',
      statusInDevelopment: 'ফেজ ১ · ডেভেলপমেন্ট প্লেসহোল্ডার',
      statusReadOnlyPreview: 'লোকাল স্টেট থেকে কেবল পড়ার প্রিভিউ',
      apiNotConnectedNote: 'ভবিষ্যতের Node.js / Express + SQL ব্যাকএন্ড API এর সাথে এখনো সংযুক্ত নয়।',
      devPlaceholderAuth: 'ডেভেলপমেন্ট প্লেসহোল্ডার ভূমিকা',
      rolePreviewLabel: 'ভূমিকা প্রিভিউ (ডেভ প্লেসহোল্ডার)',
      roleAdmin: 'অ্যাডমিন',
      roleManager: 'ম্যানেজার',
      roleAssistantManager: 'সহকারী ম্যানেজার',
      roleMember: 'সদস্য',
      backToDashboard: 'ড্যাশবোর্ডে ফিরে যান',
      plannedEndpointsHeading: 'পরিকল্পিত ব্যাকএন্ড API এন্ডপয়েন্ট',
      plannedCapabilitiesHeading: 'পরিকল্পিত মডিউল পরিধি',
      mandatoryRulesNote: 'একক মেস নিয়ম, দিনে একবার চালু/বন্ধ মিল, নির্ধারিত দৈনিক মিল রেট এবং ডুপ্লিকেটমুক্ত অ্যাটমিক লেজার কর্তন অনুসরণ করে।',
      tabNotices: 'নোটিশ',
      tabComplaints: 'অভিযোগ',
      noticesComplaintsTitle: 'নোটিশ ও অভিযোগ',
      noticesComplaintsSubtitle: 'এই একক মেসের ঘোষণা ও সদস্যদের মতামত',
      duesTitle: 'বকেয়া ব্যবস্থাপনা',
      duesSubtitle: 'বকেয়া ব্যালেন্স, সময়ভিত্তিক হিসাব এবং তাগিদ প্রক্রিয়া',
      duesDesc: 'স্বয়ংক্রিয় বকেয়া ট্র্যাকিং ও এসএমএস/পুশ পেমেন্ট রিমাইন্ডার পরবর্তী ধাপে PostgreSQL/MySQL লেজার API এর সাথে যুক্ত হবে।',
      duesCaps: [
        'চলমান মিল জমার বাইরে প্রতিটি সদস্যের বকেয়া আলাদাভাবে ট্র্যাক করা',
        'মাসিক ক্লোজিং তারিখের আগে স্বয়ংক্রিয় পেমেন্ট রিমাইন্ডার পাঠানো',
        'স্থায়ী লেজার রেফারেন্সসহ যাচাইকৃত বকেয়া পরিশোধ সংরক্ষণ',
      ],
      budgetTitle: 'মাসিক বাজেট',
      budgetSubtitle: 'খাতভিত্তিক খরচের সীমা ও বাজেট বনাম প্রকৃত খরচ',
      budgetDesc: 'বাজার, চাল ও ফিক্সড ইউটিলিটি খরচের মাসিক বাজেট সীমা পরবর্তী ধাপে সার্ভার-সাইড ডাটাবেসসহ চালু হবে।',
      budgetCaps: [
        'বাজার, চালের মজুত, গ্যাস ও ফিক্সড খরচের মাসিক সীমা নির্ধারণ',
        'প্রকৃত বাজার ও চাল খরচের সাথে বাজেটের পার্থক্য পর্যবেক্ষণ',
        'খরচ সীমা অতিক্রম করলে ম্যানেজারদের সতর্কবার্তা প্রদান',
      ],
      receiptsTitle: 'পেমেন্ট রসিদ',
      receiptsSubtitle: 'সদস্য জমার জন্য স্থায়ী নম্বরযুক্ত রসিদ',
      receiptsDesc: 'বিকাশ, নগদ, ব্যাংক ও নগদ জমার জন্য সার্ভার থেকে তৈরি বাংলা ও ইংরেজি PDF রসিদ পরবর্তী ব্যাকএন্ড ধাপে যুক্ত হবে।',
      receiptsCaps: [
        'প্রতিটি যাচাইকৃত জমার সাথে স্বয়ংক্রিয় ক্রমিক রসিদ নম্বর প্রদান',
        'বাংলা ও ইংরেজি উভয় ভাষায় ডাউনলোডযোগ্য PDF রসিদ তৈরি',
        'অডিটের জন্য স্থায়ী যাচাইকরণ ইতিহাস সংরক্ষণ',
      ],
      notificationsTitle: 'বিজ্ঞপ্তি',
      notificationsSubtitle: 'ইন-অ্যাপ সতর্কবার্তা, মিল সময়সীমা ও ভবিষ্যৎ মোবাইল পুশ',
      notificationsDesc: 'রিয়েল-টাইম বিজ্ঞপ্তি (ওয়েব ও ভবিষ্যৎ Android FCM পুশ) পরবর্তী ব্যাকএন্ড ধাপে যুক্ত হবে। বর্তমান সক্রিয় সতর্কবার্তাগুলো নিচে প্রিভিউ হিসেবে দেখানো হয়েছে।',
      notificationsCaps: [
        'দৈনিক মিল চালু/বন্ধের সময়সীমা শুরু ও শেষ হওয়ার কাউন্টডাউন সতর্কতা',
        'চালের মজুত কম ও বকেয়া ব্যালেন্সের রিমাইন্ডার বিজ্ঞপ্তি',
        'ওয়েব ও ভবিষ্যৎ Android অ্যাপের মধ্যে পঠিত/অপঠিত সিঙ্ক',
      ],
      notificationsLivePreviewTitle: 'বর্তমান সক্রিয় সতর্কবার্তা প্রিভিউ',
      notificationsEmpty: 'এই মুহূর্তে কোনো সক্রিয় সতর্কবার্তা নেই।',
      activityLogTitle: 'কার্যক্রম লগ',
      activityLogSubtitle: 'সদস্য, মিল ও হিসাবের স্থায়ী অডিট ট্রেল',
      activityLogDesc: 'পূর্ণাঙ্গ সার্ভার-সাইড RBAC কার্যক্রম অডিটিং (লগইন, ওভাররাইড, সম্পাদনা, মুছে ফেলা) পরবর্তী ব্যাকএন্ড ধাপে যুক্ত হবে। বর্তমান অ্যাটমিক দৈনিক মিল কর্তন ব্যাচগুলো নিচে দেখানো হয়েছে।',
      activityLogCaps: [
        'প্রতিটি মিল পরিবর্তন, ওভাররাইড, জমা ও সেটিংস আপডেটের কর্তা সংরক্ষণ',
        'ISO টাইমস্ট্যাম্পসহ পূর্বের ও পরের মানের স্থায়ী রেকর্ড',
        'ভূমিকা, সদস্য, তারিখ ও লেজার রেফারেন্স অনুযায়ী অডিট ফিল্টারিং',
      ],
      activityLogAuditPreviewTitle: 'অ্যাটমিক দৈনিক কর্তন ব্যাচসমূহ',
      activityLogEmpty: 'এখনো কোনো কর্তন ব্যাচ রেকর্ড হয়নি।',
      colDate: 'তারিখ',
      colRef: 'রেফারেন্স',
      colAction: 'সারসংক্ষেপ',
      colAmount: 'মোট পরিমাণ',
      colExecutedBy: 'সম্পাদনকারী',
      auditBatchSummary: '{count} জন চালু × {rate}',
      openNotificationsPage: 'সব বিজ্ঞপ্তি দেখুন',
      emptyStateDefault: 'প্রদর্শনের জন্য এখনো কোনো তথ্য নেই।',
      goToRelatedModule: 'সংশ্লিষ্ট মডিউলে যান',
    },
    phase4: {
      common: {
        loading: 'লোড হচ্ছে...',
        retry: 'আবার চেষ্টা করুন',
        close: 'বন্ধ করুন',
        save: 'সংরক্ষণ করুন',
        saving: 'সংরক্ষণ হচ্ছে...',
        cancel: 'বাতিল',
        search: 'অনুসন্ধান',
        filterAll: 'সব',
        month: 'মাস',
        dateFrom: 'শুরুর তারিখ',
        dateTo: 'শেষ তারিখ',
        previous: 'পূর্ববর্তী',
        next: 'পরবর্তী',
        pageOf: 'পৃষ্ঠা {page} / {pages}',
        noData: 'কোনো তথ্য পাওয়া যায়নি।',
        exportCsv: 'CSV ডাউনলোড',
        downloadPdf: 'PDF ডাউনলোড',
        print: 'প্রিন্ট করুন',
        view: 'দেখুন',
        actions: 'কার্যক্রম',
        status: 'অবস্থা',
        notes: 'নোট',
        reference: 'রেফারেন্স',
      },
      notifications: {
        title: 'বিজ্ঞপ্তি কেন্দ্র',
        subtitle: 'মিল, আর্থিক লেনদেন ও সিস্টেমের লাইভ বিজ্ঞপ্তি এখানে সংরক্ষিত থাকে।',
        liveConnected: 'লাইভ আপডেট চালু',
        tabAll: 'সব',
        tabMeal: 'মিল',
        tabFinancial: 'আর্থিক',
        tabSystem: 'সিস্টেম',
        unreadOnly: 'শুধু অপঠিত',
        showArchived: 'আর্কাইভ দেখান',
        markAllRead: 'সব পঠিত করুন',
        markRead: 'পঠিত করুন',
        markUnread: 'অপঠিত করুন',
        archive: 'আর্কাইভ',
        unarchive: 'ফিরিয়ে আনুন',
        remove: 'মুছে ফেলুন',
        openLink: 'খুলুন',
        unreadBadge: '{count}টি অপঠিত',
        empty: 'এই ফিল্টারে কোনো বিজ্ঞপ্তি নেই।',
        preferencesTitle: 'বিজ্ঞপ্তি পছন্দসমূহ',
        preferencesBtn: 'পছন্দসমূহ',
        prefMeal: 'মিল নিশ্চিতকরণ, লক ও ওভাররাইড',
        prefFinancial: 'পেমেন্ট, জমা ও রসিদ',
        prefSystem: 'নোটিশ, অনুমোদন ও অভিযোগ',
        prefReminders: 'বকেয়া ও মিল বন্ধের রিমাইন্ডার',
        prefEmail: 'ইমেইল বিজ্ঞপ্তি (SMTP প্রয়োজন)',
        prefPush: 'ব্রাউজার পুশ / FCM (VAPID/FCM কী প্রয়োজন)',
        prefSms: 'SMS অ্যালার্ট (SMS গেটওয়ে প্রয়োজন)',
        pushNotice: 'অ্যাপের ভেতরের ও লাইভ SSE বিজ্ঞপ্তি এখন সক্রিয়। বাহ্যিক Web Push/FCM, ইমেইল ও SMS পাঠাতে সার্ভারে প্রোভাইডার ক্রেডেনশিয়াল প্রয়োজন।',
        prefsSaved: 'বিজ্ঞপ্তি পছন্দ সংরক্ষিত হয়েছে।',
        allMarkedRead: 'সব বিজ্ঞপ্তি পঠিত হিসেবে চিহ্নিত হয়েছে।',
      },
      due: {
        title: 'বকেয়া ব্যবস্থাপনা',
        subtitle: 'সদস্যভিত্তিক বকেয়া সরাসরি PostgreSQL লেজার থেকে হিসাবকৃত।',
        totalDue: 'মোট বকেয়া',
        totalPaid: 'মোট আদায়',
        partialCount: 'আংশিক পরিশোধিত',
        unpaidCount: 'অপরিশোধিত সদস্য',
        tabMembers: 'সদস্যদের বকেয়া',
        tabHistory: 'পেমেন্ট ইতিহাস',
        searchPlaceholder: 'সদস্য, ফোন বা ইমেইল খুঁজুন...',
        statusPaid: 'পরিশোধিত',
        statusPartial: 'আংশিক পরিশোধিত',
        statusUnpaid: 'অপরিশোধিত',
        sendReminders: 'বকেয়া রিমাইন্ডার পাঠান',
        remindersSent: '{count} জন সদস্যকে বকেয়া রিমাইন্ডার পাঠানো হয়েছে।',
        colMember: 'সদস্য',
        colPrevDue: 'পূর্বের বকেয়া',
        colNewCharges: 'নতুন চার্জ',
        colPayments: 'পেমেন্ট',
        colCurrentDue: 'বর্তমান বকেয়া',
        colLastPayment: 'শেষ পেমেন্ট',
        colStatus: 'অবস্থা',
        recordPayment: 'পেমেন্ট গ্রহণ',
        viewStatement: 'বিবরণী',
        modalTitle: 'বকেয়া পেমেন্ট রেকর্ড করুন',
        fieldAmount: 'পেমেন্টের পরিমাণ (৳)',
        fieldMethod: 'পেমেন্ট মাধ্যম',
        fieldDate: 'পেমেন্টের তারিখ',
        fieldRef: 'রেফারেন্স (ঐচ্ছিক)',
        fieldNotes: 'মন্তব্য',
        submitPayment: 'নিশ্চিত করুন ও রসিদ তৈরি করুন',
        paymentSuccess: 'পেমেন্ট সম্পন্ন হয়েছে। রসিদ {receipt} তৈরি হয়েছে।',
        statementTitle: 'সদস্য বকেয়া বিবরণী',
        ledgerTxTitle: 'লেজার এন্ট্রি',
        receiptsTitle: 'ইস্যুকৃত রসিদ',
        advanceCredit: 'অগ্রিম জমা',
        emptyMembers: 'এই ফিল্টারে কোনো সদস্যের বকেয়া তথ্য নেই।',
        emptyHistory: 'এখনো কোনো নিশ্চিত পেমেন্ট রেকর্ড হয়নি।',
        colReceipt: 'রসিদ',
      },
      activity: {
        title: 'কার্যক্রম লগ',
        subtitle: 'অপরিবর্তনযোগ্য অডিট ট্রেইল, গোপন তথ্য স্বয়ংক্রিয়ভাবে বাদ দেওয়া হয়।',
        immutableBadge: 'অপরিবর্তনযোগ্য · নিরাপদ অডিট',
        searchPlaceholder: 'ব্যবহারকারী, কাজ বা সারসংক্ষেপ খুঁজুন...',
        roleAll: 'সব পদবি',
        moduleAll: 'সব মডিউল',
        colTime: 'সময়',
        colActor: 'ব্যবহারকারী',
        colRole: 'পদবি',
        colModule: 'মডিউল',
        colAction: 'কার্যক্রম',
        colSummary: 'সারসংক্ষেপ',
        colIp: 'IP ঠিকানা',
        detailsTitle: 'অডিট লগের বিস্তারিত',
        previousValue: 'পূর্বের মান',
        newValue: 'নতুন মান',
        empty: 'আপনার ফিল্টারে কোনো কার্যক্রম লগ নেই।',
        scopeGlobal: 'সর্বজনীন অডিট পরিসর',
        scopeManagement: 'ম্যানেজমেন্ট পরিসর',
        scopeSelf: 'শুধু নিজের কার্যক্রম',
        redactedNote: 'পাসওয়ার্ড, টোকেন ও হ্যাশ সংরক্ষণের আগে স্থায়ীভাবে মুছে ফেলা হয়।',
      },
      budget: {
        title: 'মাসিক বাজেট',
        subtitle: 'অনুমোদিত বাজার ও চালের খরচের বিপরীতে ক্যাটাগরিভিত্তিক বাজেট।',
        createBudget: 'বাজেট তৈরি করুন',
        editBudget: 'বাজেট সম্পাদনা',
        totalBudget: 'মোট নির্ধারিত বাজেট',
        actualExpenses: 'প্রকৃত খরচ',
        remainingBudget: 'অবশিষ্ট বাজেট',
        usagePercent: 'বাজেট ব্যবহার',
        mealRefTitle: 'দৈনিক মিল কর্তন (তথ্যমূলক রেফারেন্স)',
        mealRefHint: 'বাজার ও চালের প্রকৃত খরচ থেকে আলাদা দেখানো হয় যাতে মিলের খরচ দুইবার গণনা না হয়।',
        chartTitle: 'ক্যাটাগরি অনুযায়ী বাজেট বনাম খরচ',
        chartAllocated: 'বরাদ্দকৃত',
        chartActual: 'প্রকৃত খরচ',
        chartPrevMonth: 'গত মাস',
        compareTitle: 'গত মাসের তুলনা',
        alertOk: 'স্বাভাবিক',
        alertWarning: 'সতর্কতা (৮০%+)',
        alertOverspent: 'অতিরিক্ত খরচ (১০০%+)',
        catBazar: 'বাজার',
        catRice: 'চাল',
        catOther: 'অন্যান্য খরচ',
        catMaintenance: 'রক্ষণাবেক্ষণ',
        catEmergency: 'জরুরি খরচ',
        prevMonthLabel: 'গত মাস',
        modalTitleCreate: 'নতুন মাসিক বাজেট তৈরি করুন',
        modalTitleEdit: 'মাসিক বাজেট সম্পাদনা করুন',
        fieldMonth: 'বাজেটের মাস (YYYY-MM)',
        fieldExpectedIncome: 'প্রত্যাশিত আয় (৳)',
        fieldExpectedExpenses: 'প্রত্যাশিত খরচ (৳)',
        fieldNotes: 'বাজেট নোট',
        categoriesHeading: 'ক্যাটাগরি বরাদ্দ (৳)',
        saveSuccess: 'মাসিক বাজেট সংরক্ষিত হয়েছে।',
        empty: 'এখনো কোনো মাসিক বাজেট তৈরি হয়নি।',
        noBudgetForMonth: 'খরচের সীমা ট্র্যাক করতে এই মাসের বাজেট তৈরি করুন।',
        remainingLabel: 'অবশিষ্ট',
      },
      receipts: {
        title: 'পেমেন্ট রসিদ',
        subtitle: 'অনন্য সিরিয়াল রসিদ, যাচাইকরণ, প্রিন্ট ভিউ এবং PDF ডাউনলোড।',
        searchPlaceholder: 'রসিদ নম্বর, সদস্য বা রেফারেন্স খুঁজুন...',
        verifyTitle: 'রসিদ নম্বর যাচাই করুন',
        verifyPlaceholder: 'যেমন: MM-202612-00001',
        verifyBtn: 'যাচাই করুন',
        verifyValid: 'রসিদটি PostgreSQL ডেটাবেসে যাচাইকৃত ও বৈধ।',
        verifyInvalid: 'এই নম্বরে কোনো নিশ্চিত রসিদ পাওয়া যায়নি।',
        colReceiptNo: 'রসিদ নং',
        colMember: 'সদস্য',
        colDate: 'তারিখ',
        colMethod: 'মাধ্যম',
        colAmount: 'পরিমাণ',
        colStatus: 'অবস্থা',
        confirmed: 'নিশ্চিত',
        previewTitle: 'পেমেন্ট রসিদ প্রিভিউ',
        receivedFrom: 'প্রদানকারী',
        receivedBy: 'গ্রহণকারী',
        paymentMethod: 'পেমেন্ট মাধ্যম',
        previousDue: 'পূর্বের ব্যালেন্স / বকেয়া',
        remainingDue: 'অবশিষ্ট ব্যালেন্স / বকেয়া',
        txReference: 'লেনদেন রেফারেন্স',
        pdfNote: 'সার্ভার থেকে তৈরি PDF ASCII-নিরাপদ BDT ফরম্যাটে থাকে; সম্পূর্ণ বাংলা প্রিন্টের জন্য প্রিন্ট বাটন ব্যবহার করুন।',
        empty: 'এখনো কোনো পেমেন্ট রসিদ তৈরি হয়নি।',
        authorizedSignature: 'অনুমোদিত স্বাক্ষর',
        officialReceipt: 'অফিসিয়াল পেমেন্ট রসিদ',
        verifiedBadge: 'যাচাইকৃত',
      },
    },
  },
};

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

export function toBanglaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatDigits(value: string | number, lang: Language): string {
  return lang === 'bn' ? toBanglaDigits(value) : String(value);
}

export function formatMessage(
  template: string,
  vars: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match,
  );
}

export function formatBDTLocale(
  amount: number,
  lang: Language = 'en',
  showSign = false,
): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const rounded = Math.round(safe);
  const abs = Math.abs(rounded);
  const formattedEn = new Intl.NumberFormat('en-IN').format(abs);
  const formatted = lang === 'bn' ? toBanglaDigits(formattedEn) : formattedEn;
  if (rounded < 0) return `-৳${formatted}`;
  if (showSign && rounded > 0) return `+৳${formatted}`;
  return `৳${formatted}`;
}

export function formatTime12hLocale(hhmm: string, lang: Language = 'en'): string {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return hhmm;
  const h24 = Number(match[1]);
  const m = Number(match[2]);
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const mm = String(m).padStart(2, '0');
  if (lang === 'bn') {
    const period =
      h24 < 6
        ? 'ভোর'
        : h24 < 12
          ? 'সকাল'
          : h24 < 15
            ? 'দুপুর'
            : h24 < 18
              ? 'বিকাল'
              : h24 < 20
                ? 'সন্ধ্যা'
                : 'রাত';
    return `${period} ${toBanglaDigits(h12)}:${toBanglaDigits(mm)}`;
  }
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  return `${h12}:${mm} ${suffix}`;
}

const BN_SHORT_MONTHS = [
  'জানু',
  'ফেব্রু',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টে',
  'অক্টো',
  'নভে',
  'ডিসে',
] as const;

const BN_FULL_MONTHS: Record<string, string> = {
  january: 'জানুয়ারি',
  february: 'ফেব্রুয়ারি',
  march: 'মার্চ',
  april: 'এপ্রিল',
  may: 'মে',
  june: 'জুন',
  july: 'জুলাই',
  august: 'আগস্ট',
  september: 'সেপ্টেম্বর',
  october: 'অক্টোবর',
  november: 'নভেম্বর',
  december: 'ডিসেম্বর',
  jan: 'জানু',
  feb: 'ফেব্রু',
  mar: 'মার্চ',
  apr: 'এপ্রিল',
  jun: 'জুন',
  jul: 'জুলাই',
  aug: 'আগস্ট',
  sep: 'সেপ্টে',
  sept: 'সেপ্টে',
  oct: 'অক্টো',
  nov: 'নভে',
  dec: 'ডিসে',
};

export function formatMonthLabelLocale(monthLabel: string, lang: Language = 'en'): string {
  if (lang !== 'bn') return monthLabel;
  const localized = monthLabel.replace(/\b([A-Za-z]+)\b/g, (word) => {
    return BN_FULL_MONTHS[word.toLowerCase()] ?? word;
  });
  return toBanglaDigits(localized);
}

export function formatChartDateLabel(dateStr: string, lang: Language = 'en'): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return formatDigits(dateStr, lang);
  if (lang === 'bn') {
    const day = toBanglaDigits(String(parsed.getDate()).padStart(2, '0'));
    const month = BN_SHORT_MONTHS[parsed.getMonth()] ?? '';
    return `${day} ${month}`;
  }
  return parsed.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

export function translateRole(role: MemberRole, lang: Language): string {
  return TRANSLATIONS[lang].roles[role] ?? role;
}

export function translateMemberStatus(status: MemberStatus, lang: Language): string {
  return TRANSLATIONS[lang].memberStatuses[status] ?? status;
}

export function translateBazarCategory(cat: BazarCategory, lang: Language): string {
  return TRANSLATIONS[lang].bazarCategories[cat] ?? cat;
}

export function translatePaidFrom(source: 'Mess Fund' | 'Personal', lang: Language): string {
  return TRANSLATIONS[lang].paidFrom[source] ?? source;
}

export function translatePaymentMethod(
  method: DepositEntry['method'],
  lang: Language,
): string {
  return TRANSLATIONS[lang].paymentMethods[method] ?? method;
}

export function translateNoticePriority(prio: NoticePriority, lang: Language): string {
  return TRANSLATIONS[lang].noticePriorities[prio] ?? prio;
}

export function translateComplaintCategory(
  cat: ComplaintCategory,
  lang: Language,
): string {
  return TRANSLATIONS[lang].complaintCategories[cat] ?? cat;
}

export function translateComplaintStatus(status: ComplaintStatus, lang: Language): string {
  return TRANSLATIONS[lang].complaintStatuses[status] ?? status;
}
