"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

export type Locale = "en" | "ar" | "zh";

export interface TranslationStrings {
  // App
  appTitle: string;
  appVersion: string;
  // Tabs
  tabDashboard: string;
  tabSoftware: string;
  tabProfiles: string;
  tabUndo: string;
  tabPreview: string;
  // Dashboard
  quickSelect: string;
  allSafe: string;
  safePlusModerate: string;
  allSettings: string;
  noneSettings: string;
  // Safety
  safe: string;
  moderate: string;
  risky: string;
  // Preview
  previewChanges: string;
  confirmApply: string;
  noChanges: string;
  safetyWarnings: string;
  settingConflicts: string;
  createRestorePoint: string;
  restorePointDesc: string;
  // Undo
  undoCenter: string;
  undoAll: string;
  undoBySafety: string;
  // Profiles
  profiles: string;
  saveCurrent: string;
  compare: string;
  // Section Panel
  selectLabel: string;
  filterLabel: string;
  enabled: string;
  // Keyboard
  kbAllSafe: string;
  kbSafeMod: string;
  kbNone: string;
  // Preselection notifications
  preselectionTitle: string;
  preselectionDesc: string;
  preselectionToastTitle: string;
  preselectionToastDesc: string;
  // Toast messages
  profileSaved: string;
  profileUpdated: string;
  profileDeleted: string;
  nothingToApply: string;
  scenarioApplied: string;
  conflictsResolved: string;
  configExported: string;
  applyFailed: string;
  nothingSelectedHint: string;
  nothingSelected: string;
  applyFailedHint: string;
  conflictsExportedHint: string;
  // Profile actions
  loadProfile: string;
  loadedProfile: string;
  exportProfile: string;
  compareProfile: string;
  updateProfile: string;
  deleteProfile: string;
  builtinProfile: string;
  activeProfile: string;
  importFile: string;
  importPaste: string;
  // Placeholders
  profileNamePlaceholder: string;
  searchPlaceholder: string;
  descriptionPlaceholder: string;
  searchSoftwarePlaceholder: string;
}

