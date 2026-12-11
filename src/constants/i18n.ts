import type { AppLocale } from "@/types";

export interface TranslationDictionary {
  common: {
    loading: string;
    retry: string;
    save: string;
    saving: string;
    cancel: string;
    delete: string;
    confirmDeleteTitle: string;
    confirmDeleteDesc: string;
    edit: string;
    add: string;
    view: string;
    searchPlaceholder: string;
    noData: string;
    errorOccurred: string;
    savedSuccess: string;
    deletedSuccess: string;
    back: string;
    actions: string;
    refresh: string;
    exportExcel: string;
    status: string;
    active: string;
    inactive: string;
    close: string;
    total: string;
    pageOf: string;
    previous: string;
    next: string;
    language: string;
    arabic: string;
    english: string;
    yes: string;
    no: string;
    name: string;
    email: string;
    mobile: string;
    date: string;
    image: string;
    link: string;
    openLink: string;
    viewImage: string;
    restore: string;
    read: string;
    markAsRead: string;
    copyEmail: string;
    copyEmailAndPass: string;
    copyFailed: string;
    copiedEmail: string;
    copiedCredentials: string;
    emailPrefix: string;
    passwordPrefix: string;
    locationRecord: string;
    attendanceDetails: string;
    deleteSelected: string;
    noCoordinates: string;
    mapLink: string;
    mapPoints: string;
    routerIp: string;
  };
  auth: {
    welcomeTitle: string;
    welcomeSubtitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    confirmPasswordLabel: string;
    nameLabel: string;
    mobileLabel: string;
    rememberMe: string;
    loginButton: string;
    loggingIn: string;
    logoutButton: string;
    backToHome: string;
    forgotPassword: string;
    registerLink: string;
    loginLink: string;
    registerTitle: string;
    registerSubtitle: string;
    registerButton: string;
    forgotTitle: string;
    forgotSubtitle: string;
    sendResetButton: string;
    unauthorizedTitle: string;
    unauthorizedDesc: string;
    backToDashboard: string;
    invalidCredentials: string;
    networkError: string;
    sessionExpired: string;
  };
  dashboard: {
    title: string;
    sidebarSearch: string;
    globalSearchPlaceholder: string;
    profileAndTheme: string;
    themeCustomizer: string;
    appearance: string;
    lightMode: string;
    darkMode: string;
    primaryColor: string;
    fontSize: string;
    fontSmall: string;
    fontMedium: string;
    fontLarge: string;
    directionLabel: string;
    overview: string;
    totalEvents: string;
    activeEvents: string;
    privateInvitations: string;
    totalUsers: string;
    quickActions: string;
    recentEvents: string;
    noEventsFound: string;
    activitySummary: string;
  };
  nav: {
    overview: string;
    managers: string;
    users: string;
    packages: string;
    pricing: string;
    reservations: string;
    allEvents: string;
    kuwaitEvents: string;
    saudiEvents: string;
    privateInvitations: string;
    assistants: string;
    attendance: string;
    attendanceData: string;
    employeeAttendance: string;
    countries: string;
    currencies: string;
    phoneSettings: string;
    paymentMethods: string;
    negotiations: string;
    negotiationHistory: string;
    appDesigns: string;
    webDesigns: string;
    mobileCodes: string;
    appUses: string;
    subscribers: string;
    messages: string;
    settings: string;
    money: string;
  };
  events: {
    upcoming: string;
    current: string;
    expired: string;
    deleted: string;
    addEvent: string;
    editEvent: string;
    eventDetails: string;
    qrPlacementTool: string;
    pdfBottomTool: string;
    guestsList: string;
    visitors: string;
    sendInvitations: string;
    reports: string;
    scanner: string;
    memories: string;
    location: string;
    chats: string;
    whatsapp: string;
    enterEvent: string;
    packageInfo: string;
  };
  managers: {
    title: string;
    addManager: string;
    editManager: string;
    colName: string;
    colEmail: string;
    colMobile: string;
    colRole: string;
    colPassword: string;
  };
  assistants: {
    title: string;
    addAssistant: string;
    editAssistant: string;
    colName: string;
    colEmail: string;
    colMobile: string;
    colRole: string;
    roleEventEmployee: string;
    roleCompanyEmployee: string;
    copyLogin: string;
    viewLocations: string;
    viewAttendance: string;
    copySuccessEmail: string;
    copySuccessBoth: string;
    copyFail: string;
    loginDataTitle: string;
    emailField: string;
    passwordField: string;
    noLoginData: string;
  };
  users: {
    title: string;
    addUser: string;
    colName: string;
    colMobile: string;
    colPackage: string;
    colBalance: string;
    colCreatedAt: string;
    colNone: string;
    viewSubscriptions: string;
    viewPassword: string;
    loginDataTitle: string;
    noLoginData: string;
  };
  attendance: {
    title: string;
    colEmployeeName: string;
    colDate: string;
    colCheckIn: string;
    colCheckOut: string;
    colStatus: string;
    noRecords: string;
    attendanceLog: string;
    noEmployeeId: string;
    addAttendance: string;
    editAttendance: string;
  };
  attendanceEmployee: {
    title: string;
    capturePhoto: string;
    recapturePhoto: string;
    openCamera: string;
    setGps: string;
    checkIn: string;
    checkOut: string;
    selectShiftForCheckout: string;
    locationSet: string;
    cameraError: string;
    gpsUnsupported: string;
    gpsError: string;
  };
  attendanceData: {
    title: string;
    addData: string;
    editData: string;
    colIp: string;
    colMapPoints: string;
    colDate: string;
    coordinatesTitle: string;
    confirmBulkDelete: string;
    viewCount: string;
  };
  countries: {
    title: string;
    addCountry: string;
    editCountry: string;
    colName: string;
    colStatus: string;
  };
  currencies: {
    title: string;
    addCurrency: string;
    editCurrency: string;
    colNameAr: string;
    colNameEn: string;
    colCode: string;
  };
  mobileCodes: {
    title: string;
    addCode: string;
    editCode: string;
    colCode: string;
    colCountryShort: string;
    colCountryAr: string;
    colCountryEn: string;
  };
  designs: {
    appTitle: string;
    webTitle: string;
    addDesign: string;
    editDesign: string;
    colDesign: string;
    colNameAr: string;
    colNameEn: string;
  };
  packages: {
    title: string;
    addPackage: string;
    editPackage: string;
  };
  pricing: {
    title: string;
    addPlan: string;
    editPlan: string;
  };
  reservations: {
    title: string;
    addReservation: string;
    editReservation: string;
    confirmPaymentMsg: string;
    confirmSendTitle: string;
    confirmPaymentTitle: string;
    colMobile: string;
    colMessage: string;
    sendConfirmModal: string;
    sendConfirmData: string;
  };
  negotiations: {
    title: string;
    historyTitle: string;
    statusApprove: string;
    statusReject: string;
    statusInProgress: string;
    detailsTitle: string;
    acceptTitle: string;
    subscriptionType: string;
    startDate: string;
    durationType: string;
    duration: string;
    gender: string;
    isPaid: string;
    paymentType: string;
    usersCount: string;
    total: string;
    currency: string;
    offer: string;
    paymentMethod: string;
    paymentDescription: string;
    typeOffer: string;
    typeFixed: string;
    durationDay: string;
    durationMonth: string;
    durationYear: string;
    genderMale: string;
    genderFemale: string;
    paid: string;
    notPaid: string;
    cash: string;
    knet: string;
    link: string;
    phone: string;
    colName: string;
    colMobile: string;
    colPackage: string;
    colPrice: string;
    colStatus: string;
    colDetailsActions: string;
    deletedSuccess: string;
    statusUpdated: string;
    featureSendInvite: string;
    featureConfirmAttendance: string;
    historyColName: string;
    historyColMobile: string;
    historyColPackage: string;
    historyColPrice: string;
  };
  paymentMethod: {
    title: string;
    addPayment: string;
    tabPending: string;
    tabHistory: string;
    colClient: string;
    colMobile: string;
    colPackage: string;
    colAmount: string;
    colReceipt: string;
    colStatus: string;
    viewReceipt: string;
    acceptPayment: string;
    rejectPayment: string;
    acceptedSuccess: string;
    rejectedSuccess: string;
    receiptTitle: string;
    detailName: string;
    detailMobile: string;
    detailPackage: string;
    detailAmount: string;
    detailStatus: string;
  };
  messages: {
    title: string;
    colName: string;
    colMobile: string;
    colEmail: string;
    colMessage: string;
    markRead: string;
    isRead: string;
    detailName: string;
    detailMobile: string;
    detailEmail: string;
    detailMessage: string;
    markedRead: string;
  };
  phoneSettings: {
    title: string;
    addSetting: string;
    editSetting: string;
    colCountry: string;
    colPhone: string;
    colSenderId: string;
    colPhoneNumberId: string;
  };
  subscribers: {
    title: string;
    colEmail: string;
    colDate: string;
    markedRead: string;
    isRead: string;
    markRead: string;
  };
  uses: {
    title: string;
    addUse: string;
    editUse: string;
    colDescAr: string;
    colDescEn: string;
    colLink: string;
    openLink: string;
  };
  settings: {
    title: string;
    saveSettings: string;
    savedSuccess: string;
    loadingSettings: string;
    siteNameAr: string;
    siteNameEn: string;
    officialEmail: string;
    officialMobile: string;
    whatsapp: string;
    facebook: string;
    instagram: string;
    twitter: string;
    linkedin: string;
    youtube: string;
    descriptionAr: string;
    descriptionEn: string;
    keywordsAr: string;
    keywordsEn: string;
    logo: string;
    changeLogo: string;
    socialLinks: string;
    whatsappKuwait: string;
    whatsappSaudi: string;
    senderId: string;
    phoneNumberId: string;
    accessToken: string;
  };
  profile: {
    arabicRtl: string;
    englishLtr: string;
    defaultUser: string;
    defaultRole: string;
  };
  privateInvitations: {
    title: string;
    addInvitation: string;
    tabCurrent: string;
    tabDeleted: string;
    colTitle: string;
    colDate: string;
    colLocation: string;
    colClient: string;
    colAvailable: string;
    colImage: string;
    viewImage: string;
    imagePreviewTitle: string;
    restoreSuccess: string;
    restore: string;
    confirmBulkDelete: string;
  };
  money: {
    title: string;
    addMoney: string;
    editMoney: string;
  };
}

