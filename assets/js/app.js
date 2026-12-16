(function () {
  "use strict";

  const Sec = window.HK2Security;
  const { esc, csvCell, hasOwn } = Sec;
  const rules = window.HK2_RULES;

  const gfLink = document.getElementById("googleFontsLink");
  if (gfLink && gfLink.media === "print") {
    gfLink.media = "all";
  }
  const SINGLE_TEACHER = (document.documentElement.dataset.singleTeacher || "").trim();
  const IS_SINGLE_TEACHER = Boolean(SINGLE_TEACHER);
  const IS_DUY_SINGLE = IS_SINGLE_TEACHER && SINGLE_TEACHER === "Duy";
  const IS_HOANG_SINGLE = IS_SINGLE_TEACHER && SINGLE_TEACHER === "Hoang";
  const STORAGE_PREFIX = IS_SINGLE_TEACHER
    ? `tdy_hk2_${SINGLE_TEACHER.toLowerCase()}_`
    : "tdy_hk2_";

  const SPLITS_STORAGE_KEY = `${STORAGE_PREFIX}splits_v1`;
  const SWAP_OPTS_STORAGE_KEY = `${STORAGE_PREFIX}swap_opts_v1`;
  const PALETTE_STORAGE_KEY = `${STORAGE_PREFIX}palette_v1`;
  const THEME_STORAGE_KEY = `${STORAGE_PREFIX}theme_v1`;
  const TEACHERS_STORAGE_KEY = `${STORAGE_PREFIX}teachers_v1`;
  const AUTO_SUGGEST_STORAGE_KEY = `${STORAGE_PREFIX}auto_suggest_v1`;
  const EXPORT_MODE_STORAGE_KEY = `${STORAGE_PREFIX}export_mode_v1`;
  const TEACHER_SWAP_STORAGE_KEY = `${STORAGE_PREFIX}teacher_swap_v1`;
  const TTCD_PREFS_STORAGE_KEY = `${STORAGE_PREFIX}ttcd_prefs_v2`;

  const PALETTES = {
    "calm-amber": {
      name: "Hổ phách dịu, Đỏ rượu (Khuyên dùng)",
      light: {
        Duy: { hex: "#FEF3C7", border: "#B45309", fontHex: "#78350F" },
        "Hòa": { hex: "#FCE7F3", border: "#BE185D", fontHex: "#831843" },
        "Lài": { hex: "#DCFCE7", border: "#15803D", fontHex: "#14532D" },
        "Nhàn": { hex: "#E0F2FE", border: "#0369A1", fontHex: "#0C4A6E" },
        Hoang: { hex: "#DBEAFE", border: "#1D4ED8", fontHex: "#1E3A8A" },
        AFTER_HOURS: { hex: "#CCFBF1", border: "#0F766E", fontHex: "#115E59" },
        CONFLICT: { hex: "#B91C1C", border: "#7F1D1D", fontHex: "#FFFFFF" },
      },
      dark: {
        Duy: { hex: "#451A03", border: "#F59E0B", fontHex: "#FEF3C7" },
        "Hòa": { hex: "#500724", border: "#F472B6", fontHex: "#FCE7F3" },
        "Lài": { hex: "#052E16", border: "#4ADE80", fontHex: "#DCFCE7" },
        "Nhàn": { hex: "#082F49", border: "#38BDF8", fontHex: "#E0F2FE" },
        Hoang: { hex: "#172554", border: "#60A5FA", fontHex: "#DBEAFE" },
        AFTER_HOURS: { hex: "#042F2E", border: "#2DD4BF", fontHex: "#CCFBF1" },
        CONFLICT: { hex: "#991B1B", border: "#F87171", fontHex: "#FFFFFF" },
      },
    },
    "ocean-terracotta": {
      name: "Xanh lam dịu, Đỏ gạch",
      light: {
        Duy: { hex: "#DBEAFE", border: "#1D4ED8", fontHex: "#1E3A8A" },
        "Hòa": { hex: "#FFE4E6", border: "#BE123C", fontHex: "#881337" },
        "Lài": { hex: "#D1FAE5", border: "#047857", fontHex: "#064E3B" },
        "Nhàn": { hex: "#FFEDD5", border: "#C2410C", fontHex: "#7C2D12" },
        Hoang: { hex: "#CCFBF1", border: "#0F766E", fontHex: "#115E59" },
        AFTER_HOURS: { hex: "#CCFBF1", border: "#0F766E", fontHex: "#115E59" },
        CONFLICT: { hex: "#9A3412", border: "#7C2D12", fontHex: "#FFFFFF" },
      },
      dark: {
        Duy: { hex: "#172554", border: "#60A5FA", fontHex: "#DBEAFE" },
        "Hòa": { hex: "#4C0519", border: "#FB7185", fontHex: "#FFE4E6" },
        "Lài": { hex: "#064E3B", border: "#34D399", fontHex: "#D1FAE5" },
        "Nhàn": { hex: "#431407", border: "#FB923C", fontHex: "#FFEDD5" },
        Hoang: { hex: "#042F2E", border: "#2DD4BF", fontHex: "#CCFBF1" },
        AFTER_HOURS: { hex: "#042F2E", border: "#2DD4BF", fontHex: "#CCFBF1" },
        CONFLICT: { hex: "#9A3412", border: "#FDBA74", fontHex: "#FFFFFF" },
      },
    },
    "sage-crimson": {
      name: "Xô thơm dịu, Đỏ thẫm",
      light: {
        Duy: { hex: "#ECFCCB", border: "#4D7C0F", fontHex: "#365314" },
        "Hòa": { hex: "#FFE4E6", border: "#BE123C", fontHex: "#881337" },
        "Lài": { hex: "#CCFBF1", border: "#0F766E", fontHex: "#134E4A" },
        "Nhàn": { hex: "#FEF9C3", border: "#A16207", fontHex: "#713F12" },
        Hoang: { hex: "#E0F2FE", border: "#0369A1", fontHex: "#0C4A6E" },
        AFTER_HOURS: { hex: "#FFEDD5", border: "#C2410C", fontHex: "#7C2D12" },
        CONFLICT: { hex: "#991B1B", border: "#7F1D1D", fontHex: "#FFFFFF" },
      },
      dark: {
        Duy: { hex: "#1A2E05", border: "#A3E635", fontHex: "#ECFCCB" },
        "Hòa": { hex: "#4C0519", border: "#FB7185", fontHex: "#FFE4E6" },
        "Lài": { hex: "#042F2E", border: "#2DD4BF", fontHex: "#CCFBF1" },
        "Nhàn": { hex: "#422006", border: "#FACC15", fontHex: "#FEF9C3" },
        Hoang: { hex: "#082F49", border: "#38BDF8", fontHex: "#E0F2FE" },
        AFTER_HOURS: { hex: "#431407", border: "#FB923C", fontHex: "#FFEDD5" },
        CONFLICT: { hex: "#991B1B", border: "#FCA5A5", fontHex: "#FFFFFF" },
      },
    },
    "slate-rose": {
      name: "Đá phiến tối giản, Đỏ mận",
      light: {
        Duy: { hex: "#E2E8F0", border: "#475569", fontHex: "#0F172A" },
        "Hòa": { hex: "#FDE2E4", border: "#BE123C", fontHex: "#881337" },
        "Lài": { hex: "#D1FAE5", border: "#047857", fontHex: "#064E3B" },
        "Nhàn": { hex: "#E0F2FE", border: "#0369A1", fontHex: "#0C4A6E" },
        Hoang: { hex: "#DBEAFE", border: "#1D4ED8", fontHex: "#1E3A8A" },
        AFTER_HOURS: { hex: "#CCFBF1", border: "#0F766E", fontHex: "#115E59" },
        CONFLICT: { hex: "#9F1239", border: "#881337", fontHex: "#FFFFFF" },
      },
      dark: {
        Duy: { hex: "#1E293B", border: "#94A3B8", fontHex: "#F1F5F9" },
        "Hòa": { hex: "#4C0519", border: "#FB7185", fontHex: "#FDE2E4" },
        "Lài": { hex: "#064E3B", border: "#34D399", fontHex: "#D1FAE5" },
        "Nhàn": { hex: "#0C4A6E", border: "#38BDF8", fontHex: "#E0F2FE" },
        Hoang: { hex: "#172554", border: "#60A5FA", fontHex: "#DBEAFE" },
        AFTER_HOURS: { hex: "#042F2E", border: "#2DD4BF", fontHex: "#CCFBF1" },
        CONFLICT: { hex: "#9F1239", border: "#FDA4AF", fontHex: "#FFFFFF" },
      },
    },
    excel: {
      name: "Chuẩn Excel gốc (Vàng, Đỏ)",
      light: {
        Duy: { hex: "#FFFF00", border: "#A16207", fontHex: "#111827" },
        "Hòa": { hex: "#FF99CC", border: "#BE185D", fontHex: "#111827" },
        "Lài": { hex: "#99FF33", border: "#3F6212", fontHex: "#111827" },
        "Nhàn": { hex: "#CCFFFF", border: "#0E7490", fontHex: "#111827" },
        Hoang: { hex: "#99CCFF", border: "#1D4ED8", fontHex: "#0F172A" },
        AFTER_HOURS: { hex: "#B8D8FF", border: "#1D4ED8", fontHex: "#0F172A" },
        CONFLICT: { hex: "#CC0000", border: "#7F1D1D", fontHex: "#FFFFFF" },
      },
      dark: {
        Duy: { hex: "#FFFF00", border: "#CA8A04", fontHex: "#111827" },
        "Hòa": { hex: "#FF99CC", border: "#DB2777", fontHex: "#111827" },
        "Lài": { hex: "#99FF33", border: "#4D7C0F", fontHex: "#111827" },
        "Nhàn": { hex: "#CCFFFF", border: "#0891B2", fontHex: "#111827" },
        Hoang: { hex: "#1E3A8A", border: "#93C5FD", fontHex: "#DBEAFE" },
        AFTER_HOURS: { hex: "#1E3A8A", border: "#93C5FD", fontHex: "#DBEAFE" },
        CONFLICT: { hex: "#B91C1C", border: "#FCA5A5", fontHex: "#FFFFFF" },
      },
    },
  };

  function loadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) return JSON.parse(raw);
    } catch (_) {
      // Ignore storage errors
    }
    return fallback;
  }

  function saveStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      // Ignore storage errors
    }
  }

  function loadInitialTheme() {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark" || saved === "light") return saved;
    } catch (_) {
      // Ignore storage errors
    }
    if (IS_SINGLE_TEACHER) return "light";
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function loadInitialPalette() {
    try {
      const saved = localStorage.getItem(PALETTE_STORAGE_KEY);
      if (saved && hasOwn(PALETTES, saved)) return saved;
    } catch (_) {
      // Ignore storage errors
    }
    return "calm-amber";
  }

  let embeddedTemplateName = window.HK2_TEMPLATE_NAME || "";
  const initialTemplateBuffer = Sec.base64ToArrayBuffer(window.HK2_TEMPLATE_B64);

  const defaultTeachers =
    rules.defaultActiveTeachers && rules.defaultActiveTeachers.length
      ? rules.defaultActiveTeachers.slice()
      : rules.teachers.slice();
  const defSwap = rules.swapOptions || { allowSat: false, allowSun: false };
  const initSwapOpts = loadStorage(SWAP_OPTS_STORAGE_KEY, {
    allowSat: Boolean(defSwap.allowSat),
    allowSun: Boolean(defSwap.allowSun),
  });
  const initSplits = loadStorage(
    SPLITS_STORAGE_KEY,
    JSON.parse(JSON.stringify(rules.sessionSplits || []))
  );
  const initTeachersStore = loadStorage(TEACHERS_STORAGE_KEY, null);
  const validTeacherSet = new Set([
    ...(rules.teachers || []),
    ...(rules.extraTeachers || []),
  ]);
  const sanitizeTeacherList = (arr, fallback) => {
    if (!Array.isArray(arr)) return fallback.slice();
    return Array.from(new Set(arr.filter((t) => validTeacherSet.has(t))));
  };
  const fallbackActiveTeachers = IS_SINGLE_TEACHER
    ? [SINGLE_TEACHER]
    : defaultTeachers.slice();
  const fallbackSheetTeachers = IS_SINGLE_TEACHER
    ? [SINGLE_TEACHER]
    : defaultTeachers.slice();

  const initTeacherSwapStore = loadStorage(TEACHER_SWAP_STORAGE_KEY, null);
  const rawSavedSwapTeachers =
    !IS_SINGLE_TEACHER &&
    initTeacherSwapStore &&
    Array.isArray(initTeacherSwapStore.swapTeachers)
      ? sanitizeTeacherList(initTeacherSwapStore.swapTeachers, [])
      : [];
  const initSwapTeachers = IS_SINGLE_TEACHER
    ? [SINGLE_TEACHER]
    : rawSavedSwapTeachers.length
    ? rawSavedSwapTeachers
    : (rules.teachers || []).slice();
  const initTtcdPrefs = loadStorage(
    TTCD_PREFS_STORAGE_KEY,
    IS_DUY_SINGLE
      ? {
          requireCsskFirst2w: true,
          avoidTtcdBatchStartMonAm: true,
          avoidTtcdBatchEndFriPm: true,
          avoidTtcdFull: true,
          requireHs13PreTtcd: true,
          preferDs14Early: false,
          preferDs15Late: true,
          preferKhtnAfterDs14: false,
          preferKhtnLate: false,
          avoidAfterHours3ShiftDay: true,
          avoidPreTetW22: true,
          avoidTtcdMonAm: false,
          avoidTtcdFriPm: false,
        }
      : IS_HOANG_SINGLE
      ? {
          requireCsskFirst2w: false,
          avoidTtcdBatchStartMonAm: false,
          avoidTtcdBatchEndFriPm: false,
          avoidTtcdFull: false,
          requireHs13PreTtcd: false,
          preferDs14Early: true,
          preferDs15Late: false,
          preferKhtnAfterDs14: true,
          preferKhtnLate: false,
          avoidAfterHours3ShiftDay: false,
          avoidPreTetW22: true,
          avoidTtcdMonAm: false,
          avoidTtcdFriPm: false,
        }
      : {
          requireCsskFirst2w: true,
          avoidTtcdBatchStartMonAm: false,
          avoidTtcdBatchEndFriPm: false,
          avoidTtcdFull: false,
          requireHs13PreTtcd: true,
          preferDs14Early: false,
          preferDs15Late: false,
          preferKhtnAfterDs14: false,
          preferKhtnLate: false,
          avoidAfterHours3ShiftDay: false,
          avoidPreTetW22: true,
          avoidTtcdMonAm: false,
          avoidTtcdFriPm: false,
        }
  );

  const state = {
    baseData: window.HK2_DATA || null,
    data: null,
    activeTeachers: IS_SINGLE_TEACHER
      ? [SINGLE_TEACHER]
      : initTeachersStore
      ? sanitizeTeacherList(initTeachersStore.activeTeachers, fallbackActiveTeachers)
      : fallbackActiveTeachers,
    sheetTeachers: IS_SINGLE_TEACHER
      ? [SINGLE_TEACHER]
      : initTeachersStore
      ? sanitizeTeacherList(initTeachersStore.sheetTeachers, fallbackSheetTeachers)
      : fallbackSheetTeachers,
    sessionSplits: Array.isArray(initSplits) ? initSplits : [],
    editingSplitIdx: null,
    allowSat: Boolean(initSwapOpts.allowSat),
    allowSun: Boolean(initSwapOpts.allowSun),
    useAutoSuggest: Boolean(loadStorage(AUTO_SUGGEST_STORAGE_KEY, IS_SINGLE_TEACHER)),
    useTeacherSwap: IS_SINGLE_TEACHER
      ? false
      : Boolean(initTeacherSwapStore && initTeacherSwapStore.useTeacherSwap),
    preferOriginalFirst:
      initTeacherSwapStore && typeof initTeacherSwapStore.preferOriginalFirst === "boolean"
        ? initTeacherSwapStore.preferOriginalFirst
        : true,
    swapTeachers: initSwapTeachers,
    requireCsskFirst2w:
      initTtcdPrefs && typeof initTtcdPrefs.requireCsskFirst2w === "boolean"
        ? initTtcdPrefs.requireCsskFirst2w
        : true,
    avoidTtcdBatchStartMonAm:
      initTtcdPrefs && typeof initTtcdPrefs.avoidTtcdBatchStartMonAm === "boolean"
        ? initTtcdPrefs.avoidTtcdBatchStartMonAm
        : IS_DUY_SINGLE,
    avoidTtcdBatchEndFriPm:
      initTtcdPrefs && typeof initTtcdPrefs.avoidTtcdBatchEndFriPm === "boolean"
        ? initTtcdPrefs.avoidTtcdBatchEndFriPm
        : IS_DUY_SINGLE,
    avoidTtcdFull:
      initTtcdPrefs && typeof initTtcdPrefs.avoidTtcdFull === "boolean"
        ? initTtcdPrefs.avoidTtcdFull
        : IS_DUY_SINGLE,
    requireHs13PreTtcd:
      initTtcdPrefs && typeof initTtcdPrefs.requireHs13PreTtcd === "boolean"
        ? initTtcdPrefs.requireHs13PreTtcd
        : IS_DUY_SINGLE || !IS_SINGLE_TEACHER,
    preferDs14Early:
      initTtcdPrefs && typeof initTtcdPrefs.preferDs14Early === "boolean"
        ? initTtcdPrefs.preferDs14Early
        : IS_HOANG_SINGLE,
    preferDs15Late:
      initTtcdPrefs && typeof initTtcdPrefs.preferDs15Late === "boolean"
        ? initTtcdPrefs.preferDs15Late
        : IS_DUY_SINGLE,
    preferKhtnAfterDs14:
      initTtcdPrefs && typeof initTtcdPrefs.preferKhtnAfterDs14 === "boolean"
        ? initTtcdPrefs.preferKhtnAfterDs14
        : IS_HOANG_SINGLE,
    preferKhtnLate:
      initTtcdPrefs && typeof initTtcdPrefs.preferKhtnLate === "boolean"
        ? initTtcdPrefs.preferKhtnLate
        : false,
    avoidAfterHours3ShiftDay:
      initTtcdPrefs && typeof initTtcdPrefs.avoidAfterHours3ShiftDay === "boolean"
        ? initTtcdPrefs.avoidAfterHours3ShiftDay
        : IS_DUY_SINGLE,
    avoidPreTetW22:
      initTtcdPrefs && typeof initTtcdPrefs.avoidPreTetW22 === "boolean"
        ? initTtcdPrefs.avoidPreTetW22
        : true,
    avoidTtcdMonAm: Boolean(initTtcdPrefs && initTtcdPrefs.avoidTtcdMonAm),
    avoidTtcdFriPm: Boolean(initTtcdPrefs && initTtcdPrefs.avoidTtcdFriPm),
    requirePreTtcd:
      initTtcdPrefs && typeof initTtcdPrefs.requirePreTtcd === "boolean"
        ? initTtcdPrefs.requirePreTtcd
        : true,
    exportMode: loadStorage(EXPORT_MODE_STORAGE_KEY, "applied") === "original" ? "original" : "applied",
    paletteKey: loadInitialPalette(),
    theme: loadInitialTheme(),
    settingsOpen: false,
    warningDismissed: false,
    selectedTeacher: IS_SINGLE_TEACHER ? SINGLE_TEACHER : "ALL",
    selectedWeek: "ALL",
    activeTab: IS_SINGLE_TEACHER ? "suggest" : "grid",
    highlightConflictKey: "",
    lichGocBuffer: initialTemplateBuffer,
    lichGocWb: null,
    lichGocName:
      (window.HK2_DATA && window.HK2_DATA.sourceFiles && window.HK2_DATA.sourceFiles.lichGoc) ||
      embeddedTemplateName ||
      "Mẫu nhúng sẵn",
    phanGioWb: null,
    phanGioName: "",
    khdtName: (window.HK2_DATA && window.HK2_DATA.sourceFiles && window.HK2_DATA.sourceFiles.khdt) || "",
    privateUnlocked: false,
  };

  const el = {
    liveAnnouncer: document.getElementById("liveAnnouncer"),
    toastBanner: document.getElementById("toastBanner"),
    globalDropOverlay: document.getElementById("globalDropOverlay"),
    metaLine: document.getElementById("metaLine"),
    demoModeBadge: document.getElementById("demoModeBadge"),
    privateUnlockBox: document.getElementById("privateUnlockBox"),
    privateSecretInput: document.getElementById("privateSecretInput"),
    unlockPrivateBtn: document.getElementById("unlockPrivateBtn"),
    privateUnlockStatus: document.getElementById("privateUnlockStatus"),
    themeToggleBtn: document.getElementById("themeToggleBtn"),
    themeIconSun: document.getElementById("themeIconSun"),
    themeIconMoon: document.getElementById("themeIconMoon"),
    toggleSettingsBtn: document.getElementById("toggleSettingsBtn"),
    settingsCountBadge: document.getElementById("settingsCountBadge"),
    settingsPanel: document.getElementById("settingsPanel"),
    errorBanner: document.getElementById("errorBanner"),
    errorText: document.getElementById("errorText"),
    dismissErrorBtn: document.getElementById("dismissErrorBtn"),
    loadingBanner: document.getElementById("loadingBanner"),
    loadingText: document.getElementById("loadingText"),
    fileInput: document.getElementById("fileInput"),
    dropzone: document.getElementById("dropzone"),
    exportModeSelect: document.getElementById("exportModeSelect"),
    exportXlsxBtn: document.getElementById("exportXlsxBtn"),
    badgeLichGoc: document.getElementById("badgeLichGoc"),
    badgePhanGio: document.getElementById("badgePhanGio"),
    checkTeachersGroup: document.getElementById("checkTeachersGroup"),
    sheetTeachersGroup: document.getElementById("sheetTeachersGroup"),
    chkAllowSat: document.getElementById("chkAllowSat"),
    chkAllowSun: document.getElementById("chkAllowSun"),
    paletteSelect: document.getElementById("paletteSelect"),
    palettePreview: document.getElementById("palettePreview"),
    splitsDetails: document.getElementById("splitsDetails"),
    splitsCountBadge: document.getElementById("splitsCountBadge"),
    splitsTeacherScope: document.getElementById("splitsTeacherScope"),
    splitsList: document.getElementById("splitsList"),
    splitFormWrap: document.getElementById("splitFormWrap"),
    splitTeacher: document.getElementById("splitTeacher"),
    splitSubject: document.getElementById("splitSubject"),
    splitClass: document.getElementById("splitClass"),
    splitMode: document.getElementById("splitMode"),
    splitValue: document.getElementById("splitValue"),
    splitNote: document.getElementById("splitNote"),
    splitFormError: document.getElementById("splitFormError"),
    addSplitBtn: document.getElementById("addSplitBtn"),
    cancelSplitEditBtn: document.getElementById("cancelSplitEditBtn"),
    resetSplitsBtn: document.getElementById("resetSplitsBtn"),
    warningBanner: document.getElementById("warningBanner"),
    warningText: document.getElementById("warningText"),
    dismissWarningBtn: document.getElementById("dismissWarningBtn"),
    suggestModeBadge: document.getElementById("suggestModeBadge"),
    conflictTabCount: document.getElementById("conflictTabCount"),
    metricStrip: document.getElementById("metricStrip"),
    prevWeekBtn: document.getElementById("prevWeekBtn"),
    weekSelect: document.getElementById("weekSelect"),
    nextWeekBtn: document.getElementById("nextWeekBtn"),
    tabGrid: document.getElementById("tab-grid"),
    tabSuggest: document.getElementById("tab-suggest"),
    tabStats: document.getElementById("tab-stats"),
    tabConflicts: document.getElementById("tab-conflicts"),
  };

  let toastTimer = null;

  function announce(msg) {
    if (!el.liveAnnouncer) return;
    el.liveAnnouncer.textContent = "";
    requestAnimationFrame(() => {
      el.liveAnnouncer.textContent = msg;
    });
  }

  function showToast(msg) {
    announce(msg);
    if (!el.toastBanner) return;
    el.toastBanner.textContent = msg;
    el.toastBanner.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toastBanner.classList.add("hidden"), 2800);
  }

  function showError(msg) {
    el.errorText.textContent = msg;
    el.errorBanner.classList.remove("hidden");
  }

  function hideError() {
    el.errorBanner.classList.add("hidden");
  }

  function setLoading(active, text) {
    el.loadingText.textContent = text || "Đang xử lý dữ liệu...";
    el.loadingBanner.classList.toggle("hidden", !active);
  }

  const NEUTRAL_COLOR = { hex: "#E2E8F0", border: "#94A3B8", fontHex: "#0F172A" };

  function getActiveColors() {
    const pal = hasOwn(PALETTES, state.paletteKey) ? PALETTES[state.paletteKey] : PALETTES["calm-amber"];
    return state.theme === "dark" ? pal.dark : pal.light;
  }

  function getTeacherColor(activeColors, teacher) {
    if (activeColors && hasOwn(activeColors, teacher)) return activeColors[teacher];
    if (rules.colors && hasOwn(rules.colors, teacher)) return rules.colors[teacher];
    return NEUTRAL_COLOR;
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    if (el.themeIconSun && el.themeIconMoon) {
      el.themeIconSun.classList.toggle("hidden", state.theme !== "dark");
      el.themeIconMoon.classList.toggle("hidden", state.theme === "dark");
    }
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const dirtyTabs = { grid: true, suggest: true, stats: true, conflicts: true };

  function renderTabIfNeeded(tabName) {
    if (!dirtyTabs[tabName]) return;
    dirtyTabs[tabName] = false;
    if (tabName === "grid") renderGrid();
    else if (tabName === "suggest") renderSuggest();
    else if (tabName === "stats") renderStats();
    else if (tabName === "conflicts") renderConflicts();
  }

  function switchTab(tabName) {
    state.activeTab = tabName;
    document.querySelectorAll(".tab-btn").forEach((b) => {
      const isAct = b.dataset.tab === tabName;
      b.classList.toggle("active", isAct);
      b.setAttribute("aria-selected", String(isAct));
      b.setAttribute("tabindex", isAct ? "0" : "-1");
    });
    el.tabGrid.classList.toggle("hidden", tabName !== "grid");
    if (el.tabSuggest) el.tabSuggest.classList.toggle("hidden", tabName !== "suggest");
    el.tabStats.classList.toggle("hidden", tabName !== "stats");
    el.tabConflicts.classList.toggle("hidden", tabName !== "conflicts");
    renderTabIfNeeded(tabName);
  }

  function recomputeAndRender() {
    if (!state.baseData) {
      state.data = null;
      renderAll();
      return;
    }
    state.data = window.HK2Engine.recomputePayload(state.baseData, rules, {
      activeTeachers: IS_SINGLE_TEACHER ? [SINGLE_TEACHER] : state.activeTeachers,
      sessionSplits: state.sessionSplits,
      useAutoSuggest: state.useAutoSuggest,
      useTeacherSwap: IS_SINGLE_TEACHER ? false : state.useTeacherSwap,
      swapTeachers: IS_SINGLE_TEACHER ? [SINGLE_TEACHER] : state.swapTeachers,
      preferOriginalFirst: state.preferOriginalFirst,
      requireCsskFirst2w: state.requireCsskFirst2w,
      avoidTtcdBatchStartMonAm: state.avoidTtcdBatchStartMonAm,
      avoidTtcdBatchEndFriPm: state.avoidTtcdBatchEndFriPm,
      avoidTtcdFull: state.avoidTtcdFull,
      requireHs13PreTtcd: state.requireHs13PreTtcd,
      preferDs14Early: state.preferDs14Early,
      preferDs15Late: state.preferDs15Late,
      preferKhtnAfterDs14: state.preferKhtnAfterDs14,
      preferKhtnLate: state.preferKhtnLate,
      avoidAfterHours3ShiftDay: state.avoidAfterHours3ShiftDay,
      avoidPreTetW22: state.avoidPreTetW22,
      avoidTtcdMonAm: state.avoidTtcdMonAm,
      avoidTtcdFriPm: state.avoidTtcdFriPm,
      requirePreTtcd: state.requireCsskFirst2w || state.requireHs13PreTtcd,
      allowSat: state.allowSat,
      allowSun: state.allowSun,
    });
    if (
      state.selectedTeacher !== "ALL" &&
      !state.activeTeachers.includes(state.selectedTeacher)
    ) {
      state.selectedTeacher = "ALL";
    }
    if (
      state.selectedWeek !== "ALL" &&
      !state.data.weeks.includes(parseInt(state.selectedWeek, 10))
    ) {
      state.selectedWeek = "ALL";
    }
    renderAll();
  }

  async function ensureExcelRuntime() {
    await Sec.loadScriptOnce("./assets/vendor/exceljs.min.js", () => Boolean(window.ExcelJS));
    await Sec.loadScriptOnce("./assets/js/excel-io.js", () => Boolean(window.HK2ExcelIO));
  }

  async function ensureTemplateBuffer() {
    if (state.lichGocBuffer) return state.lichGocBuffer;
    await Sec.loadScriptOnce("./data/hk2_template.js", () => Boolean(window.HK2_TEMPLATE_B64));
    embeddedTemplateName = window.HK2_TEMPLATE_NAME || "LichGoc_HK2.xlsx";
    const buf = Sec.base64ToArrayBuffer(window.HK2_TEMPLATE_B64);
    if (!buf) {
      throw new Error("Không giải mã được template Excel nhúng sẵn.");
    }
    state.lichGocBuffer = buf;
    if (!state.lichGocName) state.lichGocName = `${embeddedTemplateName} (nhúng sẵn)`;
    return buf;
  }

  function exportWithWorker(buffer, payload, options) {
    return new Promise((resolve, reject) => {
      const worker = new Worker("./assets/js/export-worker.js");
      const reqId = `exp-${Date.now()}`;
      worker.onmessage = (e) => {
        worker.terminate();
        const res = e && e.data ? e.data : {};
        if (res.ok && res.buffer) {
          resolve(res.buffer);
        } else {
          reject(new Error(res.error || "Xuất Excel trong Worker thất bại."));
        }
      };
      worker.onerror = (err) => {
        worker.terminate();
        reject(new Error((err && err.message) || "Lỗi Web Worker xuất Excel."));
      };
      const transferCopy = buffer.slice(0);
      worker.postMessage({ id: reqId, buffer: transferCopy, payload, rules, options }, [transferCopy]);
    });
  }

  async function handleFiles(fileList) {
    hideError();
    const check = Sec.validateFileList(fileList);
    if (!check.ok) {
      showError(check.error);
      return;
    }
    setLoading(true, "Đang đọc và phân tích file...");
    try {
      const hasXlsx = check.files.some((f) => f.name.toLowerCase().endsWith(".xlsx"));
      if (hasXlsx) {
        await ensureExcelRuntime();
      }
      for (const file of check.files) {
        const lower = file.name.toLowerCase();
        if (lower.endsWith(".json")) {
          const text = await file.text();
          state.baseData = Sec.sanitizeBaseData(JSON.parse(text), rules);
          state.selectedWeek = "ALL";
          state.warningDismissed = false;
          recomputeAndRender();
          showToast(`Đã nạp dữ liệu JSON: ${file.name}`);
          continue;
        }
        if (lower.endsWith(".xlsx")) {
          const buf = await file.arrayBuffer();
          const { kind, wb } = await window.HK2ExcelIO.classifyWorkbookBuffer(window.ExcelJS, buf);
          if (kind === "lich_goc") {
            state.lichGocBuffer = buf;
            state.lichGocWb = wb;
            state.lichGocName = file.name;
          } else if (kind === "phan_gio") {
            state.phanGioWb = wb;
            state.phanGioName = file.name;
          } else if (kind === "khdt") {
            const parsedKhdt = window.HK2ExcelIO.parseKhdtFromWorkbook(wb, file.name, rules);
            state.khdtName = file.name;
            if (state.baseData) {
              state.baseData.khdtTtcd = parsedKhdt;
              if (parsedKhdt.calendar) state.baseData.khdtCalendar = parsedKhdt.calendar;
              state.baseData.sourceFiles = {
                ...(state.baseData.sourceFiles || {}),
                khdt: file.name,
              };
              recomputeAndRender();
              showToast(`Đã cập nhật lịch KHDT & TTCĐ: ${file.name}`);
            }
          } else {
            showError(
              `Không nhận diện được sheet Lịch gốc, @2026 hoặc 26-27 (KHDT) trong file "${file.name}". Kiểm tra lại tên sheet trước khi thử lại.`
            );
          }
        }
      }

      updateFileBadges();

      const prevKhdtTtcd = state.baseData && state.baseData.khdtTtcd ? state.baseData.khdtTtcd : null;
      const prevKhdtCalendar =
        (state.baseData && state.baseData.khdtCalendar) || window.HK2_KHDT || null;
      const prevTtcdAssigns =
        state.baseData && state.baseData.ttcdAssignments ? state.baseData.ttcdAssignments : [];
      const prevKhdtName =
        state.khdtName ||
        (state.baseData && state.baseData.sourceFiles && state.baseData.sourceFiles.khdt) ||
        "";

      if (state.lichGocWb && state.phanGioWb) {
        state.baseData = window.HK2ExcelIO.analyzeWorkbooks(
          state.lichGocWb,
          state.phanGioWb,
          { lichGoc: state.lichGocName, phanGio: state.phanGioName, khdt: prevKhdtName },
          rules,
          {
            activeTeachers: state.activeTeachers,
            sessionSplits: state.sessionSplits,
            allowSat: state.allowSat,
            allowSun: state.allowSun,
            khdtTtcd: prevKhdtTtcd,
            khdtCalendar: prevKhdtCalendar,
          }
        );
        state.selectedWeek = "ALL";
        state.warningDismissed = false;
        recomputeAndRender();
        showToast("Đã cập nhật dữ liệu từ 2 file Excel mới.");
      } else if (state.lichGocWb && state.baseData && state.baseData.allAssignments) {
        const prevPhanGio =
          (state.baseData.sourceFiles && state.baseData.sourceFiles.phanGio) || "Phân giờ mặc định";
        state.baseData = window.HK2ExcelIO.analyzeLichGocWithAssignments(
          state.lichGocWb,
          state.baseData.allAssignments,
          state.baseData.allNonScheduleItems || [],
          { lichGoc: state.lichGocName, phanGio: prevPhanGio, khdt: prevKhdtName },
          rules,
          {
            activeTeachers: state.activeTeachers,
            sessionSplits: state.sessionSplits,
            allowSat: state.allowSat,
            allowSun: state.allowSun,
            khdtTtcd: prevKhdtTtcd,
            khdtCalendar: prevKhdtCalendar,
            ttcdAssignments: prevTtcdAssigns,
          }
        );
        state.selectedWeek = "ALL";
        state.warningDismissed = false;
        recomputeAndRender();
        showToast(`Đã cập nhật Lịch gốc: ${state.lichGocName}`);
      } else if (state.phanGioWb) {
        await ensureTemplateBuffer();
        const wbLg = new window.ExcelJS.Workbook();
        await wbLg.xlsx.load(state.lichGocBuffer);
        state.lichGocWb = wbLg;
        state.baseData = window.HK2ExcelIO.analyzeWorkbooks(
          state.lichGocWb,
          state.phanGioWb,
          {
            lichGoc: state.lichGocName || embeddedTemplateName,
            phanGio: state.phanGioName,
            khdt: prevKhdtName,
          },
          rules,
          {
            activeTeachers: state.activeTeachers,
            sessionSplits: state.sessionSplits,
            allowSat: state.allowSat,
            allowSun: state.allowSun,
            khdtTtcd: prevKhdtTtcd,
            khdtCalendar: prevKhdtCalendar,
          }
        );
        state.selectedWeek = "ALL";
        state.warningDismissed = false;
        recomputeAndRender();
        showToast(`Đã cập nhật Phân giờ: ${state.phanGioName}`);
      }
    } catch (err) {
      showError(`Lỗi khi đọc file: ${err && err.message ? err.message : String(err)}`);
    } finally {
      setLoading(false);
    }
  }

  function updateFileBadges() {
    if (state.lichGocName) {
      el.badgeLichGoc.textContent = `Lịch gốc: ${state.lichGocName}`;
      el.badgeLichGoc.classList.add("ready");
    }
    if (state.phanGioName) {
      el.badgePhanGio.textContent = `Phân giờ: ${state.phanGioName}`;
      el.badgePhanGio.classList.add("ready");
    }
    const khdtLabel =
      state.khdtName ||
      (state.data && state.data.ttcdSummary && state.data.ttcdSummary.sourceFile) ||
      "";
    if (khdtLabel && el.badgePhanGio && el.badgePhanGio.parentElement) {
      let badgeKhdt = document.getElementById("badgeKhdt");
      if (!badgeKhdt) {
        badgeKhdt = document.createElement("span");
        badgeKhdt.id = "badgeKhdt";
        badgeKhdt.className = "file-pill";
        el.badgePhanGio.parentElement.appendChild(badgeKhdt);
      }
      badgeKhdt.textContent = `KHDT (TTCĐ): ${khdtLabel}`;
      badgeKhdt.classList.add("ready");
    }
    el.exportXlsxBtn.disabled = !(state.lichGocBuffer && state.data);
  }

  function describeSplitRule(rule) {
    const cls = rule.classNorm ? rule.classNorm : "Tất cả lớp";
    let modeTxt = "";
    if (rule.mode === "last_n") modeTxt = `${rule.count} buổi sau`;
    else if (rule.mode === "first_n") modeTxt = `${rule.count} buổi đầu`;
    else if (rule.mode === "range_n") modeTxt = `Buổi ${rule.from}-${rule.to}`;
    else if (rule.mode === "weeks") modeTxt = `Tuần ${rule.weeksExpr}`;
    if (Array.isArray(rule.excludeSlots) && rule.excludeSlots.length) {
      const exLbls = rule.excludeSlots.map((k) => window.HK2Engine.formatExcludeSlotShort(k));
      modeTxt += ` (trừ ${exLbls.join(", ")})`;
    }
    const note = rule.note ? ` (${rule.note})` : "";
    return `${rule.teacher}: ${rule.subject}, ${cls} ⟶ ${modeTxt}${note}`;
  }

  function formatSplitValueForInput(rule) {
    if (rule.mode === "last_n" || rule.mode === "first_n") return String(rule.count ?? "");
    if (rule.mode === "range_n") return `${rule.from ?? 1}-${rule.to ?? 1}`;
    if (rule.mode === "weeks") return String(rule.weeksExpr ?? "");
    return "";
  }

  function setSplitFormError(msg) {
    if (!msg) {
      el.splitFormError.textContent = "";
      el.splitFormError.classList.add("hidden");
      el.splitValue.removeAttribute("aria-invalid");
      return;
    }
    el.splitFormError.textContent = msg;
    el.splitFormError.classList.remove("hidden");
    el.splitValue.setAttribute("aria-invalid", "true");
    el.splitValue.focus();
  }

  function populateSplitDropdowns(desiredTeacher, desiredSubject, desiredClass) {
    const allAssign =
      (state.baseData && (state.baseData.allAssignments || state.baseData.assignments)) || [];
    const availableTeachers = state.activeTeachers.length ? state.activeTeachers : [];

    if (!availableTeachers.length) {
      el.splitTeacher.innerHTML = `<option value="">Chưa chọn GV</option>`;
      el.splitSubject.innerHTML = `<option value="">Không có</option>`;
      el.splitClass.innerHTML = `<option value="">Không có</option>`;
      el.addSplitBtn.disabled = true;
      return;
    }
    el.addSplitBtn.disabled = false;

    const teacherVal =
      desiredTeacher && availableTeachers.includes(desiredTeacher)
        ? desiredTeacher
        : availableTeachers.includes(el.splitTeacher.value)
        ? el.splitTeacher.value
        : availableTeachers[0];

    el.splitTeacher.innerHTML = availableTeachers
      .map(
        (t) =>
          `<option value="${esc(t)}" ${t === teacherVal ? "selected" : ""}>${esc(t)}</option>`
      )
      .join("");

    const tAssign = allAssign.filter((a) => a.teacher === el.splitTeacher.value);
    const subjects = Array.from(
      new Set((tAssign.length ? tAssign : allAssign).map((a) => a.subject))
    ).sort();
    const subjectVal =
      desiredSubject !== undefined && subjects.includes(desiredSubject)
        ? desiredSubject
        : subjects.includes(el.splitSubject.value)
        ? el.splitSubject.value
        : subjects[0] || "";

    el.splitSubject.innerHTML = subjects
      .map(
        (s) =>
          `<option value="${esc(s)}" ${s === subjectVal ? "selected" : ""}>${esc(s)}</option>`
      )
      .join("");

    const classes = Array.from(
      new Set(
        allAssign
          .filter(
            (a) =>
              a.teacher === el.splitTeacher.value &&
              a.subject === el.splitSubject.value
          )
          .map((a) => a.classNorm)
          .filter(Boolean)
      )
    ).sort();

    const prevClass =
      desiredClass !== undefined ? desiredClass : el.splitClass.value;
    const validClass = prevClass && classes.includes(prevClass) ? prevClass : "";

    el.splitClass.innerHTML = [
      `<option value="" ${validClass === "" ? "selected" : ""}>Tất cả lớp (${classes.length})</option>`,
      ...classes.map(
        (c) =>
          `<option value="${esc(c)}" ${c === validClass ? "selected" : ""}>${esc(c)}</option>`
      ),
    ].join("");
  }

  function startEditSplit(idx) {
    const rule = state.sessionSplits[idx];
    if (!rule) return;
    if (el.splitsDetails) el.splitsDetails.open = true;
    state.editingSplitIdx = idx;
    setSplitFormError("");
    populateSplitDropdowns(rule.teacher, rule.subject, rule.classNorm || "");
    el.splitMode.value = rule.mode || "last_n";
    el.splitValue.value = formatSplitValueForInput(rule);
    el.splitNote.value = rule.note || "";
    updateSplitFormModeUI();
    renderSettingsPanel();
    el.splitValue.focus();
  }

  function cancelEditSplit() {
    state.editingSplitIdx = null;
    setSplitFormError("");
    el.splitValue.value = "";
    el.splitNote.value = "";
    updateSplitFormModeUI();
    renderSettingsPanel();
  }

  function updateSplitFormModeUI() {
    const isEditing = state.editingSplitIdx !== null;
    el.addSplitBtn.textContent = isEditing ? "Lưu thay đổi" : "Thêm điều kiện";
    el.cancelSplitEditBtn.classList.toggle("hidden", !isEditing);
    el.splitFormWrap.classList.toggle("is-editing-mode", isEditing);
  }

  function renderSettingsPanel() {
    el.settingsPanel.classList.toggle("hidden", !state.settingsOpen);
    el.toggleSettingsBtn.setAttribute("aria-expanded", String(state.settingsOpen));

    const labelTeachers = state.activeTeachers.length
      ? state.activeTeachers.length === rules.teachers.length
        ? "4 GV"
        : state.activeTeachers.join(", ")
      : "0 GV";
    el.settingsCountBadge.textContent = labelTeachers;

    if (el.chkAllowSat) el.chkAllowSat.checked = state.allowSat;
    if (el.chkAllowSun) el.chkAllowSun.checked = state.allowSun;

    const activeColors = getActiveColors();

    if (el.paletteSelect) {
      el.paletteSelect.innerHTML = Object.entries(PALETTES)
        .map(
          ([k, p]) =>
            `<option value="${esc(k)}" ${k === state.paletteKey ? "selected" : ""}>${esc(p.name)}</option>`
        )
        .join("");
    }
    if (el.palettePreview) {
      const previewKeys = [...state.activeTeachers, "AFTER_HOURS", "CONFLICT"];
      el.palettePreview.innerHTML = previewKeys
        .map((k) => {
          const c = activeColors[k] || rules.colors[k];
          if (!c) return "";
          const title = k === "AFTER_HOURS" ? "Ngoài giờ (DS 14A, DS 15A)" : k;
          return `<span class="swatch" style="background:${c.hex};border-color:${c.border || "var(--control-border)"}" title="${esc(title)}"></span>`;
        })
        .join("");
    }

    if (el.checkTeachersGroup) {
      el.checkTeachersGroup.innerHTML = rules.teachers
        .map((t) => {
          const chk = state.activeTeachers.includes(t) ? "checked" : "";
          const c = getTeacherColor(activeColors, t);
          return `
            <label class="check-chip">
              <input type="checkbox" data-role="check-teacher" value="${esc(t)}" ${chk} />
              <span class="swatch" style="background:${c.hex};border-color:${c.border || "var(--control-border)"}"></span>
              <span>${esc(t)}</span>
            </label>
          `;
        })
        .join("");

      el.checkTeachersGroup.querySelectorAll('input[data-role="check-teacher"]').forEach((inp) => {
        inp.addEventListener("change", () => {
          const next = [];
          el.checkTeachersGroup
            .querySelectorAll('input[data-role="check-teacher"]:checked')
            .forEach((c) => next.push(c.value));
          state.activeTeachers = next;
          saveStorage(TEACHERS_STORAGE_KEY, {
            activeTeachers: state.activeTeachers,
            sheetTeachers: state.sheetTeachers,
          });
          recomputeAndRender();
        });
      });
    }

    if (el.sheetTeachersGroup) {
      el.sheetTeachersGroup.innerHTML = rules.teachers
        .map((t) => {
          const chk = state.sheetTeachers.includes(t) ? "checked" : "";
          const c = getTeacherColor(activeColors, t);
          return `
            <label class="check-chip">
              <input type="checkbox" data-role="sheet-teacher" value="${esc(t)}" ${chk} />
              <span class="swatch" style="background:${c.hex};border-color:${c.border || "var(--control-border)"}"></span>
              <span>Lich_${esc(t)}</span>
            </label>
          `;
        })
        .join("");

      el.sheetTeachersGroup.querySelectorAll('input[data-role="sheet-teacher"]').forEach((inp) => {
        inp.addEventListener("change", () => {
          const next = [];
          el.sheetTeachersGroup
            .querySelectorAll('input[data-role="sheet-teacher"]:checked')
            .forEach((c) => next.push(c.value));
          state.sheetTeachers = next;
          saveStorage(TEACHERS_STORAGE_KEY, {
            activeTeachers: state.activeTeachers,
            sheetTeachers: state.sheetTeachers,
          });
        });
      });
    }

    if (
      state.editingSplitIdx !== null &&
      state.sessionSplits[state.editingSplitIdx] &&
      !state.activeTeachers.includes(state.sessionSplits[state.editingSplitIdx].teacher)
    ) {
      state.editingSplitIdx = null;
    }

    const visibleEntries = state.sessionSplits
      .map((rule, idx) => ({ rule, idx }))
      .filter(({ rule }) => state.activeTeachers.includes(rule.teacher));

    const activeVisibleCount = visibleEntries.filter(({ rule }) => rule.enabled !== false).length;
    if (el.splitsCountBadge) {
      el.splitsCountBadge.textContent = `${activeVisibleCount}/${visibleEntries.length}`;
    }
    if (el.splitsTeacherScope) {
      const modeTag = state.useAutoSuggest ? " (đang ưu tiên Gợi ý App)" : "";
      el.splitsTeacherScope.textContent = state.activeTeachers.length
        ? `GV: ${state.activeTeachers.join(", ")}${modeTag}`
        : "Chưa tick GV nào";
    }

    const autoOverrideNote = state.useAutoSuggest
      ? `<div class="auto-override-note">Đang bật <strong>Gợi ý tự động của App</strong>. Tắt công tắc ở tab <strong>Gợi ý set lịch</strong> hoặc bấm <em>Sao chép sang Cài đặt của tôi</em> để dùng danh sách tùy chỉnh bên dưới.</div>`
      : "";

    if (!state.activeTeachers.length) {
      el.splitsList.innerHTML = `${autoOverrideNote}<div class="setting-hint">Hãy tick chọn ít nhất 1 GV ở mục 2.</div>`;
    } else if (!visibleEntries.length) {
      el.splitsList.innerHTML = `${autoOverrideNote}<div class="setting-hint">Chưa có điều kiện phân chia nào cho ${esc(state.activeTeachers.join(", "))}.</div>`;
    } else {
      el.splitsList.innerHTML =
        autoOverrideNote +
        state.activeTeachers
        .map((t) => {
          const tEntries = visibleEntries.filter(({ rule }) => rule.teacher === t);
          if (!tEntries.length) return "";
          const c = getTeacherColor(activeColors, t);
          const groupTitle =
            state.activeTeachers.length > 1
              ? `<div class="split-group-header"><span class="swatch" style="background:${c.hex};border-color:${c.border || "var(--control-border)"}"></span><span>${esc(t)}</span></div>`
              : "";
          const itemsHtml = tEntries
            .map(({ rule, idx }) => {
              const chk = rule.enabled !== false ? "checked" : "";
              const editCls = state.editingSplitIdx === idx ? "is-editing" : "";
              return `
                <div class="split-item ${editCls}">
                  <label>
                    <input type="checkbox" data-split-toggle="${idx}" ${chk} />
                    <span>${esc(describeSplitRule(rule))}</span>
                  </label>
                  <div class="split-item-actions">
                    <button class="btn btn-sm btn-ghost" type="button" data-split-edit="${idx}">Sửa</button>
                    <button class="btn btn-sm btn-ghost btn-ghost-danger" type="button" data-split-del="${idx}">Xóa</button>
                  </div>
                </div>
              `;
            })
            .join("");
          return groupTitle + itemsHtml;
        })
        .join("");

      el.splitsList.querySelectorAll("input[data-split-toggle]").forEach((inp) => {
        inp.addEventListener("change", () => {
          const idx = parseInt(inp.dataset.splitToggle, 10);
          state.sessionSplits[idx].enabled = inp.checked;
          saveStorage(SPLITS_STORAGE_KEY, state.sessionSplits);
          recomputeAndRender();
        });
      });

      el.splitsList.querySelectorAll("button[data-split-edit]").forEach((btn) => {
        btn.addEventListener("click", () => {
          startEditSplit(parseInt(btn.dataset.splitEdit, 10));
        });
      });

      el.splitsList.querySelectorAll("button[data-split-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = parseInt(btn.dataset.splitDel, 10);
          if (state.editingSplitIdx === idx) state.editingSplitIdx = null;
          else if (state.editingSplitIdx !== null && state.editingSplitIdx > idx) {
            state.editingSplitIdx -= 1;
          }
          state.sessionSplits.splice(idx, 1);
          saveStorage(SPLITS_STORAGE_KEY, state.sessionSplits);
          updateSplitFormModeUI();
          recomputeAndRender();
          showToast("Đã xóa điều kiện phân chia lớp.");
        });
      });
    }

    if (state.editingSplitIdx === null) {
      populateSplitDropdowns();
    }
    updateSplitFormModeUI();
  }

  function renderMetaAndWarnings() {
    if (!state.data) {
      el.metaLine.textContent = "Chưa có dữ liệu";
      if (el.demoModeBadge) el.demoModeBadge.classList.add("hidden");
      el.warningBanner.classList.add("hidden");
      return;
    }
    const isDemo = Boolean(state.baseData && state.baseData.isDemo);
    if (el.demoModeBadge) el.demoModeBadge.classList.toggle("hidden", !isDemo);
    const src = state.data.sourceFiles || {};
    el.metaLine.textContent = `${src.lichGoc || ""} (cập nhật ${state.data.generatedAt})`;

    if (!state.warningDismissed && state.data.warnings && state.data.warnings.length) {
      el.warningText.innerHTML = state.data.warnings.map((w) => `<span>${esc(w)}</span>`).join(" ");
      el.warningBanner.classList.remove("hidden");
    } else {
      el.warningBanner.classList.add("hidden");
    }
  }

  function renderWorkspaceBar() {
    const totals = state.data ? state.data.teacherTotals : [];
    const totalConflicts = state.data ? state.data.conflicts.length : 0;
    el.conflictTabCount.textContent = String(totalConflicts);
    el.conflictTabCount.classList.toggle("zero", totalConflicts === 0);
    if (el.suggestModeBadge) {
      const anySuggestOn = state.useAutoSuggest || state.useTeacherSwap;
      el.suggestModeBadge.classList.toggle("hidden", !anySuggestOn);
      el.suggestModeBadge.textContent =
        state.useTeacherSwap && state.useAutoSuggest
          ? "Đổi+Set"
          : state.useTeacherSwap
          ? "Đổi GV"
          : "Bật";
    }
    if (el.exportModeSelect) {
      el.exportModeSelect.value = state.exportMode;
    }

    const activeColors = getActiveColors();
    if (!totals.length) {
      el.metricStrip.innerHTML = `<span class="meta-subtle">Chưa chọn GV</span>`;
    } else if (totals.length === 1) {
      const tt = totals[0];
      const c = getTeacherColor(activeColors, tt.teacher);
      const ttcdTi =
        state.data &&
        state.data.ttcdSummary &&
        state.data.ttcdSummary.byTeacher &&
        state.data.ttcdSummary.byTeacher.find((x) => x.teacher === tt.teacher);
      const ttcdQuick =
        IS_SINGLE_TEACHER && ttcdTi && ttcdTi.totalWeeks
          ? `<span>TTCĐ <strong>${ttcdTi.totalOverlapWeekdaySessions}b</strong> (T2S: <strong>${ttcdTi.totalMonAmSessions}</strong>, T6C: <strong>${ttcdTi.totalFriPmSessions}</strong>)</span>`
          : `<span>Ngoài lịch <strong>${tt.nonScheduledHours}g</strong></span>`;
      const tagHtml = IS_SINGLE_TEACHER
        ? ""
        : `<span class="teacher-tag" style="background:${c.hex};color:${c.fontHex};border-color:${c.border || "var(--control-border)"}">${esc(tt.teacher)}</span>`;
      el.metricStrip.innerHTML = `
        <div class="metric-inline-summary">
          ${tagHtml}
          <span>Định mức <strong>${tt.quotaScheduled}t</strong></span>
          <span>Khung lịch <strong>${tt.actualScheduled}t</strong></span>
          ${ttcdQuick}
          <span>Trùng <strong class="${tt.conflictCount ? "num-danger" : ""}">${tt.conflictCount} ca</strong></span>
        </div>
      `;
    } else {
      const allActive = state.selectedTeacher === "ALL" ? "active" : "";
      const pills = [
        `<button class="metric-pill ${allActive}" type="button" data-teacher="ALL">Tất cả (${totals.length})</button>`,
      ];
      for (const tt of totals) {
        const c = getTeacherColor(activeColors, tt.teacher);
        const act = state.selectedTeacher === tt.teacher ? "active" : "";
        const cfTxt = tt.conflictCount ? `, ${tt.conflictCount} trùng` : "";
        pills.push(`
          <button class="metric-pill ${act}" type="button" data-teacher="${esc(tt.teacher)}">
            <span class="swatch" style="background:${c.hex};border-color:${c.border || "var(--control-border)"}"></span>
            <span>${esc(tt.teacher)}: ${tt.quotaScheduled}t${cfTxt}</span>
          </button>
        `);
      }
      el.metricStrip.innerHTML = pills.join("");
      el.metricStrip.querySelectorAll(".metric-pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.selectedTeacher = btn.dataset.teacher;
          renderWorkspaceBar();
          renderActiveViews();
        });
      });
    }

    const ttcdWeeksSet = getVisibleTtcdWeeksSet();
    const weeks = state.data ? state.data.weeks : [];
    const rangeLabel = weeks.length ? ` (${weeks[0]}-${weeks[weeks.length - 1]})` : "";
    const options = [`<option value="ALL">Tất cả tuần${esc(rangeLabel)}</option>`];
    weeks.forEach((w) => {
      const sel = String(state.selectedWeek) === String(w) ? "selected" : "";
      const tag = ttcdWeeksSet.has(w) ? " (TTCĐ)" : "";
      options.push(`<option value="${esc(w)}" ${sel}>Tuần ${esc(w)}${esc(tag)}</option>`);
    });
    el.weekSelect.innerHTML = options.join("");
  }

  function getVisibleTtcdTeachers() {
    if (!state.data || !state.data.ttcdSummary || !state.data.ttcdSummary.byTeacher) return [];
    return state.data.ttcdSummary.byTeacher.filter(
      (ti) =>
        ti.weeks &&
        ti.weeks.length > 0 &&
        (state.selectedTeacher === "ALL" || ti.teacher === state.selectedTeacher)
    );
  }

  function getVisibleTtcdWeeksSet() {
    const set = new Set();
    for (const ti of getVisibleTtcdTeachers()) {
      for (const w of ti.weeks || []) set.add(w);
    }
    return set;
  }

  function renderTtcdNoticeHtml() {
    const list = getVisibleTtcdTeachers();
    if (!list.length) return "";
    const srcFile =
      (state.data.ttcdSummary && state.data.ttcdSummary.sourceFile) || "03-KHDT-2026-2027.xlsx";

    if (state.selectedWeek !== "ALL") {
      const w = parseInt(state.selectedWeek, 10);
      const hits = [];
      for (const ti of list) {
        const wr = (ti.byWeek || []).find((x) => x.week === w);
        if (wr) hits.push({ teacher: ti.teacher, wr });
      }
      if (!hits.length) return "";

      const lines = hits
        .map(({ teacher, wr }) => {
          const dtPart = wr.dateRange ? ` (${wr.dateRange})` : "";
          const clsSite = [
            wr.classes && wr.classes.length ? wr.classes.join(", ") : "",
            wr.sites && wr.sites.length ? wr.sites.join(", ") : "",
          ]
            .filter(Boolean)
            .join(", ");
          const clsTxt = clsSite ? ` [${clsSite}]` : "";
          const slotsTxt =
            wr.overlapSlotLabels && wr.overlapSlotLabels.length
              ? `: ${wr.overlapSlotLabels.join(", ")}`
              : "";
          const batchTags = [];
          if (wr.isBatchStart) batchTags.push("Đầu đợt TTCĐ: dẫn SV đi cơ sở");
          if (wr.isBatchEnd) batchTags.push("Cuối đợt TTCĐ: tổng kết/lượng giá cơ sở");
          const batchTag = batchTags.length ? ` (${batchTags.join("; ")})` : "";
          return `
            <div class="ttcd-hit-line">
              <strong>${esc(teacher)}</strong>: Tuần ${esc(w)}${esc(dtPart)} đi TTCĐ${esc(batchTag)}${esc(clsTxt)} ⟶
              <strong>trùng ${esc(wr.overlapWeekdaySessions)} buổi T2-T6 Sáng/Chiều</strong>${esc(slotsTxt)}.
            </div>
          `;
        })
        .join("");

      return `
        <div class="ttcd-notice is-week-hit" role="note" aria-label="Cảnh báo tham khảo tuần TTCĐ">
          <div class="ttcd-notice-head">
            <span class="ttcd-badge">Tham khảo TTCĐ (${esc(srcFile)})</span>
            <span class="ttcd-note-tag">Không tính vào điều kiện lịch trùng</span>
          </div>
          ${lines}
        </div>
      `;
    }

    const summaryParts = list.map((ti) => {
      const wkCompact = formatWeeksCompact(ti.weeks);
      return `<strong>${esc(ti.teacher)}</strong>: ${esc(ti.totalWeeks)} tuần (${esc(wkCompact)}), trùng <strong>${esc(ti.totalOverlapWeekdaySessions)} buổi</strong> T2-T6 S/C`;
    });

    const detailRows = list
      .flatMap((ti) =>
        (ti.byWeek || []).map(
          (wr) => `
            <tr>
              <td><strong>${esc(ti.teacher)}</strong></td>
              <td class="num">Tuần ${esc(wr.week)}</td>
              <td>${esc(wr.dateRange || "-")}</td>
              <td>${esc((wr.classes || []).join(", ") || "-")}</td>
              <td>${esc((wr.sites || []).join(", ") || "-")}</td>
              <td class="num"><strong>${esc(wr.overlapWeekdaySessions)}</strong></td>
              <td>${esc((wr.overlapSlotLabels || []).join(", ") || "Không trùng T2-T6")}</td>
            </tr>
          `
        )
      )
      .join("");

    return `
      <details class="ttcd-notice">
        <summary class="ttcd-summary">
          <span class="ttcd-summary-main">
            <span class="ttcd-badge">Tham khảo TTCĐ</span>
            <span>${summaryParts.join(" | ")}</span>
          </span>
          <span class="ttcd-note-tag">Xem theo tuần (không tính lịch trùng)</span>
        </summary>
        <div class="ttcd-detail-wrap">
          <table class="ttcd-mini-table">
            <thead>
              <tr>
                <th>GV</th>
                <th class="num">Tuần</th>
                <th>Thời gian</th>
                <th>Lớp TTCĐ</th>
                <th>Cơ sở thực tập</th>
                <th class="num">Buổi trùng T2-T6</th>
                <th>Chi tiết buổi trùng Lịch giảng</th>
              </tr>
            </thead>
            <tbody>${detailRows}</tbody>
          </table>
        </div>
      </details>
    `;
  }

  function renderKhdtAdvisoryHtml() {
    const adv = state.data && state.data.khdtAdvisory;
    if (!adv || !adv.totalSessions || !(adv.byTeacher || []).length) return "";
    const list =
      state.selectedTeacher === "ALL"
        ? adv.byTeacher
        : adv.byTeacher.filter((x) => x.teacher === state.selectedTeacher);
    if (!list.length) return "";

    const rowsHtml = list
      .flatMap((ti) =>
        (ti.items || []).map(
          (it) => `
            <tr>
              <td><strong>${esc(ti.teacher)}</strong></td>
              <td>${esc(it.classNorm)}</td>
              <td>${esc(it.subject)}</td>
              <td>${esc(it.eventLabel)}</td>
              <td>${esc(formatWeeksCompact(it.weeks))}</td>
              <td class="num"><strong>${esc(it.sessionCount)}</strong></td>
            </tr>
          `
        )
      )
      .join("");

    const summaryTxt = list
      .map((ti) => `<strong>${esc(ti.teacher)}</strong>: ${esc(ti.totalSessions)} buổi trùng thực tập BV/GDQP`)
      .join(" | ");

    return `
      <details class="ttcd-notice">
        <summary class="ttcd-summary">
          <span class="ttcd-summary-main">
            <span class="ttcd-badge">Tham khảo KHDT (ĐD 20 / HS 14)</span>
            <span>${summaryTxt}</span>
          </span>
          <span class="ttcd-note-tag">Chỉ tham khảo (không chặn tự động)</span>
        </summary>
        <div class="ttcd-detail-wrap">
          <table class="ttcd-mini-table">
            <thead>
              <tr>
                <th>GV</th>
                <th>Lớp</th>
                <th>Môn học</th>
                <th>Lịch KHDT (PĐT)</th>
                <th>Tuần trùng</th>
                <th class="num">Số buổi</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </details>
    `;
  }

  function stepWeek(delta) {
    if (!state.data || !state.data.weeks.length) return;
    const cycle = ["ALL", ...state.data.weeks.map(String)];
    const curIdx = Math.max(0, cycle.indexOf(String(state.selectedWeek)));
    const nextIdx = (curIdx + delta + cycle.length) % cycle.length;
    state.selectedWeek = cycle[nextIdx];
    el.weekSelect.value = state.selectedWeek;
    if (IS_SINGLE_TEACHER && state.activeTab === "suggest" && state.selectedWeek !== "ALL") {
      switchTab("grid");
    }
    renderActiveViews(["grid", "conflicts"]);
    announce(state.selectedWeek === "ALL" ? "Đang xem tất cả tuần" : `Đang xem Tuần ${state.selectedWeek}`);
  }

  function matchesFilters(block) {
    if (state.selectedTeacher !== "ALL" && block.teacher !== state.selectedTeacher) return false;
    if (state.selectedWeek !== "ALL") {
      const w = parseInt(state.selectedWeek, 10);
      if (!block.weeks.includes(w)) return false;
    }
    return true;
  }

  function formatWeeksCompact(weeks) {
    if (!weeks.length) return "";
    const parts = [];
    let s = weeks[0];
    let p = weeks[0];
    for (let i = 1; i < weeks.length; i++) {
      if (weeks[i] === p + 1) {
        p = weeks[i];
      } else {
        parts.push(s === p ? `${s}` : `${s}-${p}`);
        s = p = weeks[i];
      }
    }
    parts.push(s === p ? `${s}` : `${s}-${p}`);
    return `W${parts.join(",")}`;
  }

  function renderSessionCardHtml(b, activeColors, singleTeacher) {
    const isWeekConflict =
      state.selectedWeek !== "ALL"
        ? state.data.conflicts.some(
            (cf) =>
              cf.week === parseInt(state.selectedWeek, 10) &&
              cf.items.some((it) => it.id === b.id)
          )
        : b.isConflict;
    const isAh = window.HK2Engine.isAfterHoursClass(b.classNorm, rules);
    const c = isWeekConflict
      ? activeColors.CONFLICT
      : isAh && activeColors.AFTER_HOURS
      ? activeColors.AFTER_HOURS
      : getTeacherColor(activeColors, b.teacher);
    const borderCol = c.border || "var(--control-border)";
    const style = `background:${c.hex};color:${c.fontHex};border-color:${borderCol};`;
    const grp = b.localGroup ? ` ${b.localGroup}` : "";
    const headLbl = singleTeacher
      ? `${b.classNorm}${grp}`
      : `${b.teacher}: ${b.classNorm}${grp}`;
    const swapTag = b.swappedFrom ? `đổi từ ${b.swappedFrom}` : "";
    const ahNote = isAh ? "Ngoài giờ" : "";
    const notes = [swapTag, ahNote, b.weekNote, b.splitNote].filter(Boolean).join(", ");
    const noteTxt = notes ? ` (${notes})` : "";

    if (isWeekConflict) {
      const targetWeek =
        state.selectedWeek !== "ALL"
          ? parseInt(state.selectedWeek, 10)
          : (state.data.conflicts.find((cf) => cf.items.some((it) => it.id === b.id)) || {}).week || "";
      const jumpKey = `${b.teacher}|${targetWeek}|${b.thu}|${b.buoi}`;
      return `
        <button type="button" class="session-card conflict" style="${style}" data-jump-conflict="${esc(jumpKey)}" aria-label="Xem đề xuất xử lý ca trùng ${esc(headLbl)}">
          <div class="s-top">
            <span>${esc(headLbl)}</span>
            <span>TRÙNG</span>
          </div>
          <div class="s-sub">${esc(b.subject)}</div>
          <div class="s-meta">${esc(formatWeeksCompact(b.weeks))}${esc(noteTxt)}</div>
          <div class="s-action-hint">Xem đề xuất đổi lịch</div>
        </button>
      `;
    }

    return `
      <div class="session-card${isAh ? " is-after-hours" : ""}" style="${style}">
        <div class="s-top">
          <span>${esc(headLbl)}${isAh ? ' <span class="s-ah-tag">Ngoài giờ</span>' : ""}</span>
          <span>${esc(b.periodsPerWeek)}t</span>
        </div>
        <div class="s-sub">${esc(b.subject)}</div>
        <div class="s-meta">${esc(formatWeeksCompact(b.weeks))}${esc(noteTxt)}</div>
      </div>
    `;
  }

  function renderGrid() {
    if (!state.data || !state.activeTeachers.length) {
      el.tabGrid.innerHTML = `
        <div class="empty-state">
          <span>Chưa chọn giảng viên nào để hiển thị lịch.</span>
          <button class="btn btn-primary btn-sm" type="button" data-open-settings="1">Mở Cài đặt để chọn GV</button>
        </div>
      `;
      wireEmptyActions(el.tabGrid);
      return;
    }
    const thuList = window.HK2Engine.THU_ORDER;
    const buoiList = ["SÁNG", "CHIỀU", "TỐI"];
    const blocks = state.data.blocks.filter(matchesFilters);

    if (!blocks.length) {
      el.tabGrid.innerHTML = `
        <div class="empty-state">
          <span>Không có lịch giảng trong tuần đang chọn.</span>
          <button class="btn btn-sm" type="button" data-reset-week="1">Xem tất cả tuần</button>
        </div>
      `;
      wireEmptyActions(el.tabGrid);
      return;
    }

    const singleTeacher = state.activeTeachers.length === 1;
    const activeColors = getActiveColors();
    const headerCells = thuList
      .map((t) => `<th>${window.HK2Engine.formatDayLabel(t)}</th>`)
      .join("");

    const rowsHtml = buoiList
      .map((buoi) => {
        const rowClass =
          buoi === "CHIỀU" ? "row-chieu" : buoi === "TỐI" ? "row-toi" : "row-sang";
        const tds = thuList
          .map((thu) => {
            const cellBlocks = blocks.filter((b) => b.thu === thu && b.buoi === buoi);
            if (!cellBlocks.length) return `<td class="slot-cell"></td>`;
            const cards = cellBlocks
              .map((b) => renderSessionCardHtml(b, activeColors, singleTeacher))
              .join("");
            return `<td class="slot-cell">${cards}</td>`;
          })
          .join("");
        return `<tr class="${rowClass}"><td class="buoi-cell">${buoi}</td>${tds}</tr>`;
      })
      .join("");

    const mobileDays = thuList
      .map((thu) => {
        const dayBlocks = blocks.filter((b) => b.thu === thu);
        if (!dayBlocks.length) return "";
        const buoiSections = buoiList
          .map((buoi) => {
            const cellBlocks = dayBlocks.filter((b) => b.buoi === buoi);
            if (!cellBlocks.length) return "";
            const rowClass =
              buoi === "CHIỀU" ? "row-chieu" : buoi === "TỐI" ? "row-toi" : "row-sang";
            const cards = cellBlocks
              .map((b) => renderSessionCardHtml(b, activeColors, singleTeacher))
              .join("");
            return `
              <div class="agenda-buoi ${rowClass}">
                <div class="agenda-buoi-label">${buoi}</div>
                ${cards}
              </div>
            `;
          })
          .join("");
        return `
          <div class="agenda-day">
            <div class="agenda-day-head">${window.HK2Engine.formatDayLabel(thu)}</div>
            ${buoiSections}
          </div>
        `;
      })
      .filter(Boolean)
      .join("");

    const ttcdNotice = renderTtcdNoticeHtml();
    const khdtAdvisoryNotice = renderKhdtAdvisoryHtml();
    const preTtcdWarn = renderPreTtcdBannerHtml(true);
    el.tabGrid.innerHTML = `
      ${preTtcdWarn}
      ${ttcdNotice}
      ${khdtAdvisoryNotice}
      <table class="grid-table">
        <thead><tr><th>Buổi</th>${headerCells}</tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="mobile-agenda">${mobileDays}</div>
    `;

    el.tabGrid.querySelectorAll("[data-jump-conflict]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.jumpConflict;
        state.highlightConflictKey = key;
        switchTab("conflicts");
        renderConflicts();
        const targetRow = el.tabConflicts.querySelector(`[data-conflict-key="${CSS.escape(key)}"]`);
        if (targetRow) {
          targetRow.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    });
  }

  function exportCsv() {
    if (!state.data) return;
    const header = ["GV", "Môn", "Lớp", "LT", "TH", "Định mức", "Khung Lịch gốc", "Chênh lệch", "Trạng thái"];
    const lines = [header.map(csvCell).join(",")];
    for (const a of state.data.assignments) {
      const row = [
        csvCell(a.teacher),
        csvCell(a.subject),
        csvCell(a.classNorm || a.classRaw),
        Number(a.lt) || 0,
        Number(a.th) || 0,
        Number(a.total) || 0,
        Number(a.actualPeriods) || 0,
        Number(a.diff) || 0,
        csvCell(a.status),
      ];
      lines.push(row.join(","));
    }
    const ts = window.HK2Engine.formatTimestamp(new Date());
    const bom = new Uint8Array([0xef, 0xbb, 0xbf]);
    downloadBlob(
      new Blob([bom, lines.join("\r\n")], { type: "text/csv;charset=utf-8;" }),
      `ThongKe_HK2_${ts}.csv`
    );
    showToast(`Đã tải xuống ThongKe_HK2_${ts}.csv`);
  }

  function shortSubjectName(subject) {
    if (subject === "CSSK cộng đồng") return "CSSKCĐ";
    if (subject === "Thực hành NCKH") return "TH NCKH";
    if (/khoa học tự nhiên/i.test(subject || "")) return "KHTN (Toán-Lý-Hóa-Sinh)";
    return subject || "";
  }

  function cohortOrderRank(classNorm) {
    const s = String(classNorm || "").trim();
    if (/^ĐD\s*19(?!\d)/i.test(s)) return 0;
    if (/^HS\s*13(?!\d)/i.test(s)) return 1;
    if (/^DS\s*14(?!\d)/i.test(s)) return 2;
    if (/^DS\s*15(?!\d)/i.test(s)) return 3;
    if (/^ĐD\s*21(?!\d)/i.test(s)) return 4;
    return 10;
  }

  function formatBuoiDayText(thu, buoi) {
    const bUp = String(buoi || "").toUpperCase();
    const buoiLabel = bUp === "SÁNG" ? "Sáng" : bUp === "CHIỀU" ? "Chiều" : bUp === "TỐI" ? "Tối" : buoi;
    const tUp = String(thu || "").toUpperCase();
    const thuLabel = tUp === "CN" ? "CN" : `T${tUp}`;
    return `${buoiLabel} ${thuLabel}`;
  }

  function formatWeeksCompactSpaced(weeks) {
    if (!weeks || !weeks.length) return "";
    const uniq = Array.from(new Set(weeks)).sort((a, b) => a - b);
    const parts = [];
    let s = uniq[0];
    let p = uniq[0];
    for (let i = 1; i < uniq.length; i++) {
      if (uniq[i] === p + 1) {
        p = uniq[i];
      } else {
        parts.push(s === p ? `${s}` : `${s}-${p}`);
        s = p = uniq[i];
      }
    }
    parts.push(s === p ? `${s}` : `${s}-${p}`);
    return `W${parts.join(", ")}`;
  }

  function buildScheduleTextSummary() {
    if (!state.data || !Array.isArray(state.data.assignments)) {
      return { text: "", classCount: 0 };
    }
    const thuOrd = ["2", "3", "4", "5", "6", "7", "CN"];
    const buoiOrd = ["SÁNG", "CHIỀU", "TỐI"];
    const assigns = state.data.assignments.filter(
      (a) => state.selectedTeacher === "ALL" || a.teacher === state.selectedTeacher
    );
    if (!assigns.length) return { text: "", classCount: 0 };

    const blocksByKey = new Map();
    for (const b of state.data.blocks || []) {
      const k = `${b.teacher}|${b.subject}|${b.classNorm}`;
      if (!blocksByKey.has(k)) blocksByKey.set(k, []);
      blocksByKey.get(k).push(b);
    }

    const byTeacher = new Map();
    for (const a of assigns) {
      if (!byTeacher.has(a.teacher)) byTeacher.set(a.teacher, []);
      byTeacher.get(a.teacher).push(a);
    }

    const teacherOrder = (rules.teachers || []).filter((t) => byTeacher.has(t));
    for (const t of byTeacher.keys()) {
      if (!teacherOrder.includes(t)) teacherOrder.push(t);
    }

    const sections = [];
    for (const t of teacherOrder) {
      const list = byTeacher.get(t).slice().sort(
        (a, b) =>
          cohortOrderRank(a.classNorm) - cohortOrderRank(b.classNorm) ||
          String(a.classNorm || "").localeCompare(String(b.classNorm || ""), "vi", {
            numeric: true,
          }) ||
          String(a.subject || "").localeCompare(String(b.subject || ""), "vi")
      );

      const lines = [];
      if (teacherOrder.length > 1) {
        lines.push(`=== GV ${t} ===`);
      }

      list.forEach((a, idx) => {
        const cls = a.classNorm || a.classRaw || "";
        const subShort = shortSubjectName(a.subject);
        const blks = blocksByKey.get(`${a.teacher}|${a.subject}|${a.classNorm}`) || [];
        const sessMap = new Map();
        for (const b of blks) {
          for (const w of b.weeks || []) {
            const sk = `${w}|${b.thu}|${b.buoi}`;
            if (!sessMap.has(sk)) {
              sessMap.set(sk, { w, thu: b.thu, buoi: b.buoi, ppw: b.periodsPerWeek || 0 });
            }
          }
        }
        const sessions = Array.from(sessMap.values());
        const sessCnt = sessions.length;
        const isAfterHours = window.HK2Engine.isAfterHoursClass(a.classNorm, rules);
        let paren;
        if (isAfterHours) {
          const nightCnt = sessions.filter((s) => String(s.buoi).toUpperCase() === "TỐI").length;
          const dayCnt = sessCnt - nightCnt;
          paren = `(${a.total}h=${sessCnt} buổi: ${nightCnt} tối 3h + ${dayCnt} ngày 4h)`;
        } else {
          paren = `(${a.total}h=${sessCnt} buổi)`;
        }

        const byWeek = new Map();
        for (const s of sessions) {
          if (!byWeek.has(s.w)) byWeek.set(s.w, []);
          byWeek.get(s.w).push(s);
        }

        const phasesMap = new Map();
        const sortedWeeks = Array.from(byWeek.keys()).sort((x, y) => x - y);
        for (const w of sortedWeeks) {
          const wSess = byWeek.get(w).slice().sort(
            (x, y) =>
              thuOrd.indexOf(String(x.thu).toUpperCase()) -
                thuOrd.indexOf(String(y.thu).toUpperCase()) ||
              buoiOrd.indexOf(String(x.buoi).toUpperCase()) -
                buoiOrd.indexOf(String(y.buoi).toUpperCase())
          );
          const sig = wSess.map((s) => formatBuoiDayText(s.thu, s.buoi)).join(", ");
          if (!phasesMap.has(sig)) phasesMap.set(sig, []);
          phasesMap.get(sig).push(w);
        }

        const phases = Array.from(phasesMap.entries())
          .map(([sig, wks]) => ({
            sig,
            wks,
            minW: Math.min(...wks),
            wkLabel: formatWeeksCompactSpaced(wks),
          }))
          .sort((x, y) => x.minW - y.minW);

        const prefix = `${idx + 1}. ${cls} - ${subShort} ${paren}`;
        if (!phases.length) {
          lines.push(`${prefix}: Chưa có lịch`);
        } else if (phases.length === 1) {
          lines.push(`${prefix}: ${phases[0].wkLabel}: ${phases[0].sig}`);
        } else {
          lines.push(`${prefix}:`);
          for (const ph of phases) {
            lines.push(`   ${ph.wkLabel}: ${ph.sig}`);
          }
        }
      });

      sections.push(lines.join("\n"));
    }

    return { text: sections.join("\n\n"), classCount: assigns.length };
  }

  function renderScheduleTextSummaryHtml() {
    const { text, classCount } = buildScheduleTextSummary();
    if (!classCount || !text) return "";
    const modeTag = state.useAutoSuggest ? "Gợi ý App" : "Cài đặt thủ công";
    return `
      <section class="text-summary-card" aria-label="Thống kê lịch giảng dạng text">
        <div class="text-summary-head">
          <div class="text-summary-title-wrap">
            <h3 class="text-summary-title">Thống kê lịch giảng (dạng text)</h3>
            <span class="status-tag status-neutral">${esc(modeTag)} · ${classCount} lớp</span>
          </div>
          <button class="btn btn-sm" type="button" data-copy-text-summary="1">Sao chép text</button>
        </div>
        <pre class="text-summary-pre">${esc(text)}</pre>
      </section>
    `;
  }

  function bindScheduleTextCopy(container) {
    if (!container) return;
    container.querySelectorAll("[data-copy-text-summary]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const { text } = buildScheduleTextSummary();
        if (!text) return;
        const ok = await copyTextWithFallback(text);
        if (ok) {
          showToast("Đã sao chép danh sách lịch giảng dạng text.");
        } else {
          showError("Không truy cập được clipboard trình duyệt. Vui lòng bôi đen khung text để copy.");
        }
      });
    });
  }

  function renderStats() {
    if (!state.data || !state.activeTeachers.length) {
      el.tabStats.innerHTML = `
        <div class="empty-state">
          <span>Chưa chọn giảng viên để thống kê.</span>
          <button class="btn btn-primary btn-sm" type="button" data-open-settings="1">Mở Cài đặt để chọn GV</button>
        </div>
      `;
      wireEmptyActions(el.tabStats);
      return;
    }
    const rows = state.data.assignments.filter(
      (a) => state.selectedTeacher === "ALL" || a.teacher === state.selectedTeacher
    );

    const activeColors = getActiveColors();
    const tbody = rows
      .map((a) => {
        const c = getTeacherColor(activeColors, a.teacher);
        let stClass = "status-ok";
        if (a.status === "Chưa có trên Lịch gốc") stClass = "status-err";
        else if (a.status === "Thiếu" || a.status === "Dư") stClass = "status-warn";
        return `
          <tr>
            ${IS_SINGLE_TEACHER ? "" : `<td data-label="GV"><span class="teacher-tag" style="background:${c.hex};color:${c.fontHex};border-color:${c.border || "var(--control-border)"}">${esc(a.teacher)}</span></td>`}
            <td data-label="Môn học">${esc(a.subject)}</td>
            <td data-label="Lớp"><strong>${esc(a.classNorm || a.classRaw)}</strong>${a.swappedFrom ? ` <span class="meta-subtle">(từ ${esc(a.swappedFrom)})</span>` : ""}</td>
            <td data-label="LT" class="num">${esc(a.lt)}</td>
            <td data-label="TH" class="num">${esc(a.th)}</td>
            <td data-label="Định mức" class="num"><strong>${esc(a.total)}</strong></td>
            <td data-label="Khung lịch" class="num">${esc(a.actualPeriods)}</td>
            <td data-label="Chênh lệch" class="num">${esc(a.diff > 0 ? "+" + a.diff : a.diff)}</td>
            <td data-label="Trạng thái"><span class="status-tag ${stClass}">${esc(a.status)}</span></td>
          </tr>
        `;
      })
      .join("");

    const nonFiltered = (state.data.nonScheduleItems || []).filter(
      (x) => state.selectedTeacher === "ALL" || x.teacher === state.selectedTeacher
    );
    const statsColSpan = IS_SINGLE_TEACHER ? 8 : 9;
    const nonSection = nonFiltered.length
      ? `<tr class="section-divider-row"><td colspan="${statsColSpan}">Mục ngoài lưới phòng học (không check lịch)</td></tr>` +
        nonFiltered
          .map((x) => {
            const c = getTeacherColor(activeColors, x.teacher);
            return `
              <tr>
                ${IS_SINGLE_TEACHER ? "" : `<td data-label="GV"><span class="teacher-tag" style="background:${c.hex};color:${c.fontHex};border-color:${c.border || "var(--control-border)"}">${esc(x.teacher)}</span></td>`}
                <td data-label="Môn học">${esc(x.subject)}</td>
                <td data-label="Lớp">${esc(x.classNorm || x.classRaw || "-")}</td>
                <td data-label="LT" class="num">-</td>
                <td data-label="TH" class="num">-</td>
                <td data-label="Định mức" class="num"><strong>${esc(x.total)}</strong></td>
                <td data-label="Khung lịch" class="num">-</td>
                <td data-label="Chênh lệch" class="num">-</td>
                <td data-label="Trạng thái"><span class="status-tag status-neutral">Ngoài lịch</span></td>
              </tr>
            `;
          })
          .join("")
      : "";

    el.tabStats.innerHTML = `
      <div class="pane-subbar">
        <span>Tổng cộng <strong>${rows.length}</strong> lớp học phần trên lịch và <strong>${nonFiltered.length}</strong> mục ngoài lịch.</span>
        <button id="exportCsvBtn" class="btn btn-sm" type="button">Xuất bảng CSV (UTF-8)</button>
      </div>
      <table class="responsive-table">
        <thead>
          <tr>
            ${IS_SINGLE_TEACHER ? "" : "<th>GV</th>"}
            <th>Môn học</th>
            <th>Lớp</th>
            <th class="num">LT</th>
            <th class="num">TH</th>
            <th class="num">Định mức</th>
            <th class="num">Khung lịch</th>
            <th class="num">Chênh lệch</th>
            <th>Trạng thái</th>
          </tr>
        </thead>
        <tbody>${tbody}${nonSection}</tbody>
      </table>
      ${renderScheduleTextSummaryHtml()}
    `;

    const csvBtn = document.getElementById("exportCsvBtn");
    if (csvBtn) csvBtn.addEventListener("click", exportCsv);
    bindScheduleTextCopy(el.tabStats);
  }

  function renderConflicts() {
    if (!state.data || !state.activeTeachers.length) {
      el.tabConflicts.innerHTML = `
        <div class="empty-state">
          <span>Chưa chọn giảng viên để kiểm tra xung đột.</span>
          <button class="btn btn-primary btn-sm" type="button" data-open-settings="1">Mở Cài đặt để chọn GV</button>
        </div>
      `;
      wireEmptyActions(el.tabConflicts);
      return;
    }
    const list = state.data.conflicts.filter((cf) => {
      if (state.selectedTeacher !== "ALL" && cf.teacher !== state.selectedTeacher) return false;
      if (state.selectedWeek !== "ALL" && cf.week !== parseInt(state.selectedWeek, 10)) return false;
      return true;
    });

    const resolvedCnt = list.filter((c) => c.proposalStatus === "resolved").length;
    const partialCnt = list.filter((c) => c.proposalStatus === "partial").length;
    const infeasibleCnt = list.filter((c) => c.proposalStatus === "infeasible").length;

    const barHtml = `
      <div class="pane-subbar">
        <div class="conflicts-stats">
          <span><strong>${list.length}</strong> ca trùng</span>
          <span class="status-tag status-ok">Đã đề xuất: ${resolvedCnt}</span>
          ${partialCnt ? `<span class="status-tag status-warn">Giải quyết 1 phần: ${partialCnt}</span>` : ""}
          <span class="status-tag ${infeasibleCnt ? "status-err" : "status-ok"}">Không khả thi: ${infeasibleCnt}</span>
        </div>
        <div class="chip-group">
          <label class="check-chip">
            <input type="checkbox" data-quick-swap="sat" ${state.allowSat ? "checked" : ""} />
            <span>Cho phép T7</span>
          </label>
          <label class="check-chip">
            <input type="checkbox" data-quick-swap="sun" ${state.allowSun ? "checked" : ""} />
            <span>Cho phép CN</span>
          </label>
        </div>
      </div>
    `;

    const ttcdNotice = renderTtcdNoticeHtml();
    if (!list.length) {
      el.tabConflicts.innerHTML = `${ttcdNotice}${barHtml}<div class="empty-state"><span>Không có ca trùng lịch theo bộ lọc hiện tại.</span></div>`;
    } else {
      const activeColors = getActiveColors();
      const tbody = list
        .map((cf) => {
          const c = getTeacherColor(activeColors, cf.teacher);
          const timeLbl =
            cf.timeLabel || `${window.HK2Engine.formatDayLabel(cf.thu)} ${cf.buoi}`;
          const slotsLbl =
            cf.slotsText || window.HK2Engine.formatSlotsCompact(cf.slots);
          const sugg = cf.suggestions.length
            ? cf.suggestions.map((s) => `<div>${esc(s)}</div>`).join("")
            : `<span class="meta-subtle">Không có slot trống</span>`;
          const propCls =
            cf.proposalStatus === "resolved"
              ? "proposal-ok"
              : cf.proposalStatus === "partial"
              ? "proposal-partial"
              : "proposal-err";
          const cfKey = `${cf.teacher}|${cf.week}|${cf.thu}|${cf.buoi}`;
          const rowClasses = [];
          if (cf.proposalStatus === "infeasible") rowClasses.push("row-infeasible");
          if (state.highlightConflictKey === cfKey) rowClasses.push("row-highlight");
          return `
            <tr class="${rowClasses.join(" ")}" data-conflict-key="${esc(cfKey)}">
              ${IS_SINGLE_TEACHER ? "" : `<td data-label="GV"><span class="teacher-tag" style="background:${c.hex};color:${c.fontHex};border-color:${c.border || "var(--control-border)"}">${esc(cf.teacher)}</span></td>`}
              <td data-label="Tuần" class="num"><strong>${esc(cf.week)}</strong></td>
              <td data-label="Thời điểm">${esc(timeLbl)}</td>
              <td data-label="Tiết" style="font-variant-numeric:tabular-nums">Tiết ${esc(slotsLbl)}</td>
              <td data-label="Lớp / môn trùng">${esc(cf.summary)}</td>
              <td data-label="Gợi ý slot trống"><div>${sugg}</div></td>
              <td data-label="Đề xuất" class="${propCls}">${esc(cf.proposalText || "")}</td>
            </tr>
          `;
        })
        .join("");

      el.tabConflicts.innerHTML = `
        ${ttcdNotice}
        ${barHtml}
        <table class="responsive-table">
          <thead>
            <tr>
              ${IS_SINGLE_TEACHER ? "" : "<th>GV</th>"}
              <th class="num">Tuần</th>
              <th>Thời điểm</th>
              <th>Tiết</th>
              <th>Các lớp / môn trùng</th>
              <th>Gợi ý slot trống</th>
              <th>Đề xuất</th>
            </tr>
          </thead>
          <tbody>${tbody}</tbody>
        </table>
      `;
    }

    el.tabConflicts.querySelectorAll("input[data-quick-swap]").forEach((inp) => {
      inp.addEventListener("change", () => {
        if (inp.dataset.quickSwap === "sat") state.allowSat = inp.checked;
        if (inp.dataset.quickSwap === "sun") state.allowSun = inp.checked;
        saveStorage(SWAP_OPTS_STORAGE_KEY, { allowSat: state.allowSat, allowSun: state.allowSun });
        recomputeAndRender();
      });
    });
  }

  function wireEmptyActions(container) {
    container.querySelectorAll("[data-open-settings]").forEach((b) => {
      b.addEventListener("click", () => {
        state.settingsOpen = true;
        renderSettingsPanel();
      });
    });
    container.querySelectorAll("[data-reset-week]").forEach((b) => {
      b.addEventListener("click", () => {
        state.selectedWeek = "ALL";
        el.weekSelect.value = "ALL";
        renderActiveViews();
      });
    });
  }

  function copyAutoPlanToUserSplits() {
    const plan = state.data && state.data.autoPlan;
    if (!plan || !Array.isArray(plan.byTeacher)) {
      showError("Chưa có dữ liệu gợi ý để sao chép.");
      return;
    }
    const targetTeachers =
      state.selectedTeacher !== "ALL" ? [state.selectedTeacher] : state.activeTeachers.slice();
    const targetSet = new Set(targetTeachers);
    const copiedRules = (plan.rules || [])
      .filter((r) => targetSet.has(r.teacher))
      .map((r, idx) => ({
        ...r,
        id: `user-from-auto-${Date.now()}-${idx}`,
      }));

    // Replace user rules for target teachers while preserving other teachers' rules
    const kept = state.sessionSplits.filter((r) => !targetSet.has(r.teacher));
    state.sessionSplits = [...kept, ...copiedRules];
    state.editingSplitIdx = null;
    state.useAutoSuggest = false;

    saveStorage(SPLITS_STORAGE_KEY, state.sessionSplits);
    saveStorage(AUTO_SUGGEST_STORAGE_KEY, false);
    state.settingsOpen = true;
    if (el.splitsDetails) el.splitsDetails.open = true;
    recomputeAndRender();
    showToast(
      `Đã sao chép ${copiedRules.length} điều kiện gợi ý (${targetTeachers.join(", ")}) sang Cài đặt của tôi để bạn tùy chỉnh.`
    );
  }

  function renderPreTtcdBannerHtml(onlyOnViolation) {
    const chk = state.data && state.data.preTtcdChecks;
    if (!chk || !chk.totalChecked) return "";
    const visItems = (chk.items || []).filter(
      (it) => state.selectedTeacher === "ALL" || it.teacher === state.selectedTeacher
    );
    if (!visItems.length) return "";
    const violations = visItems.filter((x) => x.status === "violation");
    if (onlyOnViolation && !violations.length) return "";

    const pills = visItems
      .map((it) => {
        const cls =
          it.status === "ok"
            ? "status-ok"
            : it.status === "violation"
            ? "status-err"
            : "status-warn";
        let detail = "";
        if (it.ruleKind === "first_n_weeks") {
          if (it.status === "ok") {
            detail = `Đạt (${it.weeksLabel} trong ${it.maxFirstWeeks} tuần đầu ${it.allowedWeeksLabel})`;
          } else if (it.status === "violation") {
            detail = `Vi phạm W${it.violatingWeeks.join(",")} (chỉ học LT ${it.maxFirstWeeks} tuần đầu ${it.allowedWeeksLabel}, từ W${it.practiceStartWeek} có TH/TT)`;
          } else {
            detail = `Chưa có lịch (cần học ${it.maxFirstWeeks} tuần đầu ${it.allowedWeeksLabel})`;
          }
        } else {
          if (it.status === "ok") {
            detail = `Đạt (${it.weeksLabel} < W${it.ttcdStartWeek})`;
          } else if (it.status === "violation") {
            detail = `Vi phạm W${it.violatingWeeks.join(",")} (cần < W${it.ttcdStartWeek})`;
          } else {
            detail = `Chưa có lịch (cần < W${it.ttcdStartWeek})`;
          }
        }
        return `<span class="status-tag ${cls}">${esc(it.classNorm)} (${esc(it.subject)}): ${esc(detail)}</span>`;
      })
      .join("");

    const headCls = violations.length ? "is-violation" : "is-ok";
    const headTitle = violations.length
      ? `Cảnh báo điều kiện học lý thuyết (CSSKCĐ 2 tuần đầu & trước tuần TTCĐ): ${violations.length}/${visItems.length} lớp vi phạm`
      : `Điều kiện học lý thuyết (CSSKCĐ 2 tuần đầu, QLHS & CSSKSSCĐ trước TTCĐ): Đạt ${visItems.length}/${visItems.length} lớp`;

    return `
      <div class="pre-ttcd-strip ${headCls}" role="${violations.length ? "alert" : "status"}">
        <div class="pre-ttcd-head"><strong>${esc(headTitle)}</strong></div>
        <div class="pre-ttcd-pills">${pills}</div>
      </div>
    `;
  }

  function renderSuggest() {
    if (!el.tabSuggest) return;
    if (!state.data || !state.activeTeachers.length) {
      el.tabSuggest.innerHTML = `
        <div class="empty-state">
          <span>Chưa chọn giảng viên nào để tính gợi ý phân bổ lịch.</span>
          <button class="btn btn-primary btn-sm" type="button" data-open-settings="1">Mở Cài đặt để chọn GV</button>
        </div>
      `;
      wireEmptyActions(el.tabSuggest);
      return;
    }

    const plan = state.data.autoPlan;
    const teacherPlans = (plan && plan.byTeacher ? plan.byTeacher : []).filter(
      (tp) => state.selectedTeacher === "ALL" || tp.teacher === state.selectedTeacher
    );
    const activeColors = getActiveColors();

    const totalRawCf = teacherPlans.reduce((acc, tp) => acc + tp.rawConflicts, 0);
    const totalOptCf = teacherPlans.reduce((acc, tp) => acc + tp.optimizedConflicts, 0);
    const totalReduced = Math.max(0, totalRawCf - totalOptCf);
    const totalRules = teacherPlans.reduce((acc, tp) => acc + tp.rulesCount, 0);

    const kpiCards = teacherPlans
      .map((tp) => {
        const c = getTeacherColor(activeColors, tp.teacher);
        const freeTotal = (tp.items || []).reduce((acc, it) => acc + (it.freeSessions || 0), 0);
        const cfCls = tp.optimizedConflicts === 0 ? "status-ok" : "status-warn";
        return `
          <div class="suggest-kpi-card">
            <div class="suggest-kpi-top">
              <span class="teacher-tag" style="background:${c.hex};color:${c.fontHex};border-color:${c.border || "var(--control-border)"}">${esc(tp.teacher)}</span>
              <span class="status-tag ${cfCls}">${tp.rawConflicts} ⟶ ${tp.optimizedConflicts} ca trùng</span>
            </div>
            <div class="suggest-kpi-meta">
              <span>Giảm <strong>${tp.reducedConflicts} ca</strong></span>
              <span>Cần set <strong>${tp.totalClasses} lớp</strong></span>
              <span>Giải phóng <strong>${freeTotal} buổi trống</strong></span>
            </div>
          </div>
        `;
      })
      .join("");

    const prevSigSnapshot = state._prevDuyPlanSig || null;
    const nextSigSnapshot = new Map();
    const rowsHtml = teacherPlans
      .flatMap((tp) =>
        (tp.items || []).map((it) => {
          const rowSigKey = `${it.teacher}|${it.classNorm}|${it.subject}`;
          const rowSigVal = `${it.rank}|${it.ruleText}|${it.weeksLabel}`;
          nextSigSnapshot.set(rowSigKey, rowSigVal);
          const isReranked =
            IS_SINGLE_TEACHER &&
            prevSigSnapshot &&
            prevSigSnapshot.has(rowSigKey) &&
            prevSigSnapshot.get(rowSigKey) !== rowSigVal;
          const c = getTeacherColor(activeColors, it.teacher);
          let prioCls = "status-neutral";
          if (it.priorityLevel === "fixed") prioCls = "status-err";
          else if (it.priorityLevel === "high") prioCls = "status-warn";
          else if (it.priorityLevel === "medium") prioCls = "status-ok";
          const surpCls = it.surplus === 0 ? "status-ok" : "status-neutral";
          const ttcdCell = IS_DUY_SINGLE
            ? (() => {
                const badges = [];
                if (it.theoryRuleKind === "first_n_weeks") {
                  badges.push(
                    it.preTtcdOk
                      ? `<span class="status-tag status-ok">${it.maxFirstWeeks} tuần đầu (${esc(it.allowedWeeksLabel)})</span>`
                      : `<span class="status-tag status-err">Quá ${esc(it.allowedWeeksLabel)}</span>`
                  );
                } else if (it.ttcdDeadline) {
                  badges.push(
                    it.preTtcdOk
                      ? `<span class="status-tag status-ok">Trước W${it.ttcdDeadline}</span>`
                      : `<span class="status-tag status-err">Quá hạn W${it.ttcdDeadline}</span>`
                  );
                }
                if (it.ttcdBatchStartMonAm > 0) {
                  const bWks =
                    it.ttcdBatchStartWeeksHit && it.ttcdBatchStartWeeksHit.length
                      ? `W${it.ttcdBatchStartWeeksHit.join(",")}`
                      : "";
                  badges.push(
                    `<span class="status-tag ${it.ttcdBatchStartMonAmLt > 0 ? "status-err" : "status-warn"}">T2S đầu đợt: ${esc(bWks)}${it.ttcdBatchStartMonAmLt > 0 ? " (LT)" : " (TH)"}</span>`
                  );
                }
                if (it.ttcdBatchEndFriPm > 0) {
                  const eWks =
                    it.ttcdBatchEndWeeksHit && it.ttcdBatchEndWeeksHit.length
                      ? `W${it.ttcdBatchEndWeeksHit.join(",")}`
                      : "";
                  badges.push(
                    `<span class="status-tag status-warn">T6C cuối đợt: ${esc(eWks)}</span>`
                  );
                }
                if (!it.ttcdWeekday) {
                  badges.push(`<span class="status-tag status-ok">Trống TTCĐ</span>`);
                } else {
                  const marks = [];
                  if (it.ttcdMonAm) marks.push(`T2S: ${it.ttcdMonAm}`);
                  if (it.ttcdFriPm) marks.push(`T6C: ${it.ttcdFriPm}`);
                  const wkStr =
                    it.ttcdWeeksHit && it.ttcdWeeksHit.length
                      ? `W${it.ttcdWeeksHit.join(",")}`
                      : "";
                  const subTxt = marks.length ? ` (${marks.join(", ")})` : "";
                  badges.push(
                    `<span class="status-tag status-warn">${it.ttcdWeekday}b ${esc(wkStr)}${esc(subTxt)}</span>`
                  );
                }
                return `<td data-label="Điều kiện TTCĐ"><div class="ttcd-cell-tags">${badges.join(" ")}</div></td>`;
              })()
            : "";
          return `
            <tr class="${isReranked ? "row-reranked" : ""}">
              <td data-label="Ưu tiên" class="num">
                <span class="prio-rank">#${it.rank}</span>
                <span class="status-tag ${prioCls}">${esc(it.priorityLabel)}</span>
              </td>
              ${IS_SINGLE_TEACHER ? "" : `<td data-label="GV"><span class="teacher-tag" style="background:${c.hex};color:${c.fontHex};border-color:${c.border || "var(--control-border)"}">${esc(it.teacher)}</span></td>`}
              <td data-label="Lớp"><strong>${esc(it.classNorm)}</strong>${window.HK2Engine.isAfterHoursClass(it.classNorm, rules) ? ' <span class="status-tag status-after-hours">Ngoài giờ</span>' : ""}</td>
              <td data-label="Môn học">${esc(it.subject)}</td>
              <td data-label="Định mức / Khung" class="num"><strong>${it.quota}t</strong> / ${it.rawPeriods}t</td>
              <td data-label="Buổi set / Tổng" class="num"><strong>${it.needSessions}</strong>/${it.totalSessions} buổi</td>
              <td data-label="Set tiết (Chênh)" class="num">${it.setPeriods}t <span class="status-tag ${surpCls}">+${it.surplus}t</span></td>
              <td data-label="Gợi ý set lịch">
                <strong>${esc(it.ruleText)}</strong>
                <span class="meta-subtle">(${esc(it.weeksLabel)})</span>
              </td>
              ${ttcdCell}
              <td data-label="Lý do ưu tiên">${esc(it.reason)}</td>
            </tr>
          `;
        })
      )
      .join("");

    const modeDesc = state.useAutoSuggest
      ? `Đang áp dụng <strong>Gợi ý tự động của App</strong> (${totalRules} điều kiện, giảm ${totalReduced} ca trùng so với lịch gốc) cho toàn bộ Lưới lịch, Thống kê, Xung đột và Xuất Excel.`
      : `Đang dùng <strong>Cài đặt cá nhân của bạn</strong> (mục ${IS_SINGLE_TEACHER ? "3" : "4"} trong Cài đặt). Tick bật ở trên để áp dụng ngay gợi ý tự động của App (giảm ${totalRawCf} ⟶ ${totalOptCf} ca trùng).`;

    if (IS_DUY_SINGLE) {
      const tp = teacherPlans[0] || {
        rawConflicts: 0,
        optimizedConflicts: 0,
        reducedConflicts: 0,
        optTtcdWeekday: 0,
        optTtcdMonAm: 0,
        optTtcdFriPm: 0,
        optTtcdBatchStartMonAm: 0,
        optTtcdBatchStartMonAmLt: 0,
        optTtcdBatchEndFriPm: 0,
        totalClasses: 0,
        items: [],
      };
      const ttcdInfo =
        (state.data.ttcdSummary &&
          state.data.ttcdSummary.byTeacher &&
          state.data.ttcdSummary.byTeacher.find((x) => x.teacher === SINGLE_TEACHER)) || {
          totalWeeks: 0,
          weeks: [],
          batchStartWeeks: [],
          batchEndWeeks: [],
          totalBatchStartWeeks: 0,
          totalBatchEndWeeks: 0,
          totalOverlapWeekdaySessions: 0,
          totalMonAmSessions: 0,
          totalFriPmSessions: 0,
          totalBatchStartMonAmSessions: 0,
          totalBatchEndFriPmSessions: 0,
        };
      const freeTotal = (tp.items || []).reduce((acc, it) => acc + (it.freeSessions || 0), 0);
      const batchStartWeeks = ttcdInfo.batchStartWeeks || [];
      const batchEndWeeks = ttcdInfo.batchEndWeeks || [];
      const batchStartCount = batchStartWeeks.length;
      const batchEndCount = batchEndWeeks.length;
      const batchStartCompact = batchStartCount ? formatWeeksCompact(batchStartWeeks) : "W26,28,30";
      const batchEndCompact = batchEndCount ? formatWeeksCompact(batchEndWeeks) : "W27,29,31";
      const dispWd = state.useAutoSuggest ? tp.optTtcdWeekday : ttcdInfo.totalOverlapWeekdaySessions;
      const dispBatchMon = state.useAutoSuggest
        ? tp.optTtcdBatchStartMonAm || 0
        : ttcdInfo.totalBatchStartMonAmSessions || 0;
      const dispBatchFri = state.useAutoSuggest
        ? tp.optTtcdBatchEndFriPm || 0
        : ttcdInfo.totalBatchEndFriPmSessions || 0;
      const ttcdWkCompact = ttcdInfo.weeks.length ? formatWeeksCompact(ttcdInfo.weeks) : "TTCĐ";

      const chkObj = state.data && state.data.preTtcdChecks;
      const chkItems = (chkObj && chkObj.items ? chkObj.items : []).filter(
        (x) => x.teacher === SINGLE_TEACHER
      );
      const csskItems = chkItems.filter((x) => x.ruleKind === "first_n_weeks");
      const csskOk = csskItems.filter((x) => x.status === "ok").length;
      const csskBadgeCls =
        csskItems.length && csskOk === csskItems.length ? "status-ok" : "status-err";
      const csskBadgeTxt =
        csskItems.length && csskOk === csskItems.length
          ? `Đạt ${csskOk}/${csskItems.length} (${csskItems[0].allowedWeeksLabel})`
          : `Vi phạm ${csskItems.length - csskOk}/${csskItems.length}`;

      const hsItems = chkItems.filter((x) => x.ruleKind === "before_ttcd");
      const hsIt = hsItems[0] || null;
      const hsBadgeCls = !hsIt
        ? "status-neutral"
        : hsIt.status === "ok"
        ? "status-ok"
        : "status-err";
      const hsBadgeTxt = !hsIt
        ? "Chưa có dữ liệu"
        : hsIt.status === "ok"
        ? `Đạt (${hsIt.weeksLabel} < W${hsIt.ttcdStartWeek})`
        : `Vi phạm (< W${hsIt.ttcdStartWeek})`;

      const monBadgeCls = dispBatchMon === 0 ? "status-ok" : "status-err";
      const monBadgeTxt =
        dispBatchMon === 0
          ? `Trống ${batchStartCount}/${batchStartCount} đợt`
          : `Còn ${dispBatchMon}/${batchStartCount} đợt`;
      const friBadgeCls = dispBatchFri === 0 ? "status-ok" : "status-warn";
      const friBadgeTxt =
        dispBatchFri === 0
          ? `Trống ${batchEndCount}/${batchEndCount} đợt`
          : `Còn ${dispBatchFri}/${batchEndCount} đợt`;

      const ds14Weeks = [];
      const ds15Weeks = [];
      const ds15BcdWeeks = [];
      for (const b of state.data.blocks || []) {
        if (b.teacher !== SINGLE_TEACHER || b.subject !== "Thực hành NCKH") continue;
        if (/^DS 14/i.test(b.classNorm)) ds14Weeks.push(...(b.weeks || []));
        else if (/^DS 15/i.test(b.classNorm)) {
          ds15Weeks.push(...(b.weeks || []));
          if (/^DS 15(?!A\b)/i.test(b.classNorm)) ds15BcdWeeks.push(...(b.weeks || []));
        }
      }
      const ds14Unique = Array.from(new Set(ds14Weeks)).sort((a, b) => a - b);
      const ds15Unique = Array.from(new Set(ds15Weeks)).sort((a, b) => a - b);
      const ds15BcdUnique = Array.from(new Set(ds15BcdWeeks)).sort((a, b) => a - b);
      const ds14Compact = ds14Unique.length ? formatWeeksCompact(ds14Unique) : "Chưa xếp";
      const ds15Compact = ds15Unique.length ? formatWeeksCompact(ds15Unique) : "Chưa xếp";
      const ds15BcdCompact = ds15BcdUnique.length ? formatWeeksCompact(ds15BcdUnique) : ds15Compact;

      let dispTripleLabels = Array.isArray(tp.optTripleShiftDayLabels)
        ? tp.optTripleShiftDayLabels.slice()
        : [];
      let dispTripleCnt =
        typeof tp.optTripleShiftDays === "number" ? tp.optTripleShiftDays : dispTripleLabels.length;
      if (!state.useAutoSuggest) {
        const curDayShifts = new Map();
        const thuRankOrder = ["2", "3", "4", "5", "6", "7", "CN"];
        for (const b of state.data.blocks || []) {
          if (b.teacher !== SINGLE_TEACHER) continue;
          for (const w of b.weeks || []) {
            const dk = `${w}|${b.thu}`;
            if (!curDayShifts.has(dk)) curDayShifts.set(dk, new Set());
            curDayShifts.get(dk).add(b.buoi);
          }
        }
        const curTripleList = [];
        for (const [dk, sh] of curDayShifts.entries()) {
          if (sh.has("SÁNG") && sh.has("CHIỀU") && sh.has("TỐI")) {
            const [wStr, thuStr] = dk.split("|");
            curTripleList.push({ w: parseInt(wStr, 10), thu: thuStr });
          }
        }
        curTripleList.sort(
          (a, b) => a.w - b.w || thuRankOrder.indexOf(a.thu) - thuRankOrder.indexOf(b.thu)
        );
        dispTripleLabels = curTripleList.map(
          (e) => `W${e.w} ${e.thu === "CN" ? "CN" : `T${e.thu}`}`
        );
        dispTripleCnt = dispTripleLabels.length;
      }
      const tripleBadgeCls = dispTripleCnt === 0 ? "status-ok" : "status-warn";
      const tripleBadgeTxt = dispTripleCnt === 0 ? "0 ngày 3 ca" : `Còn ${dispTripleCnt} ngày`;
      const tripleHintDetail = dispTripleLabels.length
        ? ` (${dispTripleLabels.slice(0, 4).join(", ")}${dispTripleLabels.length > 4 ? "…" : ""})`
        : "";

      const tetWeeksList =
        (state.data.khdtCalendar &&
          state.data.khdtCalendar.globalBlockedWeeks &&
          state.data.khdtCalendar.globalBlockedWeeks.tet) ||
        [23, 24, 25];
      const preTetW = tetWeeksList.length ? Math.min(...tetWeeksList) - 1 : 22;
      let dispPreTet = tp.optPreTetW22Hits || { sat: 0, friPm: 0, friAm: 0, total: 0, labels: [] };
      if (!state.useAutoSuggest) {
        const satSet = new Set();
        const friPmSet = new Set();
        const friAmSet = new Set();
        for (const b of state.data.blocks || []) {
          if (b.teacher !== SINGLE_TEACHER || !(b.weeks || []).includes(preTetW)) continue;
          if (b.thu === "7") satSet.add(b.buoi);
          else if (b.thu === "6" && b.buoi === "CHIỀU") friPmSet.add("CHIỀU");
          else if (b.thu === "6" && b.buoi === "SÁNG") friAmSet.add("SÁNG");
        }
        const lbs = [];
        if (satSet.size) lbs.push("T7");
        if (friPmSet.size) lbs.push("Chiều T6");
        if (friAmSet.size) lbs.push("Sáng T6");
        dispPreTet = {
          sat: satSet.size,
          friPm: friPmSet.size,
          friAm: friAmSet.size,
          total: satSet.size + friPmSet.size + friAmSet.size,
          labels: lbs,
        };
      }
      const preTetBadgeCls = dispPreTet.total === 0 ? "status-ok" : "status-warn";
      const preTetBadgeTxt =
        dispPreTet.total === 0
          ? "Trống T7, C.T6, S.T6"
          : `Còn ${dispPreTet.labels.join(", ")}`;

      // Semester W19-W44 Corridor Strip (Signature wayfinding view)
      const sessByWeek = new Map();
      for (const b of state.data.blocks || []) {
        if (b.teacher !== SINGLE_TEACHER) continue;
        for (const w of b.weeks || []) {
          if (!sessByWeek.has(w)) sessByWeek.set(w, new Set());
          sessByWeek.get(w).add(`${b.thu}|${b.buoi}`);
        }
      }
      const conflictWeeks = new Set(
        (state.data.conflicts || [])
          .filter((cf) => cf.teacher === SINGLE_TEACHER)
          .map((cf) => cf.week)
      );
      const rawAllWeeks = (state.data.rawBlocks || [])
        .filter((b) => b.teacher === SINGLE_TEACHER)
        .flatMap((b) => b.weeks || []);
      const minCorrW = rawAllWeeks.length ? Math.min(...rawAllWeeks) : 19;
      const maxCorrW = rawAllWeeks.length ? Math.max(...rawAllWeeks) : 44;
      const ttcdSetAll = new Set(ttcdInfo.weeks || []);
      const tetSet = new Set(
        (state.data.khdtCalendar &&
          state.data.khdtCalendar.globalBlockedWeeks &&
          state.data.khdtCalendar.globalBlockedWeeks.tet) ||
          [23, 24, 25]
      );
      const bStartSet = new Set(batchStartWeeks);
      const bEndSet = new Set(batchEndWeeks);
      const curSelWeekNum = state.selectedWeek !== "ALL" ? parseInt(state.selectedWeek, 10) : null;
      const corrCells = [];
      for (let w = minCorrW; w <= maxCorrW; w++) {
        const cnt = sessByWeek.has(w) ? sessByWeek.get(w).size : 0;
        const isTet = tetSet.has(w);
        const isTtcd = ttcdSetAll.has(w);
        const isStart = bStartSet.has(w);
        const isEnd = bEndSet.has(w);
        const hasCf = conflictWeeks.has(w);
        const clsList = ["corridor-wk"];
        if (isTet) clsList.push("is-tet");
        else if (isTtcd) clsList.push("is-ttcd");
        if (!isTet && cnt === 0) clsList.push("is-free");
        if (hasCf) clsList.push("is-conflict");
        if (curSelWeekNum === w) clsList.push("is-selected");
        const gateTag = isTet ? "TẾT" : isStart ? "T2S" : isEnd ? "T6C" : isTtcd ? "TTCĐ" : "";
        const titleParts = [isTet ? `Tuần ${w}: Nghỉ Tết (KHDT 26-27)` : `Tuần ${w}: ${cnt} buổi`];
        if (isStart) titleParts.push("Đầu đợt TTCĐ (Sáng T2)");
        else if (isEnd) titleParts.push("Cuối đợt TTCĐ (Chiều T6)");
        else if (isTtcd) titleParts.push("Tuần TTCĐ");
        if (hasCf) titleParts.push("Có xung đột");
        corrCells.push(`
          <button type="button" class="${clsList.join(" ")}" data-jump-week="${w}" title="${esc(titleParts.join(" · "))}">
            <span class="cw-top">
              <span class="cw-w">W${w}</span>
              ${gateTag ? `<span class="cw-gate">${gateTag}</span>` : ""}
            </span>
            <span class="cw-cnt">${isTet ? "Nghỉ Tết" : cnt ? `${cnt}b` : "Trống"}</span>
          </button>
        `);
      }
      const corridorHtml = `
        <section class="corridor-strip" aria-label="Hành lang tuần học kỳ">
          <div class="corridor-head">
            <span class="corridor-title">Hành lang học kỳ W${minCorrW}–W${maxCorrW}</span>
            <div class="corridor-legend">
              <span class="leg-item"><span class="leg-dot is-tet"></span>Nghỉ Tết (W23–25)</span>
              <span class="leg-item"><span class="leg-dot is-ttcd"></span>Tuần TTCĐ</span>
              <span class="leg-item"><span class="leg-dot is-free"></span>Trống hoàn toàn</span>
              <span class="leg-meta">Bấm tuần để mở Lưới lịch</span>
            </div>
          </div>
          <div class="corridor-track">${corrCells.join("")}</div>
        </section>
      `;

      const preTtcdBanner = renderPreTtcdBannerHtml(false);
      state._prevDuyPlanSig = nextSigSnapshot;

      el.tabSuggest.innerHTML = `
        <div class="duy-workbench">
          <aside class="duy-prio-rail" aria-label="Bảng 9 mức ưu tiên xếp lịch">
            <details class="prio-rail-details" open>
              <summary class="prio-rail-head">
                <span class="prio-rail-title">9 mức ưu tiên (1 ⟶ 9)</span>
                <span class="status-tag ${state.useAutoSuggest ? "status-ok" : "status-neutral"}">${state.useAutoSuggest ? "Auto" : "Thủ công"}</span>
              </summary>
              <div class="prio-rail-body">
                <div class="rail-master-box">
                  <label class="suggest-toggle-label">
                    <input id="chkUseAutoSuggest" type="checkbox" ${state.useAutoSuggest ? "checked" : ""} />
                    <span>Áp dụng gợi ý App</span>
                  </label>
                  <p class="rail-master-desc">${modeDesc}</p>
                  <div class="rail-actions">
                    <button id="copyAutoToUserBtn" class="btn btn-sm" type="button" ${totalRules ? "" : "disabled"}>Sao chép sang Cài đặt</button>
                    <button id="openUserSplitsBtn" class="btn btn-sm btn-ghost" type="button">Sửa thủ công</button>
                  </div>
                </div>

                <div class="prio-list">
                  <label class="prio-row">
                    <span class="prio-num">1</span>
                    <input id="chkRequireCsskFirst2w" type="checkbox" ${state.requireCsskFirst2w ? "checked" : ""} />
                    <span class="prio-copy">
                      <span class="prio-top">
                        <span class="prio-name">CSSKCĐ 2 tuần đầu</span>
                        <span class="status-tag ${csskBadgeCls}">${esc(csskBadgeTxt)}</span>
                      </span>
                      <span class="prio-hint">ĐD 19A-C học lý thuyết ở W19-20.</span>
                    </span>
                  </label>

                  <label class="prio-row">
                    <span class="prio-num">2</span>
                    <input id="chkAvoidTtcdBatchStartMonAm" type="checkbox" ${state.avoidTtcdBatchStartMonAm ? "checked" : ""} />
                    <span class="prio-copy">
                      <span class="prio-top">
                        <span class="prio-name">Trống Sáng T2 đầu đợt</span>
                        <span class="status-tag ${monBadgeCls}">${esc(monBadgeTxt)}</span>
                      </span>
                      <span class="prio-hint">${esc(batchStartCompact)}: dẫn SV đi cơ sở.</span>
                    </span>
                  </label>

                  <label class="prio-row">
                    <span class="prio-num">3</span>
                    <input id="chkAvoidTtcdBatchEndFriPm" type="checkbox" ${state.avoidTtcdBatchEndFriPm ? "checked" : ""} />
                    <span class="prio-copy">
                      <span class="prio-top">
                        <span class="prio-name">Trống Chiều T6 cuối đợt</span>
                        <span class="status-tag ${friBadgeCls}">${esc(friBadgeTxt)}</span>
                      </span>
                      <span class="prio-hint">${esc(batchEndCompact)}: tổng kết, lượng giá.</span>
                    </span>
                  </label>

                  <label class="prio-row">
                    <span class="prio-num">4</span>
                    <input id="chkAvoidTtcdFull" type="checkbox" ${state.avoidTtcdFull ? "checked" : ""} />
                    <span class="prio-copy">
                      <span class="prio-top">
                        <span class="prio-name">Trống cả tuần TTCĐ</span>
                        <span class="status-tag ${dispWd === 0 ? "status-ok" : "status-warn"}">Còn ${dispWd}b</span>
                      </span>
                      <span class="prio-hint">Né T2-T6 Sáng/Chiều ${ttcdInfo.totalWeeks} tuần TTCĐ.</span>
                    </span>
                  </label>

                  <label class="prio-row">
                    <span class="prio-num">5</span>
                    <input id="chkRequireHs13PreTtcd" type="checkbox" ${state.requireHs13PreTtcd ? "checked" : ""} />
                    <span class="prio-copy">
                      <span class="prio-top">
                        <span class="prio-name">HS 13 trước W30 (4 buổi sau)</span>
                        <span class="status-tag ${hsBadgeCls}">${esc(hsBadgeTxt)}</span>
                      </span>
                      <span class="prio-hint">Duy dạy 4 buổi sau (càng muộn càng tốt trước W30); 4 buổi đầu GV khác dạy.</span>
                    </span>
                  </label>

                  <label class="prio-row">
                    <span class="prio-num">6</span>
                    <input id="chkPreferDs14Early" type="checkbox" ${state.preferDs14Early ? "checked" : ""} />
                    <span class="prio-copy">
                      <span class="prio-top">
                        <span class="prio-name">DS 14 xếp tuần đầu (tùy chọn)</span>
                        <span class="status-tag status-ok">${esc(ds14Compact)}</span>
                      </span>
                      <span class="prio-hint">Mặc định tắt: không bắt buộc tuần đầu, ưu tiên né TTCĐ hơn.</span>
                    </span>
                  </label>

                  <label class="prio-row">
                    <span class="prio-num">7</span>
                    <input id="chkPreferDs15Late" type="checkbox" ${state.preferDs15Late ? "checked" : ""} />
                    <span class="prio-copy">
                      <span class="prio-top">
                        <span class="prio-name">DS 15 BCD từ W32 (sau TTCĐ)</span>
                        <span class="status-tag status-ok">${esc(ds15BcdCompact)}</span>
                      </span>
                      <span class="prio-hint">Bắt đầu từ W32 sau TTCĐ (dư W44 trước thi HK2 W45–47); DS 15A xếp thoải mái (không né TTCĐ).</span>
                    </span>
                  </label>

                  <label class="prio-row">
                    <span class="prio-num">8</span>
                    <input id="chkAvoidAfterHours3ShiftDay" type="checkbox" ${state.avoidAfterHours3ShiftDay ? "checked" : ""} />
                    <span class="prio-copy">
                      <span class="prio-top">
                        <span class="prio-name">Tránh dạy 3 ca/ngày (DS 14A, 15A)</span>
                        <span class="status-tag ${tripleBadgeCls}">${esc(tripleBadgeTxt)}</span>
                      </span>
                      <span class="prio-hint">Ưu tiên ngày 4h (ít buổi), không né TTCĐ &amp; tránh 3 ca/ngày${esc(tripleHintDetail)}.</span>
                    </span>
                  </label>

                  <label class="prio-row">
                    <span class="prio-num">9</span>
                    <input id="chkAvoidPreTetW22" type="checkbox" ${state.avoidPreTetW22 ? "checked" : ""} />
                    <span class="prio-copy">
                      <span class="prio-top">
                        <span class="prio-name">Né W${preTetW} sát Tết (T7 ⟶ C.T6 ⟶ S.T6)</span>
                        <span class="status-tag ${preTetBadgeCls}">${esc(preTetBadgeTxt)}</span>
                      </span>
                      <span class="prio-hint">Bỏ đề xuất/gợi ý W${preTetW} theo thứ tự T7, Chiều T6, Sáng T6.</span>
                    </span>
                  </label>
                </div>
              </div>
            </details>
          </aside>

          <div class="duy-work-main">
            <div class="duy-kpi-grid">
              <div class="duy-kpi-tile">
                <span class="duy-kpi-label">Trùng lịch giảng</span>
                <span class="duy-kpi-val">${tp.rawConflicts} ⟶ ${tp.optimizedConflicts} ca</span>
                <span class="duy-kpi-note">Giảm ${tp.reducedConflicts} ca trùng</span>
              </div>
              <div class="duy-kpi-tile">
                <span class="duy-kpi-label">Chạm TTCĐ (${esc(ttcdWkCompact)})</span>
                <span class="duy-kpi-val">${dispWd} buổi</span>
                <span class="duy-kpi-note">T2-T6 Sáng/Chiều</span>
              </div>
              <div class="duy-kpi-tile">
                <span class="duy-kpi-label">Đầu T2S / Cuối T6C</span>
                <span class="duy-kpi-val">${dispBatchMon}/${batchStartCount} · ${dispBatchFri}/${batchEndCount}</span>
                <span class="duy-kpi-note">${esc(batchStartCompact)} · ${esc(batchEndCompact)}</span>
              </div>
              <div class="duy-kpi-tile">
                <span class="duy-kpi-label">Lớp / Buổi trống</span>
                <span class="duy-kpi-val">${tp.totalClasses} lớp / ${freeTotal}b</span>
                <span class="duy-kpi-note">Phần dư thành trống lịch</span>
              </div>
            </div>

            ${preTtcdBanner}
            ${corridorHtml}

            <div class="table-scroll">
              <table class="responsive-table">
                <thead>
                  <tr>
                    <th class="num">Ưu tiên</th>
                    <th>Lớp</th>
                    <th>Môn học</th>
                    <th class="num">Định mức / Khung</th>
                    <th class="num">Buổi set</th>
                    <th class="num">Set tiết</th>
                    <th>Phương án gợi ý</th>
                    <th>Điều kiện TTCĐ</th>
                    <th>Lý do ưu tiên</th>
                  </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
            ${renderScheduleTextSummaryHtml()}
          </div>
        </div>
      `;

      bindScheduleTextCopy(el.tabSuggest);

      el.tabSuggest.querySelectorAll("[data-jump-week]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const wk = btn.dataset.jumpWeek;
          if (!wk) return;
          state.selectedWeek = String(wk);
          el.weekSelect.value = String(wk);
          switchTab("grid");
          renderActiveViews(["grid", "conflicts"]);
          announce(`Đã mở Lưới lịch Tuần ${wk}`);
        });
      });

      const persistTtcdPrefs = () => {
        state.requirePreTtcd = state.requireCsskFirst2w || state.requireHs13PreTtcd;
        saveStorage(TTCD_PREFS_STORAGE_KEY, {
          requireCsskFirst2w: state.requireCsskFirst2w,
          avoidTtcdBatchStartMonAm: state.avoidTtcdBatchStartMonAm,
          avoidTtcdBatchEndFriPm: state.avoidTtcdBatchEndFriPm,
          avoidTtcdFull: state.avoidTtcdFull,
          requireHs13PreTtcd: state.requireHs13PreTtcd,
          preferDs14Early: state.preferDs14Early,
          preferDs15Late: state.preferDs15Late,
          avoidAfterHours3ShiftDay: state.avoidAfterHours3ShiftDay,
          avoidPreTetW22: state.avoidPreTetW22,
          avoidTtcdMonAm: state.avoidTtcdMonAm,
          avoidTtcdFriPm: state.avoidTtcdFriPm,
          requirePreTtcd: state.requirePreTtcd,
        });
      };

      const bindTtcdChk = (id, key) => {
        const inp = document.getElementById(id);
        if (!inp) return;
        inp.addEventListener("change", () => {
          state[key] = inp.checked;
          persistTtcdPrefs();
          recomputeAndRender();
        });
      };
      bindTtcdChk("chkRequireCsskFirst2w", "requireCsskFirst2w");
      bindTtcdChk("chkAvoidTtcdBatchStartMonAm", "avoidTtcdBatchStartMonAm");
      bindTtcdChk("chkAvoidTtcdBatchEndFriPm", "avoidTtcdBatchEndFriPm");
      bindTtcdChk("chkAvoidTtcdFull", "avoidTtcdFull");
      bindTtcdChk("chkRequireHs13PreTtcd", "requireHs13PreTtcd");
      bindTtcdChk("chkPreferDs14Early", "preferDs14Early");
      bindTtcdChk("chkPreferDs15Late", "preferDs15Late");
      bindTtcdChk("chkAvoidAfterHours3ShiftDay", "avoidAfterHours3ShiftDay");
      bindTtcdChk("chkAvoidPreTetW22", "avoidPreTetW22");

      const chkAuto = document.getElementById("chkUseAutoSuggest");
      if (chkAuto) {
        chkAuto.addEventListener("change", () => {
          state.useAutoSuggest = chkAuto.checked;
          saveStorage(AUTO_SUGGEST_STORAGE_KEY, state.useAutoSuggest);
          recomputeAndRender();
          showToast(
            state.useAutoSuggest
              ? "Đã bật Gợi ý phân bổ tự động của App."
              : "Đã tắt gợi ý App, quay về Cài đặt cá nhân của bạn."
          );
        });
      }
      const copyBtn = document.getElementById("copyAutoToUserBtn");
      if (copyBtn) copyBtn.addEventListener("click", copyAutoPlanToUserSplits);
      const openSplitsBtn = document.getElementById("openUserSplitsBtn");
      if (openSplitsBtn) {
        openSplitsBtn.addEventListener("click", () => {
          state.settingsOpen = true;
          if (el.splitsDetails) el.splitsDetails.open = true;
          renderSettingsPanel();
        });
      }
      return;
    }

    if (IS_SINGLE_TEACHER) {
      const tp = teacherPlans[0] || {
        rawConflicts: 0,
        optimizedConflicts: 0,
        reducedConflicts: 0,
        totalClasses: 0,
        items: [],
      };
      const itemsList = tp.items || [];
      const freeTotal = itemsList.reduce((acc, it) => acc + (it.freeSessions || 0), 0);
      const ds14Wks = Array.from(
        new Set(
          (state.data.blocks || [])
            .filter((b) => b.teacher === SINGLE_TEACHER && /^DS 14/i.test(b.classNorm))
            .flatMap((b) => b.weeks || [])
        )
      ).sort((a, b) => a - b);
      const khtnWks = Array.from(
        new Set(
          (state.data.blocks || [])
            .filter((b) => b.teacher === SINGLE_TEACHER && /^ĐD 21/i.test(b.classNorm))
            .flatMap((b) => b.weeks || [])
        )
      ).sort((a, b) => a - b);
      const ds14Compact = ds14Wks.length ? formatWeeksCompact(ds14Wks) : "Chưa xếp";
      const khtnCompact = khtnWks.length ? formatWeeksCompact(khtnWks) : "Chưa xếp";
      const ds14MaxW = ds14Wks.length ? ds14Wks[ds14Wks.length - 1] : 0;
      const khtnMinW = khtnWks.length ? khtnWks[0] : 99;
      const ds14BeforeTttnOk = ds14Wks.length > 0 && ds14MaxW <= 31;
      const khtnAfterDs14Ok = khtnWks.length > 0 && khtnMinW > ds14MaxW;

      const tetWeeksList =
        (state.data.khdtCalendar &&
          state.data.khdtCalendar.globalBlockedWeeks &&
          state.data.khdtCalendar.globalBlockedWeeks.tet) ||
        [23, 24, 25];
      const preTetW = tetWeeksList.length ? Math.min(...tetWeeksList) - 1 : 22;
      const preTetHits = tp.optPreTetW22Hits || { total: 0, labels: [] };
      const preTetBadgeCls = preTetHits.total === 0 ? "status-ok" : "status-warn";
      const preTetBadgeTxt =
        preTetHits.total === 0 ? "Trống T7, C.T6, S.T6" : `Còn ${preTetHits.labels.join(", ")}`;

      const sessByWeek = new Map();
      for (const b of state.data.blocks || []) {
        if (b.teacher !== SINGLE_TEACHER) continue;
        for (const w of b.weeks || []) {
          if (!sessByWeek.has(w)) sessByWeek.set(w, new Set());
          sessByWeek.get(w).add(`${b.thu}|${b.buoi}`);
        }
      }
      const conflictWeeks = new Set(
        (state.data.conflicts || [])
          .filter((cf) => cf.teacher === SINGLE_TEACHER)
          .map((cf) => cf.week)
      );
      const rawAllWeeks = (state.data.rawBlocks || [])
        .filter((b) => b.teacher === SINGLE_TEACHER)
        .flatMap((b) => b.weeks || []);
      const minCorrW = rawAllWeeks.length ? Math.min(...rawAllWeeks) : 20;
      const maxCorrW = rawAllWeeks.length ? Math.max(...rawAllWeeks) : 42;
      const tetSet = new Set(tetWeeksList);
      const tttnSet = new Set([34, 35, 36, 37, 38, 39, 40, 41, 42, 43]);
      const curSelWeekNum = state.selectedWeek !== "ALL" ? parseInt(state.selectedWeek, 10) : null;
      const corrCells = [];
      for (let w = minCorrW; w <= maxCorrW; w++) {
        const cnt = sessByWeek.has(w) ? sessByWeek.get(w).size : 0;
        const isTet = tetSet.has(w);
        const isTttn14 = tttnSet.has(w);
        const hasCf = conflictWeeks.has(w);
        const clsList = ["corridor-wk"];
        if (isTet) clsList.push("is-tet");
        if (!isTet && cnt === 0) clsList.push("is-free");
        if (hasCf) clsList.push("is-conflict");
        if (curSelWeekNum === w) clsList.push("is-selected");
        const gateTag = isTet ? "TẾT" : w === 32 || w === 33 ? "THI" : isTttn14 ? "TTTN" : "";
        const titleParts = [isTet ? `Tuần ${w}: Nghỉ Tết (KHDT 26-27)` : `Tuần ${w}: ${cnt} buổi`];
        if (w === 32 || w === 33) titleParts.push("DS 14 Thi HK2");
        else if (isTttn14) titleParts.push("DS 14 đi TTTN");
        if (hasCf) titleParts.push("Có xung đột");
        corrCells.push(`
          <button type="button" class="${clsList.join(" ")}" data-jump-week="${w}" title="${esc(titleParts.join(" · "))}">
            <span class="cw-top">
              <span class="cw-w">W${w}</span>
              ${gateTag ? `<span class="cw-gate">${gateTag}</span>` : ""}
            </span>
            <span class="cw-cnt">${isTet ? "Nghỉ Tết" : cnt ? `${cnt}b` : "Trống"}</span>
          </button>
        `);
      }
      const corridorHtml = `
        <section class="corridor-strip" aria-label="Hành lang tuần học kỳ">
          <div class="corridor-head">
            <span class="corridor-title">Hành lang học kỳ W${minCorrW}–W${maxCorrW}</span>
            <div class="corridor-legend">
              <span class="leg-item"><span class="leg-dot is-tet"></span>Nghỉ Tết (W23–25)</span>
              <span class="leg-item"><span class="leg-dot is-free"></span>Trống hoàn toàn</span>
              <span class="leg-meta">Bấm tuần để mở Lưới lịch</span>
            </div>
          </div>
          <div class="corridor-track">${corrCells.join("")}</div>
        </section>
      `;

      el.tabSuggest.innerHTML = `
        <div class="duy-workbench">
          <aside class="duy-prio-rail" aria-label="Thứ tự ưu tiên xếp lịch GV ${esc(SINGLE_TEACHER)}">
            <details class="prio-rail-details" open>
              <summary class="prio-rail-head">
                <span class="prio-rail-title">Thứ tự ưu tiên (1 ⟶ 3)</span>
                <span class="status-tag ${state.useAutoSuggest ? "status-ok" : "status-neutral"}">${state.useAutoSuggest ? "Auto" : "Thủ công"}</span>
              </summary>
              <div class="prio-rail-body">
                <div class="rail-master-box">
                  <label class="suggest-toggle-label">
                    <input id="chkUseAutoSuggest" type="checkbox" ${state.useAutoSuggest ? "checked" : ""} />
                    <span>Áp dụng gợi ý App</span>
                  </label>
                  <p class="rail-master-desc">${modeDesc}</p>
                  <div class="rail-actions">
                    <button id="copyAutoToUserBtn" class="btn btn-sm" type="button" ${totalRules ? "" : "disabled"}>Sao chép sang Cài đặt</button>
                    <button id="openUserSplitsBtn" class="btn btn-sm btn-ghost" type="button">Sửa thủ công</button>
                  </div>
                </div>

                <div class="prio-list">
                  <label class="prio-row">
                    <span class="prio-num">1</span>
                    <input id="chkPreferDs14Early" type="checkbox" ${state.preferDs14Early ? "checked" : ""} />
                    <span class="prio-copy">
                      <span class="prio-top">
                        <span class="prio-name">TH NCKH · DS 14E, 14F trước TTTN</span>
                        <span class="status-tag ${ds14BeforeTttnOk ? "status-ok" : "status-warn"}">${esc(ds14Compact)}</span>
                      </span>
                      <span class="prio-hint">Hoàn tất trước Thi HK2 W32–33 và TTTN W34–43.</span>
                    </span>
                  </label>

                  <label class="prio-row">
                    <span class="prio-num">2</span>
                    <input id="chkPreferKhtnAfterDs14" type="checkbox" ${state.preferKhtnAfterDs14 ? "checked" : ""} />
                    <span class="prio-copy">
                      <span class="prio-top">
                        <span class="prio-name">KHTN · ĐD 21M–P xếp sau DS 14</span>
                        <span class="status-tag ${khtnAfterDs14Ok ? "status-ok" : "status-neutral"}">${esc(khtnCompact)}</span>
                      </span>
                      <span class="prio-hint">Mỗi nhóm 15h (4 buổi); ưu tiên mở sau khi DS 14 xong (W30–33).</span>
                    </span>
                  </label>

                  <label class="prio-row">
                    <span class="prio-num">2b</span>
                    <input id="chkPreferKhtnLate" type="checkbox" ${state.preferKhtnLate ? "checked" : ""} />
                    <span class="prio-copy">
                      <span class="prio-top">
                        <span class="prio-name">ĐD 21M–P dời cuối kỳ (W39–42)</span>
                        <span class="status-tag ${state.preferKhtnLate ? "status-ok" : "status-neutral"}">${state.preferKhtnLate ? "Cuối kỳ" : "Tắt"}</span>
                      </span>
                      <span class="prio-hint">Gom sát cuối trước GDQP W43–44 nếu muốn nghỉ hẳn giữa kỳ.</span>
                    </span>
                  </label>

                  <label class="prio-row">
                    <span class="prio-num">3</span>
                    <input id="chkAvoidPreTetW22" type="checkbox" ${state.avoidPreTetW22 ? "checked" : ""} />
                    <span class="prio-copy">
                      <span class="prio-top">
                        <span class="prio-name">Né W${preTetW} sát Tết (T7 ⟶ C.T6 ⟶ S.T6)</span>
                        <span class="status-tag ${preTetBadgeCls}">${esc(preTetBadgeTxt)}</span>
                      </span>
                      <span class="prio-hint">Bỏ đề xuất buổi sát Tết ở W${preTetW} theo thứ tự T7, Chiều T6, Sáng T6.</span>
                    </span>
                  </label>
                </div>
              </div>
            </details>
          </aside>

          <div class="duy-work-main">
            <div class="duy-kpi-grid">
              <div class="duy-kpi-tile">
                <span class="duy-kpi-label">Trùng lịch giảng</span>
                <span class="duy-kpi-val">${tp.rawConflicts} ⟶ ${tp.optimizedConflicts} ca</span>
                <span class="duy-kpi-note">0 xung đột tất cả buổi</span>
              </div>
              <div class="duy-kpi-tile">
                <span class="duy-kpi-label">Ưu tiên 1 · DS 14E, 14F</span>
                <span class="duy-kpi-val">${esc(ds14Compact)}</span>
                <span class="duy-kpi-note">${ds14BeforeTttnOk ? "Xong trước Thi HK2 W32–33" : "Kiểm tra tuần cuối"}</span>
              </div>
              <div class="duy-kpi-tile">
                <span class="duy-kpi-label">Ưu tiên 2 · ĐD 21M–P</span>
                <span class="duy-kpi-val">${esc(khtnCompact)}</span>
                <span class="duy-kpi-note">${khtnAfterDs14Ok ? "Nối tiếp sau DS 14 (0 chồng tuần)" : "Phân bổ theo khung"}</span>
              </div>
              <div class="duy-kpi-tile">
                <span class="duy-kpi-label">Lớp / Buổi trống</span>
                <span class="duy-kpi-val">${tp.totalClasses} lớp / ${freeTotal}b</span>
                <span class="duy-kpi-note">Phần dư thành trống lịch</span>
              </div>
            </div>

            ${corridorHtml}

            <div class="table-scroll">
              <table class="responsive-table">
                <thead>
                  <tr>
                    <th class="num">Ưu tiên</th>
                    <th>Lớp</th>
                    <th>Môn học</th>
                    <th class="num">Định mức / Khung</th>
                    <th class="num">Buổi set</th>
                    <th class="num">Set tiết</th>
                    <th>Phương án gợi ý</th>
                    <th>Lý do ưu tiên</th>
                  </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
            ${renderScheduleTextSummaryHtml()}
          </div>
        </div>
      `;

      bindScheduleTextCopy(el.tabSuggest);
      el.tabSuggest.querySelectorAll("[data-jump-week]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const wk = btn.dataset.jumpWeek;
          if (!wk) return;
          state.selectedWeek = String(wk);
          el.weekSelect.value = String(wk);
          switchTab("grid");
          renderActiveViews(["grid", "conflicts"]);
          announce(`Đã mở Lưới lịch Tuần ${wk}`);
        });
      });

      const persistSinglePrefs = () => {
        saveStorage(TTCD_PREFS_STORAGE_KEY, {
          requireCsskFirst2w: state.requireCsskFirst2w,
          avoidTtcdBatchStartMonAm: state.avoidTtcdBatchStartMonAm,
          avoidTtcdBatchEndFriPm: state.avoidTtcdBatchEndFriPm,
          avoidTtcdFull: state.avoidTtcdFull,
          requireHs13PreTtcd: state.requireHs13PreTtcd,
          preferDs14Early: state.preferDs14Early,
          preferDs15Late: state.preferDs15Late,
          preferKhtnAfterDs14: state.preferKhtnAfterDs14,
          preferKhtnLate: state.preferKhtnLate,
          avoidAfterHours3ShiftDay: state.avoidAfterHours3ShiftDay,
          avoidPreTetW22: state.avoidPreTetW22,
          avoidTtcdMonAm: state.avoidTtcdMonAm,
          avoidTtcdFriPm: state.avoidTtcdFriPm,
          requirePreTtcd: state.requirePreTtcd,
        });
      };

      const bindSingleChk = (id, key) => {
        const inp = document.getElementById(id);
        if (!inp) return;
        inp.addEventListener("change", () => {
          state[key] = inp.checked;
          if (key === "preferKhtnLate" && inp.checked) {
            state.preferKhtnAfterDs14 = true;
          }
          persistSinglePrefs();
          recomputeAndRender();
        });
      };
      bindSingleChk("chkPreferDs14Early", "preferDs14Early");
      bindSingleChk("chkPreferKhtnAfterDs14", "preferKhtnAfterDs14");
      bindSingleChk("chkPreferKhtnLate", "preferKhtnLate");
      bindSingleChk("chkAvoidPreTetW22", "avoidPreTetW22");

      const chkAuto = document.getElementById("chkUseAutoSuggest");
      if (chkAuto) {
        chkAuto.addEventListener("change", () => {
          state.useAutoSuggest = chkAuto.checked;
          saveStorage(AUTO_SUGGEST_STORAGE_KEY, state.useAutoSuggest);
          recomputeAndRender();
          showToast(
            state.useAutoSuggest
              ? "Đã bật Gợi ý phân bổ tự động của App."
              : "Đã tắt gợi ý App, quay về Cài đặt cá nhân của bạn."
          );
        });
      }
      const copyBtn = document.getElementById("copyAutoToUserBtn");
      if (copyBtn) copyBtn.addEventListener("click", copyAutoPlanToUserSplits);
      const openSplitsBtn = document.getElementById("openUserSplitsBtn");
      if (openSplitsBtn) {
        openSplitsBtn.addEventListener("click", () => {
          state.settingsOpen = true;
          if (el.splitsDetails) el.splitsDetails.open = true;
          renderSettingsPanel();
        });
      }
      return;
    }

    const swapPlan = state.data.teacherSwapPlan || {
      swapTeachers: state.swapTeachers,
      preferOriginalFirst: state.preferOriginalFirst,
      beforeConflicts: 0,
      afterConflicts: 0,
      reducedConflicts: 0,
      beforeByTeacher: {},
      afterByTeacher: {},
      swaps: [],
    };
    const swapTeacherChips = (rules.teachers || [])
      .map((t) => {
        const chk = state.swapTeachers.includes(t) ? "checked" : "";
        const c = getTeacherColor(activeColors, t);
        return `
          <label class="check-chip">
            <input type="checkbox" data-swap-teacher="${esc(t)}" value="${esc(t)}" ${chk} />
            <span class="swatch" style="background:${c.hex};border-color:${c.border || "var(--control-border)"}"></span>
            <span>${esc(t)}</span>
          </label>
        `;
      })
      .join("");

    const swapSummaryLine =
      state.swapTeachers.length < 2
        ? `<span class="setting-hint">Hãy tick chọn từ 2 đến 4 GV để tìm phương án đổi lớp học phần cùng môn.</span>`
        : swapPlan.swaps.length
        ? `Đề xuất đổi <strong>${swapPlan.swaps.length} lớp</strong> giữa ${esc(state.swapTeachers.join(", "))} (giữ nguyên 100% định mức từng GV): <strong>${swapPlan.beforeConflicts} ⟶ ${swapPlan.afterConflicts} ca trùng</strong> (giảm <strong>${swapPlan.reducedConflicts} ca</strong>).`
        : `Không có cặp đổi lớp cùng môn nào giúp giảm thêm ca trùng giữa ${esc(state.swapTeachers.join(", "))}.`;

    const swapRowsHtml = (swapPlan.swaps || [])
      .map((sw) => {
        const cFrom = getTeacherColor(activeColors, sw.fromTeacher);
        const cTo = getTeacherColor(activeColors, sw.toTeacher);
        return `
          <tr>
            <td data-label="Môn học">${esc(sw.subject)}</td>
            <td data-label="Lớp"><strong>${esc(sw.classNorm)}</strong></td>
            <td data-label="Định mức" class="num">${sw.quota}t</td>
            <td data-label="GV gốc"><span class="teacher-tag" style="background:${cFrom.hex};color:${cFrom.fontHex};border-color:${cFrom.border || "var(--control-border)"}">${esc(sw.fromTeacher)}</span></td>
            <td data-label="GV mới"><span class="teacher-tag" style="background:${cTo.hex};color:${cTo.fontHex};border-color:${cTo.border || "var(--control-border)"}">${esc(sw.toTeacher)}</span></td>
            <td data-label="Khung lịch gốc">${esc(sw.scheduleSummary || "")}</td>
          </tr>
        `;
      })
      .join("");

    const swapTableBlock =
      swapPlan.swaps && swapPlan.swaps.length
        ? `
          <details class="swap-details" ${state.useTeacherSwap ? "open" : ""}>
            <summary class="swap-details-summary">
              <span>Danh sách ${swapPlan.swaps.length} lớp học phần đổi giữa các GV</span>
              <span class="meta-subtle">${state.preferOriginalFirst ? "Ưu tiên bám sát Lịch gốc input" : "Tối ưu kết hợp sau cắt buổi"}</span>
            </summary>
            <div class="swap-table-wrap">
              <table class="responsive-table">
                <thead>
                  <tr>
                    <th>Môn học</th>
                    <th>Lớp</th>
                    <th class="num">Định mức</th>
                    <th>GV gốc</th>
                    <th>GV sau đổi</th>
                    <th>Khung lịch gốc</th>
                  </tr>
                </thead>
                <tbody>${swapRowsHtml}</tbody>
              </table>
            </div>
          </details>
        `
        : "";

    el.tabSuggest.innerHTML = `
      <div class="swap-panel">
        <div class="suggest-hero-left">
          <div class="swap-panel-top">
            <label class="suggest-toggle-label">
              <input id="chkUseTeacherSwap" type="checkbox" ${state.useTeacherSwap ? "checked" : ""} ${state.swapTeachers.length < 2 ? "disabled" : ""} />
              <span>Bước 1: Tự động đổi lớp học phần (cùng môn) giữa 2-3-4 GV</span>
            </label>
            <label class="check-chip">
              <input id="chkPreferOriginalFirst" type="checkbox" ${state.preferOriginalFirst ? "checked" : ""} />
              <span>Ưu tiên bám sát Lịch gốc input trước</span>
            </label>
          </div>
          <div class="swap-teachers-row">
            <span class="setting-sub">GV tham gia đổi lớp:</span>
            <div class="chip-group">${swapTeacherChips}</div>
          </div>
          <p class="suggest-hero-desc">${swapSummaryLine}</p>
        </div>
        ${swapTableBlock}
      </div>

      <div class="suggest-hero">
        <div class="suggest-hero-left">
          <label class="suggest-toggle-label">
            <input id="chkUseAutoSuggest" type="checkbox" ${state.useAutoSuggest ? "checked" : ""} />
            <span>Bước 2: Áp dụng gợi ý chọn buổi set lịch theo Định mức (phần dư thành buổi trống)</span>
          </label>
          <p class="suggest-hero-desc">${modeDesc}</p>
        </div>
        <div class="suggest-hero-actions">
          <button id="copyAutoToUserBtn" class="btn btn-sm" type="button" ${totalRules ? "" : "disabled"}>
            Sao chép gợi ý sang Cài đặt của tôi
          </button>
          <button id="openUserSplitsBtn" class="btn btn-sm btn-ghost" type="button">
            Mở Cài đặt cá nhân
          </button>
        </div>
      </div>

      <div class="suggest-kpi-row">${kpiCards}</div>

      <div class="pane-subbar">
        <span>Thứ tự ưu tiên từ <strong>#1</strong> trở đi: xếp các lớp khung khít / ít lựa chọn / dễ đụng giờ trước, lớp dư nhiều buổi xếp sau để né trùng. Các buổi không chọn tự trở thành trống lịch.</span>
      </div>

      <table class="responsive-table">
        <thead>
          <tr>
            <th class="num">Ưu tiên</th>
            <th>GV</th>
            <th>Lớp</th>
            <th>Môn học</th>
            <th class="num">Định mức / Khung</th>
            <th class="num">Buổi set</th>
            <th class="num">Set tiết (Chênh)</th>
            <th>Phương án gợi ý</th>
            <th>Lý do ưu tiên</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      ${renderScheduleTextSummaryHtml()}
    `;

    bindScheduleTextCopy(el.tabSuggest);

    const persistTeacherSwap = () => {
      saveStorage(TEACHER_SWAP_STORAGE_KEY, {
        useTeacherSwap: state.useTeacherSwap,
        preferOriginalFirst: state.preferOriginalFirst,
        swapTeachers: state.swapTeachers,
      });
    };

    const chkSwap = document.getElementById("chkUseTeacherSwap");
    if (chkSwap) {
      chkSwap.addEventListener("change", () => {
        state.useTeacherSwap = chkSwap.checked;
        persistTeacherSwap();
        recomputeAndRender();
        showToast(
          state.useTeacherSwap
            ? `Đã bật tự động đổi lớp cùng môn giữa ${state.swapTeachers.join(", ")}.`
            : "Đã tắt tự động đổi lớp giữa các GV (quay về phân công gốc)."
        );
      });
    }

    const chkOrig = document.getElementById("chkPreferOriginalFirst");
    if (chkOrig) {
      chkOrig.addEventListener("change", () => {
        state.preferOriginalFirst = chkOrig.checked;
        persistTeacherSwap();
        recomputeAndRender();
      });
    }

    el.tabSuggest.querySelectorAll("input[data-swap-teacher]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const next = [];
        el.tabSuggest
          .querySelectorAll("input[data-swap-teacher]:checked")
          .forEach((c) => {
            const name = c.dataset.swapTeacher || c.value;
            if (validTeacherSet.has(name) && !next.includes(name)) next.push(name);
          });
        state.swapTeachers = next;
        if (state.swapTeachers.length < 2) state.useTeacherSwap = false;
        persistTeacherSwap();
        recomputeAndRender();
      });
    });

    const chkAuto = document.getElementById("chkUseAutoSuggest");
    if (chkAuto) {
      chkAuto.addEventListener("change", () => {
        state.useAutoSuggest = chkAuto.checked;
        saveStorage(AUTO_SUGGEST_STORAGE_KEY, state.useAutoSuggest);
        recomputeAndRender();
        showToast(
          state.useAutoSuggest
            ? "Đã bật Gợi ý phân bổ tự động của App."
            : "Đã tắt gợi ý App, quay về Cài đặt cá nhân của bạn."
        );
      });
    }
    const copyBtn = document.getElementById("copyAutoToUserBtn");
    if (copyBtn) copyBtn.addEventListener("click", copyAutoPlanToUserSplits);
    const openSplitsBtn = document.getElementById("openUserSplitsBtn");
    if (openSplitsBtn) {
      openSplitsBtn.addEventListener("click", () => {
        state.settingsOpen = true;
        if (el.splitsDetails) el.splitsDetails.open = true;
        renderSettingsPanel();
      });
    }
  }

  function renderActiveViews(tabList) {
    const targets = Array.isArray(tabList)
      ? tabList
      : ["grid", "suggest", "stats", "conflicts"];
    for (const tab of targets) {
      dirtyTabs[tab] = true;
    }
    renderTabIfNeeded(state.activeTab);
  }

  function renderAll() {
    applyTheme();
    updateFileBadges();
    renderSettingsPanel();
    renderMetaAndWarnings();
    renderWorkspaceBar();
    renderActiveViews();
    if (el.exportXlsxBtn) {
      el.exportXlsxBtn.disabled = !state.data;
    }
  }

  // Event listeners
  if (el.themeToggleBtn) {
    el.themeToggleBtn.addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(THEME_STORAGE_KEY, state.theme);
      } catch (_) {}
      applyTheme();
      announce(state.theme === "dark" ? "Đã bật chế độ Tối" : "Đã bật chế độ Sáng");
    });
  }

  el.toggleSettingsBtn.addEventListener("click", () => {
    state.settingsOpen = !state.settingsOpen;
    renderSettingsPanel();
  });

  el.dismissErrorBtn.addEventListener("click", hideError);

  el.dismissWarningBtn.addEventListener("click", () => {
    state.warningDismissed = true;
    renderMetaAndWarnings();
  });

  el.fileInput.addEventListener("change", (e) => {
    if (e.target.files.length) handleFiles(e.target.files);
    e.target.value = "";
  });

  let dragDepth = 0;
  window.addEventListener("dragenter", (e) => {
    if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files")) {
      dragDepth += 1;
      el.globalDropOverlay.classList.remove("hidden");
    }
  });
  window.addEventListener("dragover", (e) => e.preventDefault());
  window.addEventListener("dragleave", () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) el.globalDropOverlay.classList.add("hidden");
  });
  window.addEventListener("drop", (e) => {
    e.preventDefault();
    dragDepth = 0;
    el.globalDropOverlay.classList.add("hidden");
    if (e.dataTransfer && e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  });

  if (el.chkAllowSat) {
    el.chkAllowSat.addEventListener("change", () => {
      state.allowSat = el.chkAllowSat.checked;
      saveStorage(SWAP_OPTS_STORAGE_KEY, { allowSat: state.allowSat, allowSun: state.allowSun });
      recomputeAndRender();
    });
  }
  if (el.chkAllowSun) {
    el.chkAllowSun.addEventListener("change", () => {
      state.allowSun = el.chkAllowSun.checked;
      saveStorage(SWAP_OPTS_STORAGE_KEY, { allowSat: state.allowSat, allowSun: state.allowSun });
      recomputeAndRender();
    });
  }

  if (el.paletteSelect) {
    el.paletteSelect.addEventListener("change", () => {
      state.paletteKey = el.paletteSelect.value;
      try {
        localStorage.setItem(PALETTE_STORAGE_KEY, state.paletteKey);
      } catch (_) {}
      renderAll();
    });
  }

  el.splitTeacher.addEventListener("change", () => {
    populateSplitDropdowns(el.splitTeacher.value, undefined, "");
  });
  el.splitSubject.addEventListener("change", () => {
    populateSplitDropdowns(el.splitTeacher.value, el.splitSubject.value, "");
  });
  el.splitValue.addEventListener("input", () => setSplitFormError(""));

  el.splitFormWrap.addEventListener("submit", (e) => {
    e.preventDefault();
    setSplitFormError("");
    const teacher = el.splitTeacher.value;
    const subject = el.splitSubject.value;
    const classNorm = el.splitClass.value;
    const mode = el.splitMode.value;
    const rawVal = el.splitValue.value.trim();
    const note = el.splitNote.value.trim();

    if (!teacher || !subject || !rawVal) {
      setSplitFormError("Vui lòng chọn GV, Môn và nhập Giá trị chia lớp (VD: 4, 3-6 hoặc 28-31).");
      return;
    }

    const isEditing = state.editingSplitIdx !== null;
    const existing = isEditing ? state.sessionSplits[state.editingSplitIdx] : null;
    const rule = {
      id: existing ? existing.id : "rule-" + Date.now(),
      enabled: existing ? existing.enabled !== false : true,
      teacher,
      subject,
      classNorm,
      mode,
      note,
    };

    if (mode === "last_n" || mode === "first_n") {
      const n = parseInt(rawVal, 10);
      if (!n || n < 1) {
        setSplitFormError("Số buổi phải là số nguyên dương lớn hơn 0 (VD: 4).");
        return;
      }
      rule.count = n;
    } else if (mode === "range_n") {
      const m = /^(\d+)\s*[-–]\s*(\d+)$/.exec(rawVal);
      if (!m) {
        setSplitFormError("Kiểu 'Từ buổi..đến buổi' cần nhập dạng số-số (VD: 3-6).");
        return;
      }
      rule.from = parseInt(m[1], 10);
      rule.to = parseInt(m[2], 10);
    } else if (mode === "weeks") {
      rule.weeksExpr = rawVal;
    }

    if (isEditing) {
      if (
        existing &&
        Array.isArray(existing.excludeSlots) &&
        existing.excludeSlots.length &&
        existing.teacher === teacher &&
        existing.subject === subject &&
        (existing.classNorm || "") === (classNorm || "") &&
        existing.mode === mode
      ) {
        rule.excludeSlots = existing.excludeSlots.slice();
      }
      state.sessionSplits[state.editingSplitIdx] = rule;
      state.editingSplitIdx = null;
      showToast("Đã lưu thay đổi điều kiện phân chia lớp.");
    } else {
      state.sessionSplits.push(rule);
      showToast("Đã thêm điều kiện phân chia lớp.");
    }

    saveStorage(SPLITS_STORAGE_KEY, state.sessionSplits);
    el.splitValue.value = "";
    el.splitNote.value = "";
    updateSplitFormModeUI();
    recomputeAndRender();
  });

  el.cancelSplitEditBtn.addEventListener("click", cancelEditSplit);

  el.resetSplitsBtn.addEventListener("click", () => {
    state.editingSplitIdx = null;
    setSplitFormError("");
    state.sessionSplits = JSON.parse(JSON.stringify(rules.sessionSplits || []));
    saveStorage(SPLITS_STORAGE_KEY, state.sessionSplits);
    el.splitValue.value = "";
    el.splitNote.value = "";
    updateSplitFormModeUI();
    recomputeAndRender();
    showToast("Đã khôi phục điều kiện phân chia mặc định.");
  });

  el.weekSelect.addEventListener("change", (e) => {
    state.selectedWeek = e.target.value;
    if (IS_SINGLE_TEACHER && state.activeTab === "suggest" && state.selectedWeek !== "ALL") {
      switchTab("grid");
    }
    renderActiveViews(["grid", "conflicts"]);
  });

  el.prevWeekBtn.addEventListener("click", () => stepWeek(-1));
  el.nextWeekBtn.addEventListener("click", () => stepWeek(1));

  // ARIA tabs arrow-key roving focus + global week navigation shortcuts
  const tabBtns = Array.from(document.querySelectorAll(".tab-btn"));
  tabBtns.forEach((btn, idx) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    btn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        e.stopPropagation();
        const nextIdx = (idx + (e.key === "ArrowRight" ? 1 : -1) + tabBtns.length) % tabBtns.length;
        tabBtns[nextIdx].focus();
        switchTab(tabBtns[nextIdx].dataset.tab);
      }
    });
  });

  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (e.key === "Escape") {
      const inputType = tag === "INPUT" ? String(e.target.type || "").toLowerCase() : "";
      const isTypingInput =
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        (tag === "INPUT" && !["checkbox", "radio", "button", "submit"].includes(inputType));
      if (isTypingInput) return;
      e.preventDefault();
      if (state.editingSplitIdx !== null) {
        cancelEditSplit();
      } else {
        state.settingsOpen = !state.settingsOpen;
        renderSettingsPanel();
      }
      return;
    }
    if (["INPUT", "SELECT", "TEXTAREA"].includes(tag)) return;
    if (e.target && e.target.getAttribute && e.target.getAttribute("role") === "tab") return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepWeek(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepWeek(1);
    } else if (e.key === "Home") {
      e.preventDefault();
      state.selectedWeek = "ALL";
      el.weekSelect.value = "ALL";
      renderActiveViews(["grid", "conflicts"]);
    }
  });

  if (el.exportModeSelect) {
    el.exportModeSelect.addEventListener("change", () => {
      state.exportMode = el.exportModeSelect.value === "original" ? "original" : "applied";
      saveStorage(EXPORT_MODE_STORAGE_KEY, state.exportMode);
      showToast(
        state.exportMode === "original"
          ? "Chế độ xuất Excel: Theo Lịch gốc (file input, không áp dụng chia buổi)."
          : "Chế độ xuất Excel: Theo tùy chọn đang bật trên App."
      );
    });
  }

  el.exportXlsxBtn.addEventListener("click", async () => {
    if (!state.data) {
      showError("Chưa có dữ liệu để xuất Excel.");
      return;
    }
    hideError();
    el.exportXlsxBtn.disabled = true;
    const isOriginal = state.exportMode === "original";
    setLoading(
      true,
      isOriginal
        ? "Đang chuẩn bị và xuất Excel theo Lịch gốc..."
        : "Đang chuẩn bị và xuất Excel theo tùy chọn App..."
    );
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
    try {
      const tplBuf = await ensureTemplateBuffer();
      const origTeachers = IS_SINGLE_TEACHER ? [SINGLE_TEACHER] : rules.teachers.slice();
      const exportPayload = isOriginal
        ? window.HK2Engine.recomputePayload(state.baseData, rules, {
            activeTeachers: origTeachers,
            sessionSplits: [],
            useAutoSuggest: false,
            useTeacherSwap: false,
            allowSat: state.allowSat,
            allowSun: state.allowSun,
          })
        : state.data;
      const exportSheetTeachers = isOriginal ? origTeachers : state.sheetTeachers;
      const exportOpts = { sheetTeachers: exportSheetTeachers, exportMode: state.exportMode };

      let outBuf;
      const canUseWorker =
        typeof Worker === "function" &&
        typeof location !== "undefined" &&
        location.protocol !== "file:";
      if (canUseWorker) {
        try {
          outBuf = await exportWithWorker(tplBuf, exportPayload, exportOpts);
        } catch (_) {
          await ensureExcelRuntime();
          outBuf = await window.HK2ExcelIO.exportColoredExcelBuffer(
            window.ExcelJS,
            tplBuf,
            exportPayload,
            rules,
            exportOpts
          );
        }
      } else {
        await ensureExcelRuntime();
        outBuf = await window.HK2ExcelIO.exportColoredExcelBuffer(
          window.ExcelJS,
          tplBuf,
          exportPayload,
          rules,
          exportOpts
        );
      }
      const ts = window.HK2Engine.formatTimestamp(new Date());
      const prefixTag = IS_SINGLE_TEACHER ? `${SINGLE_TEACHER}_` : "";
      const fname = isOriginal
        ? `01-LỊCH-GỐC_${prefixTag}LichGoc_${ts}.xlsx`
        : `01-LỊCH-GỐC_${prefixTag}TuyChonApp_${ts}.xlsx`;
      downloadBlob(
        new Blob([outBuf], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
        fname
      );
      showToast(`Đã xuất file ${fname}`);
    } catch (err) {
      showError(`Lỗi khi xuất Excel: ${err && err.message ? err.message : String(err)}`);
    } finally {
      setLoading(false);
      el.exportXlsxBtn.disabled = false;
    }
  });

  function serializeSettings() {
    return JSON.stringify(
      {
        _app: "tdyclass-hk2-settings",
        version: 1,
        activeTeachers: state.activeTeachers.slice(),
        sheetTeachers: state.sheetTeachers.slice(),
        allowSat: Boolean(state.allowSat),
        allowSun: Boolean(state.allowSun),
        useAutoSuggest: Boolean(state.useAutoSuggest),
        useTeacherSwap: Boolean(state.useTeacherSwap),
        preferOriginalFirst: Boolean(state.preferOriginalFirst),
        swapTeachers: state.swapTeachers.slice(),
        requireCsskFirst2w: Boolean(state.requireCsskFirst2w),
        avoidTtcdBatchStartMonAm: Boolean(state.avoidTtcdBatchStartMonAm),
        avoidTtcdBatchEndFriPm: Boolean(state.avoidTtcdBatchEndFriPm),
        avoidTtcdFull: Boolean(state.avoidTtcdFull),
        requireHs13PreTtcd: Boolean(state.requireHs13PreTtcd),
        preferDs14Early: Boolean(state.preferDs14Early),
        preferDs15Late: Boolean(state.preferDs15Late),
        preferKhtnAfterDs14: Boolean(state.preferKhtnAfterDs14),
        preferKhtnLate: Boolean(state.preferKhtnLate),
        avoidAfterHours3ShiftDay: Boolean(state.avoidAfterHours3ShiftDay),
        avoidPreTetW22: Boolean(state.avoidPreTetW22),
        avoidTtcdMonAm: Boolean(state.avoidTtcdMonAm),
        avoidTtcdFriPm: Boolean(state.avoidTtcdFriPm),
        requirePreTtcd: Boolean(state.requireCsskFirst2w || state.requireHs13PreTtcd),
        exportMode: state.exportMode,
        paletteKey: state.paletteKey,
        theme: state.theme,
        sessionSplits: state.sessionSplits.map((r) => ({ ...r })),
      },
      null,
      2
    );
  }

  function applySettingsJson(rawText) {
    const txt = String(rawText || "").trim();
    if (!txt) {
      return { ok: false, error: "Chưa có dữ liệu cài đặt để dán." };
    }
    let obj;
    try {
      obj = JSON.parse(txt);
    } catch (_) {
      return { ok: false, error: "Chuỗi dán vào không phải JSON hợp lệ." };
    }
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
      return { ok: false, error: "Định dạng cài đặt phải là đối tượng JSON." };
    }
    const recognizedKeys = [
      "activeTeachers",
      "sheetTeachers",
      "allowSat",
      "allowSun",
      "useAutoSuggest",
      "useTeacherSwap",
      "preferOriginalFirst",
      "swapTeachers",
      "requireCsskFirst2w",
      "avoidTtcdBatchStartMonAm",
      "avoidTtcdBatchEndFriPm",
      "avoidTtcdFull",
      "requireHs13PreTtcd",
      "preferDs14Early",
      "preferDs15Late",
      "preferKhtnAfterDs14",
      "preferKhtnLate",
      "avoidAfterHours3ShiftDay",
      "avoidPreTetW22",
      "avoidTtcdMonAm",
      "avoidTtcdFriPm",
      "requirePreTtcd",
      "exportMode",
      "paletteKey",
      "theme",
      "sessionSplits",
    ];
    if (!recognizedKeys.some((k) => Object.prototype.hasOwnProperty.call(obj, k))) {
      return {
        ok: false,
        error: "JSON không chứa khóa cài đặt hợp lệ của ứng dụng Lịch giảng HK2.",
      };
    }

    if (!IS_SINGLE_TEACHER && Array.isArray(obj.activeTeachers)) {
      state.activeTeachers = sanitizeTeacherList(obj.activeTeachers, []);
    }
    if (!IS_SINGLE_TEACHER && Array.isArray(obj.sheetTeachers)) {
      state.sheetTeachers = sanitizeTeacherList(obj.sheetTeachers, []);
    }
    if (typeof obj.allowSat === "boolean") state.allowSat = obj.allowSat;
    if (typeof obj.allowSun === "boolean") state.allowSun = obj.allowSun;
    if (typeof obj.useAutoSuggest === "boolean") state.useAutoSuggest = obj.useAutoSuggest;
    if (!IS_SINGLE_TEACHER && typeof obj.useTeacherSwap === "boolean") {
      state.useTeacherSwap = obj.useTeacherSwap;
    }
    if (typeof obj.preferOriginalFirst === "boolean") {
      state.preferOriginalFirst = obj.preferOriginalFirst;
    }
    if (!IS_SINGLE_TEACHER && Array.isArray(obj.swapTeachers)) {
      state.swapTeachers = sanitizeTeacherList(obj.swapTeachers, rules.teachers || []);
      if (state.swapTeachers.length < 2) state.useTeacherSwap = false;
    }
    if (typeof obj.requireCsskFirst2w === "boolean") {
      state.requireCsskFirst2w = obj.requireCsskFirst2w;
    }
    if (typeof obj.avoidTtcdBatchStartMonAm === "boolean") {
      state.avoidTtcdBatchStartMonAm = obj.avoidTtcdBatchStartMonAm;
    }
    if (typeof obj.avoidTtcdBatchEndFriPm === "boolean") {
      state.avoidTtcdBatchEndFriPm = obj.avoidTtcdBatchEndFriPm;
    }
    if (typeof obj.avoidTtcdFull === "boolean") state.avoidTtcdFull = obj.avoidTtcdFull;
    if (typeof obj.requireHs13PreTtcd === "boolean") {
      state.requireHs13PreTtcd = obj.requireHs13PreTtcd;
    }
    if (typeof obj.preferDs14Early === "boolean") {
      state.preferDs14Early = obj.preferDs14Early;
    }
    if (typeof obj.preferDs15Late === "boolean") {
      state.preferDs15Late = obj.preferDs15Late;
    }
    if (typeof obj.preferKhtnAfterDs14 === "boolean") {
      state.preferKhtnAfterDs14 = obj.preferKhtnAfterDs14;
    }
    if (typeof obj.preferKhtnLate === "boolean") {
      state.preferKhtnLate = obj.preferKhtnLate;
    }
    if (typeof obj.avoidAfterHours3ShiftDay === "boolean") {
      state.avoidAfterHours3ShiftDay = obj.avoidAfterHours3ShiftDay;
    }
    if (typeof obj.avoidPreTetW22 === "boolean") {
      state.avoidPreTetW22 = obj.avoidPreTetW22;
    }
    if (typeof obj.avoidTtcdMonAm === "boolean") state.avoidTtcdMonAm = obj.avoidTtcdMonAm;
    if (typeof obj.avoidTtcdFriPm === "boolean") state.avoidTtcdFriPm = obj.avoidTtcdFriPm;
    if (typeof obj.requirePreTtcd === "boolean") {
      state.requirePreTtcd = obj.requirePreTtcd;
      if (typeof obj.requireCsskFirst2w !== "boolean") {
        state.requireCsskFirst2w = obj.requirePreTtcd;
      }
      if (typeof obj.requireHs13PreTtcd !== "boolean") {
        state.requireHs13PreTtcd = obj.requirePreTtcd;
      }
    }
    if (obj.exportMode === "applied" || obj.exportMode === "original") {
      state.exportMode = obj.exportMode;
    }
    if (typeof obj.paletteKey === "string" && hasOwn(PALETTES, obj.paletteKey)) {
      state.paletteKey = obj.paletteKey;
    }
    if (obj.theme === "light" || obj.theme === "dark") {
      state.theme = obj.theme;
    }
    if (Array.isArray(obj.sessionSplits)) {
      const validModes = new Set(["last_n", "first_n", "range_n", "weeks"]);
      const cleaned = [];
      for (let i = 0; i < obj.sessionSplits.length; i++) {
        const r = obj.sessionSplits[i];
        if (!r || typeof r !== "object") continue;
        if (!validTeacherSet.has(r.teacher) || !r.subject || !validModes.has(r.mode)) continue;
        const item = {
          id: typeof r.id === "string" && r.id ? r.id : `rule-paste-${Date.now()}-${i}`,
          enabled: r.enabled !== false,
          teacher: r.teacher,
          subject: String(r.subject).trim(),
          classNorm: r.classNorm ? String(r.classNorm).trim() : "",
          mode: r.mode,
          note: r.note ? String(r.note).trim() : "",
        };
        if (r.mode === "last_n" || r.mode === "first_n") {
          const cnt = parseInt(r.count, 10);
          if (!cnt || cnt < 1) continue;
          item.count = cnt;
        } else if (r.mode === "range_n") {
          const fr = parseInt(r.from, 10);
          const to = parseInt(r.to, 10);
          if (!fr || !to || fr < 1 || to < fr) continue;
          item.from = fr;
          item.to = to;
        } else if (r.mode === "weeks") {
          if (!r.weeksExpr) continue;
          item.weeksExpr = String(r.weeksExpr).trim();
        }
        if (Array.isArray(r.excludeSlots) && r.excludeSlots.length) {
          const exClean = r.excludeSlots
            .map((s) => String(s || "").trim())
            .filter((s) => /^\d{1,2}\|(?:[2-7]|CN)\|(?:SÁNG|CHIỀU|TỐI)$/.test(s));
          if (exClean.length) item.excludeSlots = exClean;
        }
        cleaned.push(item);
      }
      state.sessionSplits = cleaned;
    }

    state.editingSplitIdx = null;
    saveStorage(TEACHERS_STORAGE_KEY, {
      activeTeachers: state.activeTeachers,
      sheetTeachers: state.sheetTeachers,
    });
    saveStorage(SWAP_OPTS_STORAGE_KEY, {
      allowSat: state.allowSat,
      allowSun: state.allowSun,
    });
    saveStorage(AUTO_SUGGEST_STORAGE_KEY, state.useAutoSuggest);
    saveStorage(TEACHER_SWAP_STORAGE_KEY, {
      useTeacherSwap: state.useTeacherSwap,
      preferOriginalFirst: state.preferOriginalFirst,
      swapTeachers: state.swapTeachers,
    });
    saveStorage(TTCD_PREFS_STORAGE_KEY, {
      requireCsskFirst2w: state.requireCsskFirst2w,
      avoidTtcdBatchStartMonAm: state.avoidTtcdBatchStartMonAm,
      avoidTtcdBatchEndFriPm: state.avoidTtcdBatchEndFriPm,
      avoidTtcdFull: state.avoidTtcdFull,
      requireHs13PreTtcd: state.requireHs13PreTtcd,
      preferDs14Early: state.preferDs14Early,
      preferDs15Late: state.preferDs15Late,
      preferKhtnAfterDs14: state.preferKhtnAfterDs14,
      preferKhtnLate: state.preferKhtnLate,
      avoidAfterHours3ShiftDay: state.avoidAfterHours3ShiftDay,
      avoidPreTetW22: state.avoidPreTetW22,
      avoidTtcdMonAm: state.avoidTtcdMonAm,
      avoidTtcdFriPm: state.avoidTtcdFriPm,
      requirePreTtcd: state.requireCsskFirst2w || state.requireHs13PreTtcd,
    });
    saveStorage(EXPORT_MODE_STORAGE_KEY, state.exportMode);
    saveStorage(SPLITS_STORAGE_KEY, state.sessionSplits);
    try {
      localStorage.setItem(PALETTE_STORAGE_KEY, state.paletteKey);
      localStorage.setItem(THEME_STORAGE_KEY, state.theme);
    } catch (_) {}

    recomputeAndRender();
    const gvLbl = state.activeTeachers.length ? state.activeTeachers.join(", ") : "0 GV";
    const summary = `Đã áp dụng cài đặt (${gvLbl}, T7: ${state.allowSat ? "bật" : "tắt"}, CN: ${state.allowSun ? "bật" : "tắt"}, ${state.sessionSplits.length} chia lớp).`;
    return { ok: true, summary };
  }

  async function copyTextWithFallback(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // Fallback below for file:/// or restricted origins
      }
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return Boolean(ok);
    } catch (_) {
      return false;
    }
  }

  function initSettingsTransferUI() {
    const inner = el.settingsPanel && el.settingsPanel.querySelector(".settings-inner");
    if (!inner || document.getElementById("settingsTransferBar")) return;

    const wrap = document.createElement("div");
    wrap.id = "settingsTransferBar";
    wrap.className = "settings-transfer-bar";
    const transferNum = IS_SINGLE_TEACHER ? "4" : "5";
    const transferHint = IS_SINGLE_TEACHER
      ? "Chuyển nhanh tùy chọn TTCĐ, T7/CN, bảng màu, Sáng/Tối và điều kiện chia lớp sang máy khác."
      : "Chuyển nhanh GV chọn, T7/CN, bảng màu, Sáng/Tối và điều kiện chia lớp sang máy khác.";
    wrap.innerHTML = `
      <div class="settings-transfer-row">
        <div class="settings-transfer-info">
          <span class="setting-label">${transferNum}. Sao chép và dán cài đặt</span>
          <span class="setting-hint">${transferHint}</span>
        </div>
        <div class="settings-transfer-actions">
          <button id="copySettingsBtn" class="btn btn-sm" type="button">Sao chép cài đặt</button>
          <button id="pasteSettingsBtn" class="btn btn-sm" type="button">Dán cài đặt</button>
        </div>
      </div>
      <div id="settingsTransferBox" class="settings-transfer-box hidden">
        <label class="setting-sub" for="settingsTransferInput">Dán chuỗi JSON cài đặt (Ctrl+V) rồi bấm Áp dụng:</label>
        <textarea id="settingsTransferInput" class="settings-transfer-input" rows="4" spellcheck="false" placeholder='{"_app":"tdyclass-hk2-settings","version":1,...}' aria-describedby="settingsTransferError"></textarea>
        <div class="settings-transfer-box-actions">
          <button id="applyTransferBtn" class="btn btn-sm" type="button">Áp dụng cài đặt</button>
          <button id="closeTransferBtn" class="btn btn-sm btn-ghost" type="button">Đóng</button>
          <span id="settingsTransferError" class="field-error hidden" role="alert"></span>
        </div>
      </div>
    `;
    inner.appendChild(wrap);

    const copyBtn = document.getElementById("copySettingsBtn");
    const pasteBtn = document.getElementById("pasteSettingsBtn");
    const box = document.getElementById("settingsTransferBox");
    const input = document.getElementById("settingsTransferInput");
    const applyBtn = document.getElementById("applyTransferBtn");
    const closeBtn = document.getElementById("closeTransferBtn");
    const errEl = document.getElementById("settingsTransferError");

    const setTransferErr = (msg) => {
      if (!msg) {
        errEl.textContent = "";
        errEl.classList.add("hidden");
        input.removeAttribute("aria-invalid");
      } else {
        errEl.textContent = msg;
        errEl.classList.remove("hidden");
        input.setAttribute("aria-invalid", "true");
      }
    };

    copyBtn.addEventListener("click", async () => {
      setTransferErr("");
      const json = serializeSettings();
      const copied = await copyTextWithFallback(json);
      if (copied) {
        showToast("Đã sao chép toàn bộ cài đặt (JSON) vào clipboard.");
      } else {
        box.classList.remove("hidden");
        input.value = json;
        input.focus();
        input.select();
        showToast("Trình duyệt chặn clipboard tự động. Nhấn Ctrl+C trong ô để sao chép.");
      }
    });

    pasteBtn.addEventListener("click", async () => {
      setTransferErr("");
      if (navigator.clipboard && typeof navigator.clipboard.readText === "function") {
        try {
          const clipText = await navigator.clipboard.readText();
          if (clipText && clipText.trim()) {
            const res = applySettingsJson(clipText);
            if (res.ok) {
              box.classList.add("hidden");
              input.value = "";
              showToast(res.summary);
              return;
            }
          }
        } catch (_) {
          // Blocked on file:/// or denied permission -> fall through to manual paste box
        }
      }
      box.classList.remove("hidden");
      input.focus();
      input.select();
    });

    const handleApply = () => {
      setTransferErr("");
      const res = applySettingsJson(input.value);
      if (!res.ok) {
        setTransferErr(res.error);
        input.focus();
        return;
      }
      box.classList.add("hidden");
      input.value = "";
      showToast(res.summary);
    };

    applyBtn.addEventListener("click", handleApply);
    closeBtn.addEventListener("click", () => {
      setTransferErr("");
      box.classList.add("hidden");
    });
    input.addEventListener("input", () => setTransferErr(""));
    input.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        handleApply();
      } else if (e.key === "Escape") {
        e.stopPropagation();
        setTransferErr("");
        box.classList.add("hidden");
      }
    });
  }

  function syncStickyHeaderOffset() {
    const bar = document.querySelector(".way-topbar, .workspace-bar");
    if (!bar) return;
    const subbar = document.querySelector(".way-subbar");
    const topH = Math.round(bar.getBoundingClientRect().height);
    const subH = subbar ? Math.round(subbar.getBoundingClientRect().height) : 0;
    document.documentElement.style.setProperty("--sticky-topbar-h", `${topH}px`);
    document.documentElement.style.setProperty("--sticky-header-top", `${topH + subH}px`);
  }

  async function unlockPrivateData() {
    if (!el.privateSecretInput || !el.unlockPrivateBtn) return;
    const secret = el.privateSecretInput.value.trim();
    if (!secret) {
      if (el.privateUnlockStatus) el.privateUnlockStatus.textContent = "Vui lòng nhập khóa secret.";
      return;
    }
    hideError();
    el.unlockPrivateBtn.disabled = true;
    setLoading(true, "Đang xác thực khóa bí mật và tải dữ liệu gốc...");
    try {
      const resp = await fetch("/api/private-data", {
        method: "POST",
        cache: "no-store",
        headers: { "X-Access-Secret": secret },
      });
      if (!resp.ok) {
        let msg = `Mở khóa thất bại (HTTP ${resp.status}).`;
        if (resp.status === 401) msg = "Sai khóa secret.";
        else if (resp.status === 404 || resp.status === 503) {
          msg = "Server chưa cấu hình dữ liệu riêng (KV/Secret). Hãy kéo thả file .xlsx thực tế.";
        }
        if (el.privateUnlockStatus) el.privateUnlockStatus.textContent = msg;
        showError(msg);
        return;
      }
      const bundle = await resp.json();
      if (!bundle || !bundle.hk2Data) {
        throw new Error("Phản hồi dữ liệu riêng không hợp lệ.");
      }
      const nextBase = Sec.sanitizeBaseData(bundle.hk2Data, rules);
      if (bundle.khdt && typeof bundle.khdt === "object") {
        window.HK2_KHDT = bundle.khdt;
        nextBase.khdtCalendar = bundle.khdt;
      }
      if (bundle.templateB64) {
        const tplBuf = Sec.base64ToArrayBuffer(bundle.templateB64);
        if (tplBuf) {
          state.lichGocBuffer = tplBuf;
          state.lichGocWb = null;
          embeddedTemplateName = bundle.templateName || "01-LỊCH-GỐC.xlsx";
          state.lichGocName = `${embeddedTemplateName} (đã mở khóa)`;
        }
      }
      state.baseData = nextBase;
      state.privateUnlocked = true;
      state.selectedWeek = "ALL";
      state.warningDismissed = false;
      el.privateSecretInput.value = "";
      if (el.privateUnlockStatus) {
        el.privateUnlockStatus.textContent = "Đã mở khóa dữ liệu gốc (chỉ lưu trong phiên hiện tại).";
      }
      recomputeAndRender();
      showToast("Đã mở khóa dữ liệu lịch giảng gốc thành công.");
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      if (el.privateUnlockStatus) el.privateUnlockStatus.textContent = msg;
      showError(`Lỗi mở khóa dữ liệu gốc: ${msg}`);
    } finally {
      setLoading(false);
      el.unlockPrivateBtn.disabled = false;
    }
  }

  function initPrivateUnlockUI() {
    if (!el.privateUnlockBox) return;
    const isHttp = typeof location !== "undefined" && location.protocol !== "file:";
    el.privateUnlockBox.classList.toggle("hidden", !isHttp);
    if (!isHttp) return;
    if (el.unlockPrivateBtn) {
      el.unlockPrivateBtn.addEventListener("click", unlockPrivateData);
    }
    if (el.privateSecretInput) {
      el.privateSecretInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          unlockPrivateData();
        }
      });
    }
  }

  initPrivateUnlockUI();
  initSettingsTransferUI();
  syncStickyHeaderOffset();
  window.addEventListener("resize", syncStickyHeaderOffset);
  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(syncStickyHeaderOffset);
    const stickyBar = document.querySelector(".way-topbar, .workspace-bar");
    const stickySub = document.querySelector(".way-subbar");
    if (stickyBar) ro.observe(stickyBar);
    if (stickySub) ro.observe(stickySub);
  }
  switchTab(state.activeTab);
  recomputeAndRender();
  syncStickyHeaderOffset();
})();