const translations: Record<Locale, TranslationStrings> = {
  en: {
    appTitle: "WinPostInstall",
    appVersion: "v4.1.7 Optimizer",
    tabDashboard: "Dashboard",
    tabSoftware: "Software",
    tabProfiles: "Profiles",
    tabUndo: "Undo",
    tabPreview: "Preview",
    quickSelect: "Quick Select",
    allSafe: "All Safe",
    safePlusModerate: "Safe + Moderate",
    allSettings: "All",
    noneSettings: "None",
    safe: "Safe",
    moderate: "Moderate",
    risky: "Risky",
    previewChanges: "Preview Changes",
    confirmApply: "Confirm & Apply",
    noChanges: "No changes selected",
    safetyWarnings: "Safety Warnings",
    settingConflicts: "Setting Conflicts",
    createRestorePoint: "Create System Restore Point before applying",
    restorePointDesc: "Recommended. Creates a restore point so you can roll back if anything goes wrong.",
    undoCenter: "Undo Center",
    undoAll: "Undo All",
    undoBySafety: "Undo by Safety Level",
    profiles: "Profiles",
    saveCurrent: "Save Current",
    compare: "Compare",
    selectLabel: "Select:",
    filterLabel: "Filter:",
    enabled: "Enabled",
    kbAllSafe: "All Safe",
    kbSafeMod: "Safe+Mod",
    kbNone: "None",
    // Preselection notifications
    preselectionTitle: "Preselection Settings",
    preselectionDesc: "Some settings were auto-selected as defaults by a preselection (All Safe / Safe + Mod / All). You can change them before applying:",
    preselectionToastTitle: "Preselection Applied",
    preselectionToastDesc: "setting(s) auto-selected as defaults. You can change them manually.",
    profileSaved: "Profile Saved",
    profileUpdated: "Profile Updated",
    profileDeleted: "Profile Deleted",
    nothingToApply: "Nothing to apply",
    scenarioApplied: "Scenario Applied",
    conflictsResolved: "Conflicts Resolved",
    configExported: "Config Exported!",
    applyFailed: "Apply Failed",
    nothingSelectedHint: "Select some settings or software first, then click Apply.",
    nothingSelected: "No settings or software were selected.",
    applyFailedHint: "Could not apply config. Check the browser console for details.",
    conflictsExportedHint: "Conflicts resolved and config exported. Check Downloads for the .json file.",
    loadProfile: "Load",
    loadedProfile: "Loaded",
    exportProfile: "Export",
    compareProfile: "Compare",
    updateProfile: "Update",
    deleteProfile: "Delete",
    builtinProfile: "Built-in",
    activeProfile: "Active",
    importFile: "Upload JSON file",
    importPaste: "Paste JSON",
    profileNamePlaceholder: "Profile name",
    searchPlaceholder: "Search settings...",
    descriptionPlaceholder: "Description (optional)",
    searchSoftwarePlaceholder: "Search software...",
  },
  ar: {
    appTitle: "وين بوست إنستول",
    appVersion: "v4.1.7 محسن",
    tabDashboard: "لوحة التحكم",
    tabSoftware: "البرمجيات",
    tabProfiles: "الملفات الشخصية",
    tabUndo: "التراجع",
    tabPreview: "المعاينة",
    quickSelect: "تحديد سريع",
    allSafe: "آمن فقط",
    safePlusModerate: "آمن + متوسط",
    allSettings: "الكل",
    noneSettings: "لا شيء",
    safe: "آمن",
    moderate: "متوسط",
    risky: "محفوف بالمخاطر",
    previewChanges: "معاينة التغييرات",
    confirmApply: "تأكيد وتطبيق",
    noChanges: "لا توجد تغييرات محددة",
    safetyWarnings: "تحذيرات الأمان",
    settingConflicts: "تعارضات الإعدادات",
    createRestorePoint: "إنشاء نقطة استعادة النظام قبل التطبيق",
    restorePointDesc: "موصى به. ينشئ نقطة استعادة حتى تتمكن من التراجع إذا حدث خطأ.",
    undoCenter: "مركز التراجع",
    undoAll: "التراجع عن الكل",
    undoBySafety: "التراجع حسب مستوى الأمان",
    profiles: "الملفات الشخصية",
    saveCurrent: "حفظ الحالي",
    compare: "مقارنة",
    selectLabel: "تحديد:",
    filterLabel: "تصفية:",
    enabled: "مفعّل",
    kbAllSafe: "آمن فقط",
    kbSafeMod: "آمن+متوسط",
    kbNone: "لا شيء",
    // Preselection notifications
    preselectionTitle: "إعدادات التحديد المسبق",
    preselectionDesc: "بعض الإعدادات تم اختيارها تلقائياً كافتراض بواسطة التحديد المسبق (آمن فقط / آمن+متوسط / الكل). يمكنك تغييرها قبل التطبيق:",
    preselectionToastTitle: "تم تطبيق التحديد المسبق",
    preselectionToastDesc: "إعداد(ات) تم اختيارها تلقائياً كافتراض. يمكنك تغييرها يدوياً.",
    profileSaved: "تم حفظ الملف الشخصي",
    profileUpdated: "تم تحديث الملف الشخصي",
    profileDeleted: "تم حذف الملف الشخصي",
    nothingToApply: "لا يوجد شيء لتطبيقه",
    scenarioApplied: "تم تطبيق السيناريو",
    conflictsResolved: "تم حل التعارضات",
    configExported: "تم تصدير الإعدادات!",
    applyFailed: "فشل التطبيق",
    nothingSelectedHint: "حدد بعض الإعدادات أو البرامج أولاً ثم انقر على تطبيق.",
    nothingSelected: "لم يتم تحديد أي إعدادات أو برامج.",
    applyFailedHint: "تعذّر تطبيق الإعدادات. تحقق من وحدة التحكم في المتصفح للتفاصيل.",
    conflictsExportedHint: "تم حل التعارضات وتصدير الإعدادات. تحقق من مجلد Downloads للملف .json.",
    loadProfile: "تحميل",
    loadedProfile: "تم التحميل",
    exportProfile: "تصدير",
    compareProfile: "مقارنة",
    updateProfile: "تحديث",
    deleteProfile: "حذف",
    builtinProfile: "مدمج",
    activeProfile: "نشط",
    importFile: "رفع ملف JSON",
    importPaste: "لصق JSON",
    profileNamePlaceholder: "اسم الملف الشخصي",
    searchPlaceholder: "ابحث في الإعدادات...",
    descriptionPlaceholder: "وصف (اختياري)",
    searchSoftwarePlaceholder: "ابحث عن البرمجيات...",
  },
  zh: {
    appTitle: "WinPostInstall",
    appVersion: "v4.1.7 优化工具",
    tabDashboard: "仪表板",
    tabSoftware: "软件",
    tabProfiles: "配置方案",
    tabUndo: "撤销",
    tabPreview: "预览",
    quickSelect: "快速选择",
    allSafe: "仅安全项",
    safePlusModerate: "安全+中等",
    allSettings: "全部",
    noneSettings: "无",
    safe: "安全",
    moderate: "中等",
    risky: "高风险",
    previewChanges: "预览更改",
    confirmApply: "确认并应用",
    noChanges: "未选择任何更改",
    safetyWarnings: "安全警告",
    settingConflicts: "设置冲突",
    createRestorePoint: "应用前创建系统还原点",
    restorePointDesc: "建议开启。创建还原点以便出现问题时可以回退。",
    undoCenter: "撤销中心",
    undoAll: "全部撤销",
    undoBySafety: "按安全级别撤销",
    profiles: "配置方案",
    saveCurrent: "保存当前",
    compare: "对比",
    selectLabel: "选择:",
    filterLabel: "筛选:",
    enabled: "已启用",
    kbAllSafe: "仅安全",
    kbSafeMod: "安全+中",
    kbNone: "无",
    // Preselection notifications
    preselectionTitle: "预选设置",
    preselectionDesc: "部分设置由预选（仅安全 / 安全+中等 / 全部）自动选择为默认。你可以在应用前更改它们：",
    preselectionToastTitle: "已应用预选",
    preselectionToastDesc: "个设置已自动选择为默认。你可以手动更改它们。",
    profileSaved: "已保存配置方案",
    profileUpdated: "已更新配置方案",
    profileDeleted: "已删除配置方案",
    nothingToApply: "没有可应用的内容",
    scenarioApplied: "已应用场景",
    conflictsResolved: "已解决冲突",
    configExported: "已导出配置!",
    applyFailed: "应用失败",
    nothingSelectedHint: "请先选择一些设置或软件，然后点击应用。",
    nothingSelected: "未选择任何设置或软件。",
    applyFailedHint: "无法应用配置。请检查浏览器控制台了解详情。",
    conflictsExportedHint: "冲突已解决，配置已导出。请查看下载文件夹中的 .json 文件。",
    loadProfile: "加载",
    loadedProfile: "已加载",
    exportProfile: "导出",
    compareProfile: "比较",
    updateProfile: "更新",
    deleteProfile: "删除",
    builtinProfile: "内置",
    activeProfile: "活动",
    importFile: "上传 JSON 文件",
    importPaste: "粘贴 JSON",
    profileNamePlaceholder: "配置方案名称",
    searchPlaceholder: "搜索设置...",
    descriptionPlaceholder: "描述（可选）",
    searchSoftwarePlaceholder: "搜索软件...",
  },
};

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: TranslationStrings;
  dir: "ltr" | "rtl";
}

const I18nContext = createContext<I18nContextType>({
  locale: "en",
  setLocale: () => {},
  t: translations.en,
  dir: "ltr",
});

export function useI18n() {
  return useContext(I18nContext);
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    const saved = localStorage.getItem("winpostinstall-locale") as Locale;
    if (saved && translations[saved]) setLocaleState(saved);
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    localStorage.setItem("winpostinstall-locale", l);
  }, []);

  const t = translations[locale];
  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <I18nContext.Provider value={{ locale, setLocale, t, dir }}>
      {children}
    </I18nContext.Provider>
  );
}

export const localeNames: Record<Locale, string> = {
  en: "English",
  ar: "العربية",
  zh: "中文",
};

