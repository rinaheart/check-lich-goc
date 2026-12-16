(function (root) {
  "use strict";

  const MAX_FILES_PER_DROP = 5;
  const MAX_XLSX_BYTES = 15 * 1024 * 1024;
  const MAX_JSON_BYTES = 5 * 1024 * 1024;
  const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
  const scriptPromises = new Map();

  function hasOwn(obj, key) {
    if (!obj || typeof obj !== "object") return false;
    if (FORBIDDEN_KEYS.has(String(key))) return false;
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeSheetText(val) {
    const s = String(val ?? "");
    return /^[\t\r\n ]*[=+\-@]|^[\t\r]/.test(s) ? `'${s}` : s;
  }

  function csvCell(val) {
    return `"${safeSheetText(val).replace(/"/g, '""')}"`;
  }

  function safeStr(val, maxLen = 500) {
    if (val === null || val === undefined) return "";
    const s = String(val).normalize("NFC");
    return s.length > maxLen ? s.slice(0, maxLen) : s;
  }

  function safeInt(val, fallback = 0) {
    const n = Number(val);
    return Number.isFinite(n) ? Math.trunc(n) : fallback;
  }

  function safeNum(val, fallback = 0) {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function safeIntArray(arr, min = 1, max = 53) {
    if (!Array.isArray(arr)) return [];
    const out = [];
    for (let i = 0; i < arr.length; i++) {
      const n = safeInt(arr[i], NaN);
      if (Number.isFinite(n) && n >= min && n <= max) out.push(n);
    }
    return out;
  }

  function base64ToArrayBuffer(b64) {
    if (!b64 || typeof b64 !== "string") return null;
    try {
      const bin = atob(b64);
      const len = bin.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
      return bytes.buffer;
    } catch (_) {
      return null;
    }
  }

  function loadScriptOnce(src, globalCheck) {
    if (typeof globalCheck === "function" && globalCheck()) {
      return Promise.resolve();
    }
    if (scriptPromises.has(src)) {
      return scriptPromises.get(src);
    }
    const p = new Promise((resolve, reject) => {
      if (typeof document === "undefined") {
        reject(new Error(`Không thể nạp script trong môi trường này: ${src}`));
        return;
      }
      const s = document.createElement("script");
      s.src = src;
      s.async = false;
      s.onload = () => {
        if (typeof globalCheck === "function" && !globalCheck()) {
          scriptPromises.delete(src);
          reject(new Error(`Script nạp xong nhưng thiếu API kỳ vọng: ${src}`));
          return;
        }
        resolve();
      };
      s.onerror = () => {
        scriptPromises.delete(src);
        reject(new Error(`Không thể tải tài nguyên: ${src}`));
      };
      document.head.appendChild(s);
    });
    scriptPromises.set(src, p);
    return p;
  }

  function validateFileList(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) {
      return { ok: false, files: [], error: "Chưa chọn file nào." };
    }
    if (files.length > MAX_FILES_PER_DROP) {
      return {
        ok: false,
        files: [],
        error: `Chỉ cho phép kéo thả tối đa ${MAX_FILES_PER_DROP} file mỗi lượt.`,
      };
    }
    const valid = [];
    for (const file of files) {
      const name = safeStr(file && file.name, 260);
      const lower = name.toLowerCase();
      if (lower.endsWith(".xls") && !lower.endsWith(".xlsx")) {
        return {
          ok: false,
          files: [],
          error: `File "${name}" đang ở định dạng .xls cũ. Vui lòng mở bằng Excel và Save As sang .xlsx để đảm bảo an toàn khi xử lý trên trình duyệt.`,
        };
      }
      if (!lower.endsWith(".xlsx") && !lower.endsWith(".json")) {
        return {
          ok: false,
          files: [],
          error: `Định dạng không hỗ trợ: "${name}". Chỉ nhận file .xlsx hoặc .json.`,
        };
      }
      const limit = lower.endsWith(".json") ? MAX_JSON_BYTES : MAX_XLSX_BYTES;
      const size = Number(file.size || 0);
      if (size > limit) {
        const mb = (limit / (1024 * 1024)).toFixed(0);
        return {
          ok: false,
          files: [],
          error: `File "${name}" vượt quá giới hạn dung lượng (${mb} MB).`,
        };
      }
      valid.push(file);
    }
    return { ok: true, files: valid, error: "" };
  }

  function sanitizePlainObject(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const out = {};
    for (const k of Object.keys(raw)) {
      if (!FORBIDDEN_KEYS.has(k)) out[k] = raw[k];
    }
    return out;
  }

  function sanitizeBaseData(raw, rules) {
    const obj = sanitizePlainObject(raw);
    if (!obj) {
      throw new Error("Dữ liệu JSON phải là đối tượng hợp lệ.");
    }
    const rawBlocksIn = Array.isArray(obj.rawBlocks)
      ? obj.rawBlocks
      : Array.isArray(obj.blocks)
      ? obj.blocks
      : null;
    const rawAssignIn = Array.isArray(obj.allAssignments)
      ? obj.allAssignments
      : Array.isArray(obj.assignments)
      ? obj.assignments
      : null;
    if (!rawBlocksIn || !rawAssignIn) {
      throw new Error("JSON thiếu cấu trúc lịch giảng hợp lệ (rawBlocks/allAssignments).");
    }

    const validTeachers = new Set([
      ...(Array.isArray(rules && rules.teachers) ? rules.teachers : []),
      ...(Array.isArray(rules && rules.extraTeachers) ? rules.extraTeachers : []),
    ]);
    const sanitizeTeacher = (val) => {
      const t = safeStr(val, 60).trim();
      if (validTeachers.size && !validTeachers.has(t)) return "";
      return t;
    };

    const rawBlocks = [];
    for (let i = 0; i < rawBlocksIn.length && rawBlocks.length < 5000; i++) {
      const b = sanitizePlainObject(rawBlocksIn[i]);
      if (!b) continue;
      const teacher = sanitizeTeacher(b.teacher);
      if (!teacher) continue;
      const boundsIn = Array.isArray(b.bounds) && b.bounds.length === 4 ? b.bounds : [1, 1, 1, 1];
      const bounds = [
        Math.max(1, safeInt(boundsIn[0], 1)),
        Math.max(1, safeInt(boundsIn[1], 1)),
        Math.max(1, safeInt(boundsIn[2], 1)),
        Math.max(1, safeInt(boundsIn[3], 1)),
      ];
      const weeks = safeIntArray(b.weeks, 1, 53);
      const slots = safeIntArray(b.slots, 1, 15);
      const periodsPerWeek = Math.max(0, safeNum(b.periodsPerWeek, slots.length));
      rawBlocks.push({
        id: safeStr(b.id || `B_${i}`, 80),
        bounds,
        teacher,
        subject: safeStr(b.subject, 200),
        rawText: safeStr(b.rawText, 300),
        classNorm: safeStr(b.classNorm, 120),
        localGroup: safeStr(b.localGroup, 40),
        rawGroup: safeStr(b.rawGroup, 40),
        thu: safeStr(b.thu, 10),
        buoi: safeStr(b.buoi, 20),
        slots,
        periodsPerWeek,
        weeks,
        totalPeriods: safeNum(b.totalPeriods, periodsPerWeek * weeks.length),
        weekNote: safeStr(b.weekNote, 200),
        isConflict: false,
        conflictDetails: [],
      });
    }

    const allAssignments = [];
    for (let i = 0; i < rawAssignIn.length && allAssignments.length < 5000; i++) {
      const a = sanitizePlainObject(rawAssignIn[i]);
      if (!a) continue;
      const teacher = sanitizeTeacher(a.teacher);
      if (!teacher) continue;
      allAssignments.push({
        row: safeInt(a.row, i + 1),
        teacher,
        subject: safeStr(a.subject, 200),
        classRaw: safeStr(a.classRaw, 120),
        classNorm: safeStr(a.classNorm || a.classRaw, 120),
        lt: safeNum(a.lt, 0),
        th: safeNum(a.th, 0),
        total: safeNum(a.total, safeNum(a.lt, 0) + safeNum(a.th, 0)),
        note: safeStr(a.note, 300),
      });
    }

    const rawNonSched = Array.isArray(obj.allNonScheduleItems)
      ? obj.allNonScheduleItems
      : Array.isArray(obj.nonScheduleItems)
      ? obj.nonScheduleItems
      : [];
    const allNonScheduleItems = [];
    for (let i = 0; i < rawNonSched.length && allNonScheduleItems.length < 2000; i++) {
      const item = sanitizePlainObject(rawNonSched[i]);
      if (!item) continue;
      const teacher = sanitizeTeacher(item.teacher);
      if (!teacher) continue;
      allNonScheduleItems.push({
        row: safeInt(item.row, i + 1),
        teacher,
        subject: safeStr(item.subject, 200),
        classRaw: safeStr(item.classRaw, 120),
        classNorm: safeStr(item.classNorm || item.classRaw, 120),
        lt: safeNum(item.lt, 0),
        th: safeNum(item.th, 0),
        total: safeNum(item.total, 0),
        note: safeStr(item.note, 300),
      });
    }

    const rawClassBusy = Array.isArray(obj.classBusy) ? obj.classBusy : [];
    const classBusy = [];
    for (let i = 0; i < rawClassBusy.length && classBusy.length < 50000; i++) {
      const cb = rawClassBusy[i];
      if (typeof cb === "string") {
        classBusy.push(safeStr(cb, 160));
      } else if (cb && typeof cb === "object") {
        const cn = safeStr(cb.classNorm, 120);
        const wk = safeInt(cb.week, 0);
        const thu = safeStr(cb.thu, 10);
        const buoi = safeStr(cb.buoi, 20);
        if (cn && wk > 0 && thu && buoi) {
          classBusy.push(`${cn}|${wk}|${thu}|${buoi}`);
        }
      }
    }

    const rawTtcdAssign = Array.isArray(obj.ttcdAssignments) ? obj.ttcdAssignments : [];
    const ttcdAssignments = [];
    for (let i = 0; i < rawTtcdAssign.length && ttcdAssignments.length < 2000; i++) {
      const ta = sanitizePlainObject(rawTtcdAssign[i]);
      if (!ta) continue;
      const teacher = sanitizeTeacher(ta.teacher);
      if (!teacher) continue;
      ttcdAssignments.push({
        teacher,
        classRaw: safeStr(ta.classRaw, 120),
        classTokens: Array.isArray(ta.classTokens)
          ? ta.classTokens.map((x) => safeStr(x, 80)).filter(Boolean)
          : [],
        site: safeStr(ta.site, 160),
        weeksRaw: safeStr(ta.weeksRaw, 60),
        weeks: safeIntArray(ta.weeks, 1, 53),
      });
    }

    const src = sanitizePlainObject(obj.sourceFiles) || {};
    const sourceFiles = {
      lichGoc: safeStr(src.lichGoc || "JSON đã nạp", 160),
      phanGio: safeStr(src.phanGio || "JSON đã nạp", 160),
      khdt: safeStr(src.khdt || "", 160),
    };

    const out = {
      isDemo: Boolean(obj.isDemo),
      generatedAt: safeStr(obj.generatedAt, 60),
      timestampTag: safeStr(obj.timestampTag, 40),
      sourceFiles,
      warnings: Array.isArray(obj.warnings) ? obj.warnings.map((w) => safeStr(w, 300)).slice(0, 50) : [],
      teachers: (rules && Array.isArray(rules.teachers) ? rules.teachers.slice() : ["Duy", "Hòa", "Lài", "Nhàn"]),
      activeTeachers: Array.isArray(obj.activeTeachers)
        ? obj.activeTeachers.map(sanitizeTeacher).filter(Boolean)
        : undefined,
      sheetTeachers: Array.isArray(obj.sheetTeachers)
        ? obj.sheetTeachers.map(sanitizeTeacher).filter(Boolean)
        : undefined,
      weeks: safeIntArray(obj.weeks, 1, 53),
      rawBlocks,
      allAssignments,
      allNonScheduleItems,
      classBusy,
      ttcdAssignments,
    };

    const khdtTtcdIn = sanitizePlainObject(obj.khdtTtcd);
    if (khdtTtcdIn) {
      const rawItems = Array.isArray(khdtTtcdIn.items) ? khdtTtcdIn.items : [];
      const items = [];
      for (let i = 0; i < rawItems.length && items.length < 1000; i++) {
        const it = sanitizePlainObject(rawItems[i]);
        if (!it) continue;
        items.push({
          classLabel: safeStr(it.classLabel, 120),
          classTokens: Array.isArray(it.classTokens) ? it.classTokens.map((x) => safeStr(x, 80)) : [],
          weeks: safeIntArray(it.weeks, 1, 53),
          label: safeStr(it.label, 120),
        });
      }
      const weekDates = {};
      const wdIn = sanitizePlainObject(khdtTtcdIn.weekDates) || {};
      for (const wkKey of Object.keys(wdIn)) {
        const wkNum = safeInt(wkKey, 0);
        const pair = sanitizePlainObject(wdIn[wkKey]);
        if (wkNum >= 1 && wkNum <= 53 && pair) {
          weekDates[String(wkNum)] = {
            start: safeStr(pair.start, 20),
            end: safeStr(pair.end, 20),
          };
        }
      }
      out.khdtTtcd = {
        sourceFile: safeStr(khdtTtcdIn.sourceFile, 160),
        sheetName: safeStr(khdtTtcdIn.sheetName, 60),
        weekDates,
        items,
        allWeeks: safeIntArray(khdtTtcdIn.allWeeks, 1, 53),
      };
    }

    if (obj.khdtCalendar && typeof obj.khdtCalendar === "object" && !Array.isArray(obj.khdtCalendar)) {
      const cal = sanitizePlainObject(obj.khdtCalendar);
      if (cal && cal.byClass && typeof cal.byClass === "object") {
        out.khdtCalendar = cal;
      }
    }

    return out;
  }

  root.HK2Security = {
    MAX_FILES_PER_DROP,
    MAX_XLSX_BYTES,
    MAX_JSON_BYTES,
    hasOwn,
    esc,
    safeSheetText,
    csvCell,
    base64ToArrayBuffer,
    loadScriptOnce,
    validateFileList,
    sanitizeBaseData,
  };
})(typeof window !== "undefined" ? window : globalThis);