export const TRANSLATIONS: Record<AppLocale, TranslationDictionary> = {
  ar: {
    common: {
      loading: "جاري التحميل...",
      retry: "إعادة المحاولة",
      save: "حفظ",
      saving: "جاري الحفظ...",
      cancel: "إلغاء",
      delete: "حذف",
      confirmDeleteTitle: "تأكيد الحذف",
      confirmDeleteDesc: "هل أنت متأكد من رغبتك في حذف هذا العنصر؟ لا يمكن التراجع عن هذا الإجراء.",
      edit: "تعديل",
      add: "إضافة جديد",
      view: "عرض",
      searchPlaceholder: "ابحث هنا...",
      noData: "لا توجد بيانات متاحة حالياً",
      errorOccurred: "حدث خطأ غير متوقع، يرجى المحاولة مرة أخرى.",
      savedSuccess: "تم الحفظ بنجاح",
      deletedSuccess: "تم الحذف بنجاح",
      back: "رجوع",
      actions: "الإجراءات",
      refresh: "تحديث",
      exportExcel: "تصدير Excel",
      status: "الحالة",
      active: "نشط",
      inactive: "غير نشط",
      close: "إغلاق",
      total: "الإجمالي",
      pageOf: "صفحة",
      previous: "السابق",
      next: "التالي",
      language: "اللغة",
      arabic: "العربية",
      english: "English",
      yes: "نعم",
      no: "لا",
      name: "الاسم",
      email: "البريد الإلكتروني",
      mobile: "الجوال",
      date: "التاريخ",
      image: "الصورة",
      link: "الرابط",
      openLink: "فتح الرابط",
      viewImage: "عرض الصورة",
      restore: "استرجاع",
      read: "مقروء",
      markAsRead: "تحديد كمقروء",
      copyEmail: "تم نسخ البريد الإلكتروني",
      copyEmailAndPass: "تم نسخ البريد وكلمة المرور بنجاح",
      copyFailed: "فشل نسخ البيانات",
      copiedEmail: "تم نسخ البريد الإلكتروني",
      copiedCredentials: "تم نسخ بيانات الدخول",
      emailPrefix: "البريد",
      passwordPrefix: "كلمة المرور",
      locationRecord: "سجل المواقع",
      attendanceDetails: "تفاصيل الحضور والراتب",
      deleteSelected: "هل تريد حذف {count} سجلات محددة؟",
      noCoordinates: "لا توجد إحداثيات",
      mapLink: "خريطة",
      mapPoints: "نقاط الخريطة",
      routerIp: "Router IP",
    },
    auth: {
      welcomeTitle: "مرحباً بك في لوحة التحكم",
      welcomeSubtitle: "سجّل الدخول لإدارة الدعوات والمناسبات الخاصة بك",
      emailLabel: "البريد الإلكتروني",
      emailPlaceholder: "example@mazoom.online",
      passwordLabel: "كلمة المرور",
      confirmPasswordLabel: "تأكيد كلمة المرور",
      nameLabel: "الاسم الكامل",
      mobileLabel: "رقم الجوال",
      rememberMe: "تذكرني",
      loginButton: "تسجيل الدخول",
      loggingIn: "جاري تسجيل الدخول...",
      logoutButton: "تسجيل الخروج",
      backToHome: "العودة للرئيسية",
      forgotPassword: "نسيت كلمة المرور؟",
      registerLink: "إنشاء حساب جديد",
      loginLink: "العودة لتسجيل الدخول",
      registerTitle: "إنشاء حساب جديد",
      registerSubtitle: "أنشئ حسابك للبدء في إدارة الدعوات الإلكترونية",
      registerButton: "إنشاء الحساب",
      forgotTitle: "استعادة كلمة المرور",
      forgotSubtitle: "أدخل بريدك الإلكتروني وسنرسل لك تعليمات الاستعادة",
      sendResetButton: "إرسال رابط الاستعادة",
      unauthorizedTitle: "غير مصرح بالوصول",
      unauthorizedDesc: "ليس لديك الصلاحية اللازمة لعرض هذه الصفحة.",
      backToDashboard: "العودة للوحة التحكم",
      invalidCredentials: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
      networkError: "تعذر الاتصال بالخادم، يرجى التحقق من الإنترنت",
      sessionExpired: "انتهت جلستك، يرجى تسجيل الدخول مرة أخرى",
    },
    dashboard: {
      title: "لوحة تحكم معزوم",
      sidebarSearch: "بحث في القائمة...",
      globalSearchPlaceholder: "ابحث عن صفحة أو قسم (Ctrl + K)",
      profileAndTheme: "الملف الشخصي والمظهر",
      themeCustomizer: "تخصيص المظهر",
      appearance: "وضع العرض",
      lightMode: "فاتح",
      darkMode: "داكن",
      primaryColor: "اللون الأساسي",
      fontSize: "حجم الخط",
      fontSmall: "صغير",
      fontMedium: "متوسط",
      fontLarge: "كبير",
      directionLabel: "اللغة والاتجاه",
      overview: "نظرة عامة",
      totalEvents: "إجمالي المناسبات",
      activeEvents: "المناسبات الحالية",
      privateInvitations: "الدعوات الخاصة",
      totalUsers: "إجمالي العملاء",
      quickActions: "اختصارات سريعة",
      recentEvents: "أحدث المناسبات",
      noEventsFound: "لا توجد مناسبات حالياً",
      activitySummary: "ملخص النشاط العام",
    },
    nav: {
      overview: "لوحة الإحصائيات",
      managers: "المديرين",
      users: "العملاء",
      packages: "الباقات",
      pricing: "خطط الأسعار",
      reservations: "الحجوزات",
      allEvents: "جميع المناسبات",
      kuwaitEvents: "مناسبات الكويت",
      saudiEvents: "مناسبات السعودية",
      privateInvitations: "الدعوات الخاصة",
      assistants: "المساعدين والموظفين",
      attendance: "جداول الحضور",
      attendanceData: "سجلات الحضور",
      employeeAttendance: "تسجيل حضوري",
      countries: "الدول",
      currencies: "العملات",
      phoneSettings: "إعدادات الهواتف",
      paymentMethods: "طرق الدفع",
      negotiations: "المفاوضات",
      negotiationHistory: "سجل المفاوضات",
      appDesigns: "تصاميم التطبيق",
      webDesigns: "تصاميم الويب",
      mobileCodes: "أكواد الجوال",
      appUses: "طريقة الاستخدام",
      subscribers: "المشتركين",
      messages: "رسائل التواصل",
      settings: "إعدادات النظام",
      money: "المالية والحسابات",
    },
    events: {
      upcoming: "القادمة",
      current: "الحالية",
      expired: "المنتهية",
      deleted: "المحذوفة",
      addEvent: "إضافة مناسبة",
      editEvent: "تعديل المناسبة",
      eventDetails: "تفاصيل المناسبة",
      qrPlacementTool: "أداة تحديد موقع QR",
      pdfBottomTool: "أداة تحديد هامش PDF",
      guestsList: "قائمة المدعوين",
      visitors: "الزوار",
      sendInvitations: "إرسال الدعوات",
      reports: "التقارير",
      scanner: "ماسح QR",
      memories: "الذكريات",
      location: "الموقع",
      chats: "المحادثات",
      whatsapp: "واتساب",
      enterEvent: "دخول الحفل",
      packageInfo: "الباقة",
    },
    managers: {
      title: "المديرين",
      addManager: "إضافة مدير",
      editManager: "تعديل المدير",
      colName: "الاسم",
      colEmail: "البريد الإلكتروني",
      colMobile: "الجوال",
      colRole: "الدور",
      colPassword: "كلمة المرور",
    },
    assistants: {
      title: "المساعدين والموظفين",
      addAssistant: "إضافة موظف",
      editAssistant: "تعديل الموظف",
      colName: "الاسم",
      colEmail: "البريد الإلكتروني",
      colMobile: "الجوال",
      colRole: "الدور",
      roleEventEmployee: "موظف دخول المناسبة",
      roleCompanyEmployee: "موظف الشركة",
      copyLogin: "نسخ بيانات الدخول",
      viewLocations: "سجل المواقع",
      viewAttendance: "تفاصيل الحضور والراتب",
      copySuccessEmail: "تم نسخ البريد الإلكتروني",
      copySuccessBoth: "تم نسخ البريد وكلمة المرور بنجاح",
      copyFail: "فشل نسخ البيانات",
      loginDataTitle: "بيانات دخول المساعد",
      emailField: "البريد",
      passwordField: "كلمة المرور",
      noLoginData: "لم يتم العثور على بيانات الدخول",
    },
    users: {
      title: "العملاء",
      addUser: "إضافة عميل",
      colName: "الاسم",
      colMobile: "رقم الجوال",
      colPackage: "الباقة",
      colBalance: "الرصيد",
      colCreatedAt: "تاريخ الإنشاء",
      colNone: "لا يوجد",
      viewSubscriptions: "اشتراكات العميل",
      viewPassword: "عرض كلمة المرور",
      loginDataTitle: "بيانات دخول المستخدم",
      noLoginData: "لم يتم العثور على بيانات الدخول",
    },
    attendance: {
      title: "جداول الحضور",
      colEmployeeName: "اسم الموظف",
      colDate: "التاريخ",
      colCheckIn: "الحضور",
      colCheckOut: "الانصراف",
      colStatus: "الحالة",
      noRecords: "لا توجد سجلات حضور مسجلة",
      attendanceLog: "سجل حضور الموظف",
      noEmployeeId: "معرف الموظف غير متوفر",
      addAttendance: "إضافة جدول",
      editAttendance: "تعديل الجدول",
    },
    attendanceEmployee: {
      title: "تسجيل الحضور والانصراف (كاميرا + GPS)",
      capturePhoto: "التقاط الصورة",
      recapturePhoto: "إعادة التقاط الصورة",
      openCamera: "فتح الكاميرا",
      setGps: "تحديد الموقع الجغرافي (GPS)",
      checkIn: "تسجيل حضور",
      checkOut: "تسجيل انصراف",
      selectShiftForCheckout: "سجل الحضور (للانصراف)",
      locationSet: "تم التحديد",
      cameraError: "تعذر فتح الكاميرا، يرجى التحقق من الأذونات",
      gpsUnsupported: "المتصفح لا يدعم تحديد الموقع",
      gpsError: "فشل تحديد الموقع الجغرافي",
    },
    attendanceData: {
      title: "بيانات ومناطق الحضور",
      addData: "إضافة بيانات حضور",
      editData: "تعديل بيانات الحضور",
      colIp: "Router IP",
      colMapPoints: "نقاط الخريطة",
      colDate: "التاريخ",
      coordinatesTitle: "إحداثيات نقاط الحضور",
      confirmBulkDelete: "هل تريد حذف {count} سجلات محددة؟",
      viewCount: "عرض ({count})",
    },
    countries: {
      title: "الدول",
      addCountry: "إضافة دولة",
      editCountry: "تعديل الدولة",
      colName: "اسم الدولة",
      colStatus: "الحالة",
    },
    currencies: {
      title: "العملات",
      addCurrency: "إضافة عملة",
      editCurrency: "تعديل العملة",
      colNameAr: "الاسم (عربي)",
      colNameEn: "الاسم (إنجليزي)",
      colCode: "الكود",
    },
    mobileCodes: {
      title: "أكواد الجوال",
      addCode: "إضافة كود",
      editCode: "تعديل الكود",
      colCode: "الكود",
      colCountryShort: "اختصار الدولة",
      colCountryAr: "الدولة (عربي)",
      colCountryEn: "الدولة (إنجليزي)",
    },
    designs: {
      appTitle: "تصاميم التطبيق",
      webTitle: "تصاميم الويب",
      addDesign: "إضافة تصميم",
      editDesign: "تعديل التصميم",
      colDesign: "التصميم",
      colNameAr: "الاسم (عربي)",
      colNameEn: "الاسم (إنجليزي)",
    },
    packages: {
      title: "الباقات",
      addPackage: "إضافة باقة",
      editPackage: "تعديل الباقة",
    },
    pricing: {
      title: "خطط الأسعار",
      addPlan: "إضافة خطة",
      editPlan: "تعديل الخطة",
    },
    reservations: {
      title: "الحجوزات",
      addReservation: "إضافة حجز",
      editReservation: "تعديل الحجز",
      confirmPaymentMsg: "تم دفع الحجز بنجاح",
      confirmSendTitle: "إرسال رسالة تأكيد الدفع",
      confirmPaymentTitle: "تأكيد إرسال بيانات الحجز",
      colMobile: "رقم الجوال",
      colMessage: "نص الرسالة",
      sendConfirmModal: "إرسال رسالة تأكيد الدفع",
      sendConfirmData: "تأكيد إرسال بيانات الحجز",
    },
    negotiations: {
      title: "المفاوضات",
      historyTitle: "سجل المفاوضات",
      statusApprove: "مقبول",
      statusReject: "مرفوض",
      statusInProgress: "قيد المتابعة",
      detailsTitle: "تفاصيل المفاوضة",
      acceptTitle: "استكمال بيانات القبول والاشتراك",
      subscriptionType: "نوع الاشتراك",
      startDate: "تاريخ بدء الاشتراك",
      durationType: "نوع المدة",
      duration: "المدة",
      gender: "جنس الموظف",
      isPaid: "حالة الدفع",
      paymentType: "طريقة الدفع",
      usersCount: "عدد المستخدمين",
      total: "الإجمالي",
      currency: "العملة",
      offer: "العرض",
      paymentMethod: "وسيلة الدفع",
      paymentDescription: "وصف الدفع",
      typeOffer: "عرض",
      typeFixed: "سعر ثابت",
      durationDay: "يوم",
      durationMonth: "شهر",
      durationYear: "سنة",
      genderMale: "رجال",
      genderFemale: "نساء",
      paid: "مدفوع",
      notPaid: "غير مدفوع",
      cash: "كاش",
      knet: "كي نت",
      link: "لينك",
      phone: "هاتف",
      colName: "الاسم",
      colMobile: "الموبايل",
      colPackage: "الباقة",
      colPrice: "السعر",
      colStatus: "الحالة",
      colDetailsActions: "التفاصيل والإجراءات",
      deletedSuccess: "تم حذف المفاوضة بنجاح",
      statusUpdated: "تم تحديث حالة المفاوضة بنجاح",
      featureSendInvite: "إرسال دعوة",
      featureConfirmAttendance: "تأكيد حضور",
      historyColName: "الاسم",
      historyColMobile: "الجوال",
      historyColPackage: "الباقة",
      historyColPrice: "السعر",
    },
    paymentMethod: {
      title: "المدفوعات وطلبات الدفع",
      addPayment: "إضافة وسيلة دفع",
      tabPending: "المدفوعات المعلقة",
      tabHistory: "سجل المدفوعات",
      colClient: "العميل",
      colMobile: "الجوال",
      colPackage: "الباقة",
      colAmount: "المبلغ",
      colReceipt: "الإيصال",
      colStatus: "الحالة",
      viewReceipt: "عرض الإيصال",
      acceptPayment: "قبول الدفع",
      rejectPayment: "رفض الدفع",
      acceptedSuccess: "تم قبول الدفع بنجاح",
      rejectedSuccess: "تم رفض الدفع",
      receiptTitle: "صورة إيصال الدفع",
      detailName: "الاسم",
      detailMobile: "الجوال",
      detailPackage: "الباقة",
      detailAmount: "المبلغ",
      detailStatus: "الحالة",
    },
    messages: {
      title: "رسائل التواصل",
      colName: "الاسم",
      colMobile: "الجوال",
      colEmail: "البريد الإلكتروني",
      colMessage: "الرسالة",
      markRead: "تحديد كمقروء",
      isRead: "مقروء",
      detailName: "الاسم",
      detailMobile: "الجوال",
      detailEmail: "البريد الإلكتروني",
      detailMessage: "نص الرسالة",
      markedRead: "تم التحديد كمقروء",
    },
    phoneSettings: {
      title: "إعدادات الهواتف",
      addSetting: "إضافة إعداد",
      editSetting: "تعديل الإعداد",
      colCountry: "الدولة",
      colPhone: "رقم الهاتف",
      colSenderId: "Sender ID",
      colPhoneNumberId: "Phone Number ID",
    },
    subscribers: {
      title: "المشتركين في النشرة البريدية",
      colEmail: "البريد الإلكتروني",
      colDate: "تاريخ الاشتراك",
      markedRead: "تم التحديد كمقروء",
      isRead: "مقروء",
      markRead: "تحديد كمقروء",
    },
    uses: {
      title: "طريقة الاستخدام",
      addUse: "إضافة طريقة",
      editUse: "تعديل الطريقة",
      colDescAr: "الوصف (عربي)",
      colDescEn: "الوصف (إنجليزي)",
      colLink: "الرابط",
      openLink: "فتح الرابط",
    },
    settings: {
      title: "إعدادات النظام وربط واتساب",
      saveSettings: "حفظ الإعدادات",
      savedSuccess: "تم تحديث إعدادات النظام بنجاح",
      loadingSettings: "جاري تحميل الإعدادات...",
      siteNameAr: "اسم الموقع (عربي)",
      siteNameEn: "اسم الموقع (إنجليزي)",
      officialEmail: "البريد الإلكتروني الرسمي",
      officialMobile: "رقم الجوال الرسمي",
      whatsapp: "رقم واتساب",
      facebook: "رابط فيسبوك",
      instagram: "رابط إنستجرام",
      twitter: "رابط تويتر",
      linkedin: "رابط لينكد إن",
      youtube: "رابط يوتيوب",
      descriptionAr: "وصف الموقع (عربي)",
      descriptionEn: "وصف الموقع (إنجليزي)",
      keywordsAr: "كلمات مفتاحية (عربي)",
      keywordsEn: "كلمات مفتاحية (إنجليزي)",
      logo: "شعار الموقع (Logo)",
      changeLogo: "تغيير الشعار",
      socialLinks: "روابط التواصل الاجتماعي",
      whatsappKuwait: "بيانات ربط واتساب الكويت",
      whatsappSaudi: "بيانات ربط واتساب السعودية",
      senderId: "Sender ID",
      phoneNumberId: "Phone Number ID",
      accessToken: "Access Token",
    },
    profile: {
      arabicRtl: "العربية (RTL)",
      englishLtr: "English (LTR)",
      defaultUser: "Mazoom User",
      defaultRole: "member",
    },
    privateInvitations: {
      title: "الدعوات الخاصة",
      addInvitation: "إضافة دعوة خاصة",
      tabCurrent: "الدعوات الحالية",
      tabDeleted: "الدعوات المحذوفة",
      colTitle: "عنوان الدعوة الخاصة",
      colDate: "التاريخ",
      colLocation: "الموقع",
      colClient: "العميل",
      colAvailable: "المتاح",
      colImage: "الصورة",
      viewImage: "عرض الصورة",
      imagePreviewTitle: "معاينة صورة الدعوة",
      restoreSuccess: "تم استرجاع الدعوة الخاصة بنجاح",
      restore: "استرجاع",
      confirmBulkDelete: "هل تريد حذف {count} دعوات خاصة محددة؟",
    },
    money: {
      title: "المالية والحسابات",
      addMoney: "إضافة قيد مالي",
      editMoney: "تعديل القيد المالي",
    },
  },
  en: {
    common: {
      loading: "Loading...",
      retry: "Retry",
      save: "Save",
      saving: "Saving...",
      cancel: "Cancel",
      delete: "Delete",
      confirmDeleteTitle: "Confirm Deletion",
      confirmDeleteDesc: "Are you sure you want to delete this item? This action cannot be undone.",
      edit: "Edit",
      add: "Add New",
      view: "View",
      searchPlaceholder: "Search here...",
      noData: "No data available at the moment",
      errorOccurred: "An unexpected error occurred. Please try again.",
      savedSuccess: "Saved successfully",
      deletedSuccess: "Deleted successfully",
      back: "Back",
      actions: "Actions",
      refresh: "Refresh",
      exportExcel: "Export Excel",
      status: "Status",
      active: "Active",
      inactive: "Inactive",
      close: "Close",
      total: "Total",
      pageOf: "Page",
      previous: "Previous",
      next: "Next",
      language: "Language",
      arabic: "العربية",
      english: "English",
      yes: "Yes",
      no: "No",
      name: "Name",
      email: "Email",
      mobile: "Mobile",
      date: "Date",
      image: "Image",
      link: "Link",
      openLink: "Open Link",
      viewImage: "View Image",
      restore: "Restore",
      read: "Read",
      markAsRead: "Mark as Read",
      copyEmail: "Email copied",
      copyEmailAndPass: "Email & password copied",
      copyFailed: "Copy failed",
      copiedEmail: "Email copied successfully",
      copiedCredentials: "Login credentials copied",
      emailPrefix: "Email",
      passwordPrefix: "Password",
      locationRecord: "Location Log",
      attendanceDetails: "Attendance & Salary Details",
      deleteSelected: "Delete {count} selected records?",
      noCoordinates: "No coordinates found",
      mapLink: "Map",
      mapPoints: "Map Points",
      routerIp: "Router IP",
    },
    auth: {
      welcomeTitle: "Welcome to Dashboard",
      welcomeSubtitle: "Sign in to manage your digital invitations & events",
      emailLabel: "Email Address",
      emailPlaceholder: "example@mazoom.online",
      passwordLabel: "Password",
      confirmPasswordLabel: "Confirm Password",
      nameLabel: "Full Name",
      mobileLabel: "Mobile Number",
      rememberMe: "Remember me",
      loginButton: "Sign In",
      loggingIn: "Signing in...",
      logoutButton: "Sign Out",
      backToHome: "Back to Home",
      forgotPassword: "Forgot password?",
      registerLink: "Create new account",
      loginLink: "Back to sign in",
      registerTitle: "Create Account",
      registerSubtitle: "Register to start managing digital invitations",
      registerButton: "Create Account",
      forgotTitle: "Reset Password",
      forgotSubtitle: "Enter your email to receive password reset instructions",
      sendResetButton: "Send Reset Link",
      unauthorizedTitle: "Access Denied",
      unauthorizedDesc: "You do not have permission to view this page.",
      backToDashboard: "Back to Dashboard",
      invalidCredentials: "Invalid email or password",
      networkError: "Unable to connect to server. Please check your internet connection.",
      sessionExpired: "Your session has expired. Please sign in again.",
    },
    dashboard: {
      title: "Mazoom Dashboard",
      sidebarSearch: "Search menu...",
      globalSearchPlaceholder: "Search pages or modules (Ctrl + K)",
      profileAndTheme: "Profile & Theme",
      themeCustomizer: "Theme Customizer",
      appearance: "Appearance",
      lightMode: "Light",
      darkMode: "Dark",
      primaryColor: "Primary Color",
      fontSize: "Font Size",
      fontSmall: "Small",
      fontMedium: "Medium",
      fontLarge: "Large",
      directionLabel: "Language & Direction",
      overview: "Overview",
      totalEvents: "Total Events",
      activeEvents: "Current Events",
      privateInvitations: "Private Invitations",
      totalUsers: "Total Clients",
      quickActions: "Quick Actions",
      recentEvents: "Recent Events",
      noEventsFound: "No events found",
      activitySummary: "Activity Summary",
    },
    nav: {
      overview: "Dashboard Overview",
      managers: "Managers",
      users: "Clients",
      packages: "Packages",
      pricing: "Pricing Plans",
      reservations: "Reservations",
      allEvents: "All Events",
      kuwaitEvents: "Kuwait Events",
      saudiEvents: "Saudi Events",
      privateInvitations: "Private Invitations",
      assistants: "Assistants",
      attendance: "Attendance Shifts",
      attendanceData: "Attendance Logs",
      employeeAttendance: "My Attendance",
      countries: "Countries",
      currencies: "Currencies",
      phoneSettings: "Phone Settings",
      paymentMethods: "Payment Methods",
      negotiations: "Negotiations",
      negotiationHistory: "Negotiation History",
      appDesigns: "App Designs",
      webDesigns: "Web Designs",
      mobileCodes: "Mobile Codes",
      appUses: "App Usage",
      subscribers: "Subscribers",
      messages: "Contact Messages",
      settings: "System Settings",
      money: "Finance & Accounts",
    },
    events: {
      upcoming: "Upcoming",
      current: "Current",
      expired: "Expired",
      deleted: "Deleted",
      addEvent: "Add Event",
      editEvent: "Edit Event",
      eventDetails: "Event Details",
      qrPlacementTool: "QR Stamp Placement",
      pdfBottomTool: "PDF Bottom Margin",
      guestsList: "Invited Guests",
      visitors: "Visitors",
      sendInvitations: "Send Invitations",
      reports: "Reports",
      scanner: "QR Scanner",
      memories: "Memories",
      location: "Location",
      chats: "Chats",
      whatsapp: "WhatsApp",
      enterEvent: "Enter Event",
      packageInfo: "Package",
    },
    managers: {
      title: "Managers",
      addManager: "Add Manager",
      editManager: "Edit Manager",
      colName: "Name",
      colEmail: "Email",
      colMobile: "Mobile",
      colRole: "Role",
      colPassword: "Password",
    },
    assistants: {
      title: "Assistants & Staff",
      addAssistant: "Add Employee",
      editAssistant: "Edit Employee",
      colName: "Name",
      colEmail: "Email",
      colMobile: "Mobile",
      colRole: "Role",
      roleEventEmployee: "Event Entry Employee",
      roleCompanyEmployee: "Company Employee",
      copyLogin: "Copy Login Credentials",
      viewLocations: "Location Log",
      viewAttendance: "Attendance & Salary Details",
      copySuccessEmail: "Email copied successfully",
      copySuccessBoth: "Email & password copied successfully",
      copyFail: "Failed to copy credentials",
      loginDataTitle: "Assistant Login Data",
      emailField: "Email",
      passwordField: "Password",
      noLoginData: "No login data found",
    },
    users: {
      title: "Clients",
      addUser: "Add Client",
      colName: "Name",
      colMobile: "Mobile Number",
      colPackage: "Package",
      colBalance: "Balance",
      colCreatedAt: "Created At",
      colNone: "None",
      viewSubscriptions: "Client Subscriptions",
      viewPassword: "View Password",
      loginDataTitle: "User Login Data",
      noLoginData: "No login data found",
    },
    attendance: {
      title: "Attendance Shifts",
      colEmployeeName: "Employee Name",
      colDate: "Date",
      colCheckIn: "Check In",
      colCheckOut: "Check Out",
      colStatus: "Status",
      noRecords: "No attendance records found",
      attendanceLog: "Employee Attendance Log",
      noEmployeeId: "Employee ID not available",
      addAttendance: "Add Shift",
      editAttendance: "Edit Shift",
    },
    attendanceEmployee: {
      title: "Check In / Check Out (Camera + GPS)",
      capturePhoto: "Capture Photo",
      recapturePhoto: "Retake Photo",
      openCamera: "Open Camera",
      setGps: "Set GPS Location",
      checkIn: "Check In",
      checkOut: "Check Out",
      selectShiftForCheckout: "Select Shift (for Check Out)",
      locationSet: "Location set",
      cameraError: "Could not open camera. Please check permissions.",
      gpsUnsupported: "Browser does not support geolocation",
      gpsError: "Failed to get GPS location",
    },
    attendanceData: {
      title: "Attendance Zones & Data",
      addData: "Add Attendance Data",
      editData: "Edit Attendance Data",
      colIp: "Router IP",
      colMapPoints: "Map Points",
      colDate: "Date",
      coordinatesTitle: "Attendance Point Coordinates",
      confirmBulkDelete: "Delete {count} selected records?",
      viewCount: "View ({count})",
    },
    countries: {
      title: "Countries",
      addCountry: "Add Country",
      editCountry: "Edit Country",
      colName: "Country Name",
      colStatus: "Status",
    },
    currencies: {
      title: "Currencies",
      addCurrency: "Add Currency",
      editCurrency: "Edit Currency",
      colNameAr: "Name (Arabic)",
      colNameEn: "Name (English)",
      colCode: "Code",
    },
    mobileCodes: {
      title: "Mobile Codes",
      addCode: "Add Code",
      editCode: "Edit Code",
      colCode: "Code",
      colCountryShort: "Country Short",
      colCountryAr: "Country (Arabic)",
      colCountryEn: "Country (English)",
    },
    designs: {
      appTitle: "App Designs",
      webTitle: "Web Designs",
      addDesign: "Add Design",
      editDesign: "Edit Design",
      colDesign: "Design",
      colNameAr: "Name (Arabic)",
      colNameEn: "Name (English)",
    },
    packages: {
      title: "Packages",
      addPackage: "Add Package",
      editPackage: "Edit Package",
    },
    pricing: {
      title: "Pricing Plans",
      addPlan: "Add Plan",
      editPlan: "Edit Plan",
    },
    reservations: {
      title: "Reservations",
      addReservation: "Add Reservation",
      editReservation: "Edit Reservation",
      confirmPaymentMsg: "Reservation payment confirmed",
      confirmSendTitle: "Send Payment Confirmation",
      confirmPaymentTitle: "Confirm Sending Reservation Data",
      colMobile: "Mobile Number",
      colMessage: "Message",
      sendConfirmModal: "Send Payment Confirmation Message",
      sendConfirmData: "Confirm Sending Reservation Data",
    },
    negotiations: {
      title: "Negotiations",
      historyTitle: "Negotiation History",
      statusApprove: "Approved",
      statusReject: "Rejected",
      statusInProgress: "In Progress",
      detailsTitle: "Negotiation Details",
      acceptTitle: "Complete Acceptance & Subscription",
      subscriptionType: "Subscription Type",
      startDate: "Subscription Start Date",
      durationType: "Duration Type",
      duration: "Duration",
      gender: "Employee Gender",
      isPaid: "Payment Status",
      paymentType: "Payment Method",
      usersCount: "Users Count",
      total: "Total",
      currency: "Currency",
      offer: "Offer",
      paymentMethod: "Payment Gateway",
      paymentDescription: "Payment Description",
      typeOffer: "Offer",
      typeFixed: "Fixed Price",
      durationDay: "Day",
      durationMonth: "Month",
      durationYear: "Year",
      genderMale: "Male",
      genderFemale: "Female",
      paid: "Paid",
      notPaid: "Not Paid",
      cash: "Cash",
      knet: "K-Net",
      link: "Link",
      phone: "Phone",
      colName: "Name",
      colMobile: "Mobile",
      colPackage: "Package",
      colPrice: "Price",
      colStatus: "Status",
      colDetailsActions: "Details & Actions",
      deletedSuccess: "Negotiation deleted successfully",
      statusUpdated: "Negotiation status updated successfully",
      featureSendInvite: "Send Invitation",
      featureConfirmAttendance: "Confirm Attendance",
      historyColName: "Name",
      historyColMobile: "Mobile",
      historyColPackage: "Package",
      historyColPrice: "Price",
    },
    paymentMethod: {
      title: "Payments & Payment Requests",
      addPayment: "Add Payment Method",
      tabPending: "Pending Payments",
      tabHistory: "Payment History",
      colClient: "Client",
      colMobile: "Mobile",
      colPackage: "Package",
      colAmount: "Amount",
      colReceipt: "Receipt",
      colStatus: "Status",
      viewReceipt: "View Receipt",
      acceptPayment: "Accept Payment",
      rejectPayment: "Reject Payment",
      acceptedSuccess: "Payment accepted successfully",
      rejectedSuccess: "Payment rejected",
      receiptTitle: "Payment Receipt Image",
      detailName: "Name",
      detailMobile: "Mobile",
      detailPackage: "Package",
      detailAmount: "Amount",
      detailStatus: "Status",
    },
    messages: {
      title: "Contact Messages",
      colName: "Name",
      colMobile: "Mobile",
      colEmail: "Email",
      colMessage: "Message",
      markRead: "Mark as Read",
      isRead: "Read",
      detailName: "Name",
      detailMobile: "Mobile",
      detailEmail: "Email",
      detailMessage: "Message Text",
      markedRead: "Marked as read",
    },
    phoneSettings: {
      title: "Phone Settings",
      addSetting: "Add Setting",
      editSetting: "Edit Setting",
      colCountry: "Country",
      colPhone: "Phone Number",
      colSenderId: "Sender ID",
      colPhoneNumberId: "Phone Number ID",
    },
    subscribers: {
      title: "Newsletter Subscribers",
      colEmail: "Email",
      colDate: "Subscribe Date",
      markedRead: "Marked as read",
      isRead: "Read",
      markRead: "Mark as Read",
    },
    uses: {
      title: "App Usage Guide",
      addUse: "Add Usage",
      editUse: "Edit Usage",
      colDescAr: "Description (Arabic)",
      colDescEn: "Description (English)",
      colLink: "Link",
      openLink: "Open Link",
    },
    settings: {
      title: "System Settings & WhatsApp Integration",
      saveSettings: "Save Settings",
      savedSuccess: "System settings updated successfully",
      loadingSettings: "Loading settings...",
      siteNameAr: "Site Name (Arabic)",
      siteNameEn: "Site Name (English)",
      officialEmail: "Official Email",
      officialMobile: "Official Mobile",
      whatsapp: "WhatsApp Number",
      facebook: "Facebook Link",
      instagram: "Instagram Link",
      twitter: "Twitter Link",
      linkedin: "LinkedIn Link",
      youtube: "YouTube Link",
      descriptionAr: "Site Description (Arabic)",
      descriptionEn: "Site Description (English)",
      keywordsAr: "Keywords (Arabic)",
      keywordsEn: "Keywords (English)",
      logo: "Site Logo",
      changeLogo: "Change Logo",
      socialLinks: "Social Media Links",
      whatsappKuwait: "WhatsApp Kuwait Integration",
      whatsappSaudi: "WhatsApp Saudi Integration",
      senderId: "Sender ID",
      phoneNumberId: "Phone Number ID",
      accessToken: "Access Token",
    },
    profile: {
      arabicRtl: "العربية (RTL)",
      englishLtr: "English (LTR)",
      defaultUser: "Mazoom User",
      defaultRole: "member",
    },
    privateInvitations: {
      title: "Private Invitations",
      addInvitation: "Add Private Invitation",
      tabCurrent: "Current Invitations",
      tabDeleted: "Deleted Invitations",
      colTitle: "Invitation Title",
      colDate: "Date",
      colLocation: "Location",
      colClient: "Client",
      colAvailable: "Available",
      colImage: "Image",
      viewImage: "View Image",
      imagePreviewTitle: "Invitation Image Preview",
      restoreSuccess: "Private invitation restored successfully",
      restore: "Restore",
      confirmBulkDelete: "Delete {count} selected private invitations?",
    },
    money: {
      title: "Finance & Accounts",
      addMoney: "Add Financial Entry",
      editMoney: "Edit Financial Entry",
    },
  },
};
