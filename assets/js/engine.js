/* Pure Vanilla JS Engine for LichGiangHK2_20262027 (Browser + Node testable) */
(function (root) {
  "use strict";

  const THU_ORDER = ["2", "3", "4", "5", "6", "7", "CN"];
  const BUOI_ORDER = ["SÁNG", "CHIỀU", "TỐI"];

  function normWs(val) {
    if (val === null || val === undefined) return "";
    if (typeof val === "object") {
      if (val instanceof Date) {
        return val.toISOString();
      }
      if (Array.isArray(val.richText)) {
        return val.richText
          .map((t) => t.text || "")
          .join("")
          .normalize("NFC")
          .replace(/\s+/g, " ")
          .trim();
      }
      if (val.result !== undefined) {
        return String(val.result ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
      }
      if (val.text !== undefined) {
        return String(val.text ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
      }
    }
    return String(val).normalize("NFC").replace(/\s+/g, " ").trim();
  }

  function decodeA1Range(ref) {
    const [a, b] = ref.split(":");
    const parseCell = (s) => {
      const m = /^([A-Z]+)(\d+)$/i.exec(s.trim());
      if (!m) return { r: 1, c: 1 };
      let col = 0;
      const letters = m[1].toUpperCase();
      for (let i = 0; i < letters.length; i++) {
        col = col * 26 + (letters.charCodeAt(i) - 64);
      }
      return { r: parseInt(m[2], 10), c: col };
    };
    const p1 = parseCell(a);
    const p2 = b ? parseCell(b) : p1;
    return [
      Math.min(p1.r, p2.r),
      Math.min(p1.c, p2.c),
      Math.max(p1.r, p2.r),
      Math.max(p1.c, p2.c),
    ];
  }

  function colToLetter(col) {
    let s = "";
    let n = col;
    while (n > 0) {
      const rem = (n - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function formatTimestamp(date) {
    const d = date || new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return (
      d.getFullYear() +
      pad(d.getMonth() + 1) +
      pad(d.getDate()) +
      "_" +
      pad(d.getHours()) +
      pad(d.getMinutes())
    );
  }

  function parseWeekRange(text, weekFixes, warnings, colIdx, classLabel) {
    if (!text) return [];
    let s = normWs(text);
    for (const [bad, good] of Object.entries(weekFixes || {})) {
      if (s.includes(bad)) {
        warnings.push(`Cột ${colIdx} (${classLabel}): Tự động sửa lỗi gõ '${bad}' ⟶ '${good}'.`);
        s = s.split(bad).join(good);
      }
    }
    const m = /(\d{1,2})\s*[-–]\s*(\d{1,2})/.exec(s);
    if (m) {
      const a = parseInt(m[1], 10);
      const b = parseInt(m[2], 10);
      if (a <= b) {
        const out = [];
        for (let w = a; w <= b; w++) out.push(w);
        return out;
      }
      return [];
    }
    const mSingle = /(?:tuần|w)\s*(\d{1,2})\b/i.exec(s);
    if (mSingle) return [parseInt(mSingle[1], 10)];
    return [];
  }

  function normalizeClassString(rawClass, rules) {
    const s = normWs(rawClass);
    if (!s) return "";
    const sUpper = s.toUpperCase().replace(/^CĐ\s*/, "");
    let prefix = "";
    let rest = sUpper;
    for (const [fullPref, shortPref] of rules.classPrefixes) {
      if (sUpper.startsWith(fullPref.toUpperCase())) {
        prefix = shortPref;
        rest = sUpper.slice(fullPref.length).trim();
        break;
      }
    }
    if (!prefix) {
      const mp = /^([A-ZÀ-Ỹ]+)\s+(.*)$/.exec(sUpper);
      if (mp) {
        prefix = mp[1];
        rest = mp[2].trim();
      } else {
        return s;
      }
    }
    const mNum = /^(\d{1,2})\s*([A-Z]+)?/.exec(rest);
    if (!mNum) return `${prefix} ${rest}`.trim();
    const num = mNum[1].padStart(2, "0");
    const letters = mNum[2] || "";
    return `${prefix} ${num}${letters}`.trim();
  }

  function extractSubLetter(r5Text) {
    let s = normWs(r5Text);
    if (!s) return "";
    s = s.replace(/\([^)]*\)/g, "").trim();
    if (!s) return "";
    if (/^w\s*\d/i.test(s) || s.toLowerCase().includes("ghép")) return "";
    if (/^[A-Za-z]{1,3}$/.test(s)) return s.toUpperCase();
    return "";
  }

  function buildColumnClassName(r3, r5, rules) {
    const s3 = normWs(r3);
    if (!s3) return "";
    const s3Upper = s3.toUpperCase();
    let prefix = "";
    let rest = s3Upper;
    for (const [fullPref, shortPref] of rules.classPrefixes) {
      if (s3Upper.startsWith(fullPref.toUpperCase())) {
        prefix = shortPref;
        rest = s3Upper.slice(fullPref.length).trim();
        break;
      }
    }
    if (!prefix) return s3;
    const mNum = /^(\d{1,2})/.exec(rest);
    const num = mNum ? mNum[1].padStart(2, "0") : "";
    let subLetter = extractSubLetter(r5);
    if (!subLetter) {
      const mSingle = /^\d{1,2}\s*([A-Z])$/.exec(rest);
      if (mSingle) subLetter = mSingle[1];
    }
    return `${prefix} ${num}${subLetter}`.trim();
  }

  function matchSubjectRule(cellText, localGroup, rules) {
    const s = normWs(cellText);
    if (!s) return null;
    const sLower = s.toLowerCase();
    for (const rule of rules.subjectRules) {
      const excludes = (rule.excludeStartsWith || []).map((e) => e.toLowerCase());
      if (excludes.some((ex) => sLower.startsWith(ex))) continue;

      let matched = false;
      const mt = rule.matchType;
      if (mt === "contains") {
        matched = rule.patterns.some((p) => sLower.includes(p.toLowerCase()));
      } else if (mt === "startsWith") {
        matched = rule.patterns.some((p) => sLower.startsWith(p.toLowerCase()));
      } else if (mt === "exactOrPrefix") {
        matched = rule.patterns.some(
          (p) => sLower === p.toLowerCase() || sLower.startsWith(p.toLowerCase() + " ")
        );
      } else if (mt === "containsAll") {
        const p1 = rule.patterns.every((p) => sLower.includes(p.toLowerCase()));
        const p2 = rule.altPatterns
          ? rule.altPatterns.every((p) => sLower.includes(p.toLowerCase()))
          : false;
        matched = p1 || p2;
      } else if (mt === "startsWithAndContains") {
        const sw = rule.startsWith.some((p) => sLower.startsWith(p.toLowerCase()));
        const ct = rule.contains.every((p) => sLower.includes(p.toLowerCase()));
        matched = sw && ct;
      }

      if (matched) {
        if (rule.requiresGroup) {
          const grp = localGroup || "N1";
          return `${rule.canonicalPrefix}${grp}`;
        }
        return rule.canonical;
      }
    }
    return null;
  }

  function filterBlockWeeks(cellText, baseWeeks, canonicalSubject) {
    const s = normWs(cellText);
    if (canonicalSubject === "QLHS & CSSKSSCĐ" && s.toUpperCase().includes("ĐT-ĐK-SĐ")) {
      const mMix = /\(\s*w\s*(\d{1,2})\s*\)/i.exec(s);
      if (mMix) {
        const cutoff = parseInt(mMix[1], 10);
        return {
          weeks: baseWeeks.filter((w) => w < cutoff),
          note: `Môn ghép trong ô (QLHS trước W${cutoff})`,
        };
      }
    }
    const mRange = /\bw\s*(\d{1,2})\s*[-–]\s*(\d{1,2})\b/i.exec(s);
    if (mRange) {
      const a = parseInt(mRange[1], 10);
      const b = parseInt(mRange[2], 10);
      return { weeks: baseWeeks.filter((w) => w >= a && w <= b), note: `W${a}-${b}` };
    }
    const mStart = /\bw\s*(\d{1,2})\b/i.exec(s);
    if (mStart) {
      const startW = parseInt(mStart[1], 10);
      return { weeks: baseWeeks.filter((w) => w >= startW), note: `Từ W${startW}` };
    }
    return { weeks: [...baseWeeks], note: "" };
  }

  function fmtDateDdMm(val) {
    if (val instanceof Date && !Number.isNaN(val.getTime())) {
      const dd = String(val.getUTCDate()).padStart(2, "0");
      const mm = String(val.getUTCMonth() + 1).padStart(2, "0");
      return `${dd}/${mm}`;
    }
    const s = normWs(val);
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (m) return `${m[3]}/${m[2]}`;
    return s;
  }

  function fmtDateIso(val) {
    if (val instanceof Date && !Number.isNaN(val.getTime())) {
      return val.toISOString().slice(0, 10);
    }
    const s = normWs(val);
    const m = /^(\d{4}-\d{2}-\d{2})/.exec(s);
    return m ? m[1] : "";
  }

  function expandClassTokens(rawText, rules) {
    const s = normWs(rawText);
    if (!s) return [];
    const tokens = [];
    for (const part of s.split(/[,;/+]+/)) {
      const p = part.trim();
      if (!p) continue;
      const cn = normalizeClassString(p, rules);
      const m = /^([A-ZÀ-Ỹ]+)\s+(\d{2})([A-Z]{2,})$/.exec(cn);
      if (m) {
        const [, pref, num, letters] = m;
        for (const ch of letters) {
          const tok = `${pref} ${num}${ch}`;
          if (!tokens.includes(tok)) tokens.push(tok);
        }
      } else if (cn && !tokens.includes(cn)) {
        tokens.push(cn);
      }
    }
    return tokens;
  }

  function expandKhdtClassTokens(rawText, rules) {
    const base = expandClassTokens(rawText, rules);
    const out = [];
    for (const tok of base) {
      if (!out.includes(tok)) out.push(tok);
      const m = /^(CSSĐ|YHCT)\s+(\d{2})([A-Z])$/.exec(tok);
      if (m) {
        const parentTok = `${m[1]} ${m[2]}`;
        if (!out.includes(parentTok)) out.push(parentTok);
      }
    }
    return out;
  }

  const DEFAULT_KHDT_POLICY = {
    hardBlockTypes: ["tet", "exam_hk1", "exam_hk2", "tttn", "graduation", "summer"],
    hardBlockPracticumClassPatterns: ["^ĐD 19[A-G]$", "^HS 13$"],
    advisoryPracticumClassPatterns: [
      "^ĐD 20[A-N]$",
      "^HS 14$",
      "^CSSĐ 0[1-3]$",
      "^YHCT 0[1-2]$",
      "^XN 1[4-6]$",
    ],
  };

  function classifyKhdtCell(val, rgb, theme) {
    const u = (val || "").toUpperCase();
    const hasTheme = theme !== null && theme !== undefined;
    if (!val && !rgb && !hasTheme) return null;
    if (u.includes("NGHỈ TẾT")) {
      return { type: "tet", blockedBuois: ["SÁNG", "CHIỀU", "TỐI"], label: val || "Nghỉ Tết" };
    }
    if (u.includes("THI HK 1") || u.includes("THI HK1")) {
      return { type: "exam_hk1", blockedBuois: ["SÁNG", "CHIỀU", "TỐI"], label: val };
    }
    if (u.includes("THI HK") || u.includes("THI HỌC KỲ")) {
      return { type: "exam_hk2", blockedBuois: ["SÁNG", "CHIỀU", "TỐI"], label: val };
    }
    if (u.includes("THỰC TẾ TỐT NGHIỆP")) {
      return { type: "tttn", blockedBuois: ["SÁNG", "CHIỀU", "TỐI"], label: val };
    }
    if (u.includes("LỄ TỐT NGHIỆP")) {
      return { type: "graduation", blockedBuois: ["SÁNG", "CHIỀU", "TỐI"], label: val };
    }
    if (u.includes("NGHỈ HÈ")) {
      return { type: "summer", blockedBuois: ["SÁNG", "CHIỀU", "TỐI"], label: val };
    }
    if (u.includes("GDQP") || rgb === "92D050") {
      return { type: "gdqp", blockedBuois: ["SÁNG", "CHIỀU"], label: val || "GDQP" };
    }
    if (rgb === "89E0FF") {
      const isTtcd = u.includes("CỘNG ĐỒNG") || u.includes("CONG DONG") || u.includes("TTCĐ");
      return {
        type: isTtcd ? "ttcd" : "practicum_full",
        blockedBuois: ["SÁNG", "CHIỀU"],
        label: val || (isTtcd ? "CỘNG ĐỒNG" : "Thực tập cả ngày"),
        isTtcd,
      };
    }
    if (rgb === "A9D08E" || theme === 9) {
      const hasS = u.includes("(SÁNG)");
      const hasC = u.includes("(CHIỀU)");
      if (hasS && hasC) {
        return { type: "practicum_full", blockedBuois: ["SÁNG", "CHIỀU"], label: val };
      }
      if (hasS) {
        return { type: "practicum_am", blockedBuois: ["SÁNG"], label: val };
      }
      if (hasC) {
        return { type: "practicum_pm", blockedBuois: ["CHIỀU"], label: val };
      }
      return { type: "practicum_half_any", blockedBuois: ["SÁNG", "CHIỀU"], label: val };
    }
    return null;
  }

  function matchClassPatterns(classNorm, patterns) {
    for (const pat of patterns || []) {
      try {
        if (new RegExp(pat, "i").test(classNorm || "")) return true;
      } catch (_err) {
        if ((classNorm || "").toUpperCase().includes(String(pat).toUpperCase())) return true;
      }
    }
    return false;
  }

  function filterBlocksByKhdt(blocks, khdtCalendar) {
    if (!khdtCalendar || !khdtCalendar.byClass) {
      return {
        blocks: (blocks || []).map((b) => ({ ...b, weeks: [...(b.weeks || [])] })),
        summary: { totalFilteredSessions: 0, byReason: {}, byClass: [] },
      };
    }
    const policy = khdtCalendar.enforcementPolicy || DEFAULT_KHDT_POLICY;
    const hardTypes = new Set(policy.hardBlockTypes || DEFAULT_KHDT_POLICY.hardBlockTypes);
    const hardPracPats =
      policy.hardBlockPracticumClassPatterns || DEFAULT_KHDT_POLICY.hardBlockPracticumClassPatterns;
    const byClass = khdtCalendar.byClass || {};

    const filteredOut = [];
    const reasonCounts = new Map();
    const clsSummary = new Map();

    for (const blk of blocks || []) {
      const clsNorm = blk.classNorm || "";
      const buoi = blk.buoi || "";
      const clsCal = byClass[clsNorm];
      if (!clsCal) {
        filteredOut.push({ ...blk, weeks: [...(blk.weeks || [])] });
        continue;
      }
      const hardPrac = matchClassPatterns(clsNorm, hardPracPats);
      const blockedByWeek = new Map();
      for (const ev of clsCal.events || []) {
        const evType = ev.type || "";
        const evBuois = ev.blockedBuois || [];
        if (buoi && evBuois.length && !evBuois.includes(buoi)) continue;
        const isHard =
          hardTypes.has(evType) ||
          (hardPrac &&
            ["ttcd", "practicum_full", "practicum_am", "practicum_pm", "practicum_half_any"].includes(
              evType
            ));
        if (!isHard) continue;
        for (const w of ev.weeks || []) {
          const wi = parseInt(w, 10);
          if (!blockedByWeek.has(wi)) blockedByWeek.set(wi, evType);
        }
      }

      const keptWeeks = [];
      const removedWeeks = [];
      for (const w of blk.weeks || []) {
        const wi = parseInt(w, 10);
        if (blockedByWeek.has(wi)) {
          removedWeeks.push(wi);
          const evType = blockedByWeek.get(wi);
          reasonCounts.set(evType, (reasonCounts.get(evType) || 0) + 1);
          if (!clsSummary.has(clsNorm)) {
            clsSummary.set(clsNorm, {
              classNorm: clsNorm,
              teacher: blk.teacher || "",
              removedSessions: 0,
              reasons: new Set(),
              weeks: new Set(),
            });
          }
          const cs = clsSummary.get(clsNorm);
          cs.removedSessions += 1;
          cs.reasons.add(evType);
          cs.weeks.add(wi);
        } else {
          keptWeeks.push(wi);
        }
      }
      if (!keptWeeks.length) continue;
      filteredOut.push({
        ...blk,
        weeks: keptWeeks,
        totalPeriods: keptWeeks.length * (blk.periodsPerWeek || 0),
        khdtRemovedWeeks: removedWeeks.length ? removedWeeks : blk.khdtRemovedWeeks,
      });
    }

    const byReason = {};
    for (const k of Array.from(reasonCounts.keys()).sort()) {
      byReason[k] = reasonCounts.get(k);
    }
    const summaryItems = Array.from(clsSummary.values())
      .map((v) => ({
        classNorm: v.classNorm,
        teacher: v.teacher,
        removedSessions: v.removedSessions,
        reasons: Array.from(v.reasons).sort(),
        weeks: Array.from(v.weeks).sort((a, b) => a - b),
      }))
      .sort((a, b) => a.classNorm.localeCompare(b.classNorm));

    let totalFilteredSessions = 0;
    for (const v of reasonCounts.values()) totalFilteredSessions += v;

    return {
      blocks: filteredOut,
      summary: { totalFilteredSessions, byReason, byClass: summaryItems },
    };
  }

  function computeKhdtAdvisory(matchedBlocks, khdtCalendar, effTeachers) {
    if (!khdtCalendar || !khdtCalendar.byClass) {
      return { totalSessions: 0, byTeacher: [] };
    }
    const policy = khdtCalendar.enforcementPolicy || DEFAULT_KHDT_POLICY;
    const hardTypes = new Set(policy.hardBlockTypes || DEFAULT_KHDT_POLICY.hardBlockTypes);
    const hardPracPats =
      policy.hardBlockPracticumClassPatterns || DEFAULT_KHDT_POLICY.hardBlockPracticumClassPatterns;
    const byClass = khdtCalendar.byClass || {};
    const effSet = new Set(effTeachers || []);
    const grouped = new Map();

    for (const blk of matchedBlocks || []) {
      const t = blk.teacher || "";
      if (effSet.size && !effSet.has(t)) continue;
      const clsNorm = blk.classNorm || "";
      const buoi = blk.buoi || "";
      const clsCal = byClass[clsNorm];
      if (!clsCal) continue;
      if (matchClassPatterns(clsNorm, hardPracPats)) continue;

      for (const ev of clsCal.events || []) {
        const evType = ev.type || "";
        if (hardTypes.has(evType)) continue;
        const evBuois = ev.blockedBuois || [];
        if (buoi && evBuois.length && !evBuois.includes(buoi)) continue;
        const evWks = new Set((ev.weeks || []).map((w) => parseInt(w, 10)));
        const hits = (blk.weeks || [])
          .map((w) => parseInt(w, 10))
          .filter((w) => evWks.has(w))
          .sort((a, b) => a - b);
        if (!hits.length) continue;
        const gk = `${t}|${clsNorm}|${ev.label || evType}`;
        if (!grouped.has(gk)) {
          grouped.set(gk, {
            teacher: t,
            classNorm: clsNorm,
            subject: blk.subject || "",
            eventType: evType,
            eventLabel: ev.label || evType,
            weeks: new Set(),
            sessionCount: 0,
          });
        }
        const entry = grouped.get(gk);
        hits.forEach((w) => entry.weeks.add(w));
        entry.sessionCount += hits.length;
      }
    }

    const byTeacherMap = new Map();
    let totalSessions = 0;
    for (const entry of grouped.values()) {
      totalSessions += entry.sessionCount;
      if (!byTeacherMap.has(entry.teacher)) byTeacherMap.set(entry.teacher, []);
      byTeacherMap.get(entry.teacher).push({
        classNorm: entry.classNorm,
        subject: entry.subject,
        eventType: entry.eventType,
        eventLabel: entry.eventLabel,
        weeks: Array.from(entry.weeks).sort((a, b) => a - b),
        sessionCount: entry.sessionCount,
      });
    }
    const byTeacher = Array.from(byTeacherMap.keys())
      .sort()
      .map((t) => {
        const items = byTeacherMap
          .get(t)
          .sort((a, b) => a.classNorm.localeCompare(b.classNorm) || a.weeks[0] - b.weeks[0]);
        return {
          teacher: t,
          totalSessions: items.reduce((acc, x) => acc + x.sessionCount, 0),
          items,
        };
      });

    return { totalSessions, byTeacher };
  }

  function matchTeacherName(rawName, teachers) {
    const s = normWs(rawName);
    if (!s) return null;
    const sLow = s.toLowerCase();
    for (const t of teachers || []) {
      if (sLow === t.toLowerCase()) return t;
    }
    const parts = sLow.split(" ").filter(Boolean);
    if (parts.length) {
      const last = parts[parts.length - 1];
      for (const t of teachers || []) {
        if (last === t.toLowerCase()) return t;
      }
    }
    return null;
  }

  function parseWeeksExpr(expr) {
    const weeks = new Set();
    for (const part of String(expr || "").split(",")) {
      const p = part.trim();
      if (!p) continue;
      const m = /^(\d{1,2})\s*[-–]\s*(\d{1,2})$/.exec(p);
      if (m) {
        const a = parseInt(m[1], 10);
        const b = parseInt(m[2], 10);
        if (a <= b) {
          for (let w = a; w <= b; w++) weeks.add(w);
        }
      } else if (/^\d{1,2}$/.test(p)) {
        weeks.add(parseInt(p, 10));
      }
    }
    return weeks;
  }

  function applySessionSplits(rawBlocks, sessionSplits) {
    const blocks = (rawBlocks || []).map((b) => ({
      ...b,
      bounds: Array.isArray(b.bounds) ? b.bounds.slice() : [1, 1, 1, 1],
      weeks: Array.isArray(b.weeks) ? b.weeks.slice() : [],
      slots: Array.isArray(b.slots) ? b.slots.slice() : [],
      splitNote: b.splitNote || "",
      isConflict: false,
      conflictDetails: [],
    }));

    for (const rule of sessionSplits || []) {
      if (rule.enabled === false) continue;
      const rTeacher = normWs(rule.teacher);
      const rSubject = normWs(rule.subject);
      const rClass = normWs(rule.classNorm);
      const mode = rule.mode || "last_n";

      const matching = blocks.filter(
        (b) =>
          b.teacher === rTeacher &&
          b.subject === rSubject &&
          (!rClass || rClass === "*" || b.classNorm === rClass)
      );
      if (!matching.length) continue;

      const occurrences = [];
      for (const b of matching) {
        const thuI = THU_ORDER.includes(b.thu) ? THU_ORDER.indexOf(b.thu) : 99;
        const buoiI = BUOI_ORDER.includes(b.buoi) ? BUOI_ORDER.indexOf(b.buoi) : 99;
        for (const w of b.weeks) {
          occurrences.push({
            w,
            thu: b.thu,
            buoi: b.buoi,
            thuI,
            buoiI,
            minR: b.bounds[0],
            minC: b.bounds[1],
            id: b.id,
          });
        }
      }
      occurrences.sort(
        (a, b) =>
          a.w - b.w ||
          a.thuI - b.thuI ||
          a.buoiI - b.buoiI ||
          a.minR - b.minR ||
          a.minC - b.minC ||
          a.id.localeCompare(b.id)
      );

      let selected = occurrences;
      if (mode === "last_n") {
        const cnt = Math.max(0, parseInt(rule.count, 10) || 0);
        selected = cnt > 0 ? occurrences.slice(-cnt) : [];
      } else if (mode === "first_n") {
        const cnt = Math.max(0, parseInt(rule.count, 10) || 0);
        selected = occurrences.slice(0, cnt);
      } else if (mode === "range_n") {
        const startI = Math.max(1, parseInt(rule.from, 10) || 1) - 1;
        const endI = Math.max(0, parseInt(rule.to, 10) || occurrences.length);
        selected = occurrences.slice(startI, endI);
      } else if (mode === "weeks") {
        const allowed = parseWeeksExpr(rule.weeksExpr || "");
        selected = occurrences.filter((o) => allowed.has(o.w));
      }

      if (Array.isArray(rule.excludeSlots) && rule.excludeSlots.length) {
        const exSet = new Set(rule.excludeSlots);
        selected = selected.filter((o) => !exSet.has(`${o.w}|${o.thu}|${o.buoi}`));
      }

      const keepById = new Map();
      for (const occ of selected) {
        if (!keepById.has(occ.id)) keepById.set(occ.id, []);
        keepById.get(occ.id).push(occ.w);
      }

      const noteText = normWs(rule.note) || `Chia lớp (${mode})`;
      for (const b of matching) {
        b.weeks = (keepById.get(b.id) || []).slice().sort((a, c) => a - c);
        b.totalPeriods = b.weeks.length * b.periodsPerWeek;
        if (b.weeks.length) {
          b.splitNote = b.splitNote ? `${b.splitNote}; ${noteText}` : noteText;
        }
      }

      for (let i = blocks.length - 1; i >= 0; i--) {
        if (!blocks[i].weeks.length) blocks.splice(i, 1);
      }
    }
    return blocks;
  }

  function lexCmp(a, b) {
    return a < b ? -1 : a > b ? 1 : 0;
  }

  function formatDayLabel(thu) {
    const s = normWs(thu).toUpperCase();
    return s === "CN" ? "CN" : `Thứ ${s}`;
  }

  function formatExcludeSlotShort(slotKey) {
    const parts = String(slotKey || "").split("|");
    if (parts.length < 3) return String(slotKey || "");
    const [wStr, thuRaw, buoiRaw] = parts;
    const thuUp = normWs(thuRaw).toUpperCase();
    const buoiUp = normWs(buoiRaw).toUpperCase();
    const tLbl = thuUp === "CN" ? "CN" : `T${thuUp}`;
    const bLbl = buoiUp === "SÁNG" ? "S" : buoiUp === "CHIỀU" ? "C" : buoiUp === "TỐI" ? "T" : "";
    return `${tLbl}${bLbl} W${wStr}`;
  }

  function formatSlotsCompact(slots) {
    if (!slots || !slots.length) return "";
    const uniq = Array.from(new Set(slots.map((s) => parseInt(s, 10)))).sort((a, b) => a - b);
    const parts = [];
    let start = uniq[0];
    let prev = uniq[0];
    for (let i = 1; i < uniq.length; i++) {
      if (uniq[i] === prev + 1) {
        prev = uniq[i];
      } else {
        parts.push(start === prev ? `${start}` : `${start}-${prev}`);
        start = prev = uniq[i];
      }
    }
    parts.push(start === prev ? `${start}` : `${start}-${prev}`);
    return parts.join(", ");
  }

  function isAfterHoursClass(classNorm, rules) {
    const list = (rules && rules.afterHoursClasses) || ["DS 14A", "DS 15A"];
    const norm = normWs(classNorm).toUpperCase();
    return Boolean(norm && list.some((c) => normWs(c).toUpperCase() === norm));
  }

  function getCandidateSlots(teacher, week, teacherBusy, allowSat, allowSun) {
    const out = [];
    for (const candThu of THU_ORDER) {
      if (candThu === "7" && !allowSat) continue;
      if (candThu === "CN" && !allowSun) continue;
      for (const candBuoi of ["SÁNG", "CHIỀU"]) {
        if (candThu === "CN" && candBuoi === "CHIỀU") continue;
        if (teacherBusy.has(`${teacher}|${week}|${candThu}|${candBuoi}`)) continue;
        out.push([candThu, candBuoi]);
      }
    }
    return out;
  }

  function getAfterHoursCandidateSlots(teacher, week, teacherBusy) {
    const out = [];
    for (const candThu of THU_ORDER) {
      const buois = candThu === "7" || candThu === "CN" ? BUOI_ORDER : ["TỐI"];
      for (const candBuoi of buois) {
        if (teacherBusy.has(`${teacher}|${week}|${candThu}|${candBuoi}`)) continue;
        out.push([candThu, candBuoi]);
      }
    }
    return out;
  }

  function getCandidateSlotsForClass(
    classNorm,
    teacher,
    week,
    teacherBusy,
    allowSat,
    allowSun,
    rules
  ) {
    if (isAfterHoursClass(classNorm, rules)) {
      return getAfterHoursCandidateSlots(teacher, week, teacherBusy);
    }
    return getCandidateSlots(teacher, week, teacherBusy, allowSat, allowSun);
  }

  function slotPenalty(
    slot,
    isTtcdWeek,
    ttcdPrefs,
    isBatchStartWeek = false,
    isBatchEndWeek = false,
    teacher = "",
    week = null,
    teacherBusy = null
  ) {
    let pen = 0;
    if (slot[0] === "7") pen += 1;
    else if (slot[0] === "CN") pen += 2;
    if (
      isTtcdWeek &&
      ttcdPrefs &&
      ["2", "3", "4", "5", "6"].includes(slot[0]) &&
      (slot[1] === "SÁNG" || slot[1] === "CHIỀU")
    ) {
      if (isBatchStartWeek && ttcdPrefs.avoidTtcdBatchStartMonAm && slot[0] === "2" && slot[1] === "SÁNG") {
        pen += 25;
      }
      if (isBatchEndWeek && ttcdPrefs.avoidTtcdBatchEndFriPm && slot[0] === "6" && slot[1] === "CHIỀU") {
        pen += 20;
      }
      if (ttcdPrefs.avoidTtcdFull) pen += 10;
      if (ttcdPrefs.avoidTtcdMonAm && slot[0] === "2" && slot[1] === "SÁNG") pen += 5;
      if (ttcdPrefs.avoidTtcdFriPm && slot[0] === "6" && slot[1] === "CHIỀU") pen += 3;
    }
    if (ttcdPrefs && ttcdPrefs.avoidAfterHours3ShiftDay && teacherBusy && teacher && week !== null) {
      const hasS = slot[1] === "SÁNG" || teacherBusy.has(`${teacher}|${week}|${slot[0]}|SÁNG`);
      const hasC = slot[1] === "CHIỀU" || teacherBusy.has(`${teacher}|${week}|${slot[0]}|CHIỀU`);
      const hasT = slot[1] === "TỐI" || teacherBusy.has(`${teacher}|${week}|${slot[0]}|TỐI`);
      if (hasS && hasC && hasT) pen += 15;
    }
    const preTetW = (ttcdPrefs && Number(ttcdPrefs.preTetWeek)) || 22;
    if (ttcdPrefs && ttcdPrefs.avoidPreTetW22 && week === preTetW) {
      if (slot[0] === "7") pen += 30;
      else if (slot[0] === "6" && slot[1] === "CHIỀU") pen += 24;
      else if (slot[0] === "6" && slot[1] === "SÁNG") pen += 18;
    }
    return pen;
  }

  function formatItemShort(item, allItems) {
    const sameCls = allItems.filter((x) => x.classNorm === item.classNorm).length;
    if (sameCls > 1 && item.group) {
      return `${item.classNorm} (${item.group})`;
    }
    return item.classNorm;
  }

  function solveWeekProposals(
    weekConflicts,
    teacher,
    week,
    teacherBusy,
    classBusySet,
    allowSat,
    allowSun,
    isTtcdWeek = false,
    ttcdPrefs = null,
    isBatchStartWeek = false,
    isBatchEndWeek = false,
    rules = null
  ) {
    const daySlots = getCandidateSlots(teacher, week, teacherBusy, allowSat, allowSun);
    const ahSlots = getAfterHoursCandidateSlots(teacher, week, teacherBusy);
    const optionsPerCf = [];

    for (const cf of weekConflicts) {
      const items = cf.items;
      const k = items.length;
      const opts = [];
      const seenOptKeys = new Set();

      for (let stayIdx = 0; stayIdx < k; stayIdx++) {
        const others = [];
        for (let j = 0; j < k; j++) {
          if (j !== stayIdx) others.push(j);
        }
        const perItemCands = others.map((j) => {
          const cn = items[j].classNorm;
          const baseSlots = isAfterHoursClass(cn, rules) ? ahSlots : daySlots;
          const valid = baseSlots.filter(
            (s) => !classBusySet.has(`${cn}|${week}|${s[0]}|${s[1]}`)
          );
          return [...valid, null];
        });

        const buildAssign = (pos, chosen, usedLocal) => {
          if (pos === others.length) {
            const moves = chosen.filter((pair) => pair[1] !== null);
            const movedCnt = moves.length;
            if (movedCnt === 0) return;
            const resolvedFlag = movedCnt === others.length ? 1 : 0;
            const pen = moves.reduce(
              (acc, pair) =>
                acc +
                slotPenalty(
                  pair[1],
                  isTtcdWeek,
                  ttcdPrefs,
                  isBatchStartWeek,
                  isBatchEndWeek,
                  teacher,
                  week,
                  teacherBusy
                ),
              0
            );
            const key = `${stayIdx}|${moves.map((m) => `${m[0]}:${m[1][0]}_${m[1][1]}`).join(",")}`;
            if (!seenOptKeys.has(key)) {
              seenOptKeys.add(key);
              opts.push({
                stayIdx,
                moves,
                resolved: resolvedFlag,
                moved: movedCnt,
                penalty: pen,
              });
            }
            return;
          }
          const j = others[pos];
          for (const s of perItemCands[pos]) {
            const sKey = s ? `${s[0]}|${s[1]}` : null;
            if (sKey && usedLocal.has(sKey)) continue;
            if (sKey) usedLocal.add(sKey);
            chosen.push([j, s]);
            buildAssign(pos + 1, chosen, usedLocal);
            chosen.pop();
            if (sKey) usedLocal.delete(sKey);
          }
        };
        buildAssign(0, [], new Set());
      }

      opts.sort((a, b) => {
        if (a.resolved !== b.resolved) return b.resolved - a.resolved;
        if (a.moved !== b.moved) return b.moved - a.moved;
        if (a.penalty !== b.penalty) return a.penalty - b.penalty;
        if (a.stayIdx !== b.stayIdx) return a.stayIdx - b.stayIdx;
        const len = Math.min(a.moves.length, b.moves.length);
        for (let i = 0; i < len; i++) {
          if (a.moves[i][0] !== b.moves[i][0]) return a.moves[i][0] - b.moves[i][0];
          const ti = THU_ORDER.indexOf(a.moves[i][1][0]) - THU_ORDER.indexOf(b.moves[i][1][0]);
          if (ti !== 0) return ti;
          const bc = lexCmp(a.moves[i][1][1], b.moves[i][1][1]);
          if (bc !== 0) return bc;
        }
        return a.moves.length - b.moves.length;
      });
      opts.push({ stayIdx: 0, moves: [], resolved: 0, moved: 0, penalty: 0 });
      optionsPerCf.push(opts);
    }

    const n = weekConflicts.length;
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => {
      const ra = optionsPerCf[a].filter((o) => o.resolved === 1).length;
      const rb = optionsPerCf[b].filter((o) => o.resolved === 1).length;
      if (ra !== rb) return ra - rb;
      if (optionsPerCf[a].length !== optionsPerCf[b].length) {
        return optionsPerCf[a].length - optionsPerCf[b].length;
      }
      const ti =
        (THU_ORDER.includes(weekConflicts[a].thu) ? THU_ORDER.indexOf(weekConflicts[a].thu) : 99) -
        (THU_ORDER.includes(weekConflicts[b].thu) ? THU_ORDER.indexOf(weekConflicts[b].thu) : 99);
      if (ti !== 0) return ti;
      return lexCmp(weekConflicts[a].buoi, weekConflicts[b].buoi);
    });

    const maxResArr = order.map((idx) => Math.max(...optionsPerCf[idx].map((o) => o.resolved)));
    const maxMovArr = order.map((idx) => Math.max(...optionsPerCf[idx].map((o) => o.moved)));
    const sufRes = new Array(n + 1).fill(0);
    const sufMov = new Array(n + 1).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      sufRes[i] = sufRes[i + 1] + maxResArr[i];
      sufMov[i] = sufMov[i + 1] + maxMovArr[i];
    }

    let bestScore = [-1, -1, -1e9];
    let bestChoice = order.map((idx) => optionsPerCf[idx][optionsPerCf[idx].length - 1]);
    const curChoice = bestChoice.slice();
    const usedTeacherSlots = new Set();
    const usedClassSlots = new Set();
    let nodes = 0;
    const nodeLimit = 20000;

    const scoreGreater = (a, b) =>
      a[0] !== b[0] ? a[0] > b[0] : a[1] !== b[1] ? a[1] > b[1] : a[2] > b[2];

    const dfs = (pos, curRes, curMov, curPen) => {
      nodes += 1;
      if (nodes > nodeLimit) return;
      if (pos === n) {
        const sc = [curRes, curMov, -curPen];
        if (scoreGreater(sc, bestScore)) {
          bestScore = sc;
          bestChoice = curChoice.slice();
        }
        return;
      }

      const ubRes = curRes + sufRes[pos];
      const ubMov = curMov + sufMov[pos];
      if (ubRes < bestScore[0] || (ubRes === bestScore[0] && ubMov < bestScore[1])) return;
      if (ubRes === bestScore[0] && ubMov === bestScore[1] && -curPen <= bestScore[2]) return;

      const cfIdx = order[pos];
      const items = weekConflicts[cfIdx].items;
      for (const opt of optionsPerCf[cfIdx]) {
        let ok = true;
        for (const [j, s] of opt.moves) {
          if (
            usedTeacherSlots.has(`${s[0]}|${s[1]}`) ||
            usedClassSlots.has(`${items[j].classNorm}|${s[0]}|${s[1]}`)
          ) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;

        for (const [j, s] of opt.moves) {
          usedTeacherSlots.add(`${s[0]}|${s[1]}`);
          usedClassSlots.add(`${items[j].classNorm}|${s[0]}|${s[1]}`);
        }
        curChoice[pos] = opt;
        dfs(pos + 1, curRes + opt.resolved, curMov + opt.moved, curPen + opt.penalty);
        for (const [j, s] of opt.moves) {
          usedTeacherSlots.delete(`${s[0]}|${s[1]}`);
          usedClassSlots.delete(`${items[j].classNorm}|${s[0]}|${s[1]}`);
        }
      }
    };

    dfs(0, 0, 0, 0);

    for (let pos = 0; pos < n; pos++) {
      const cf = weekConflicts[order[pos]];
      const items = cf.items;
      const opt = bestChoice[pos];
      const stayItem = items[opt.stayIdx];
      const stayLbl = formatItemShort(stayItem, items);
      const movedIndices = new Set(opt.moves.map((m) => m[0]));
      const proposalMoves = [];
      const moveParts = [];
      for (const [j, s] of opt.moves) {
        const it = items[j];
        const lbl = formatItemShort(it, items);
        const targetLabel = `${formatDayLabel(s[0])} ${s[1]}`;
        proposalMoves.push({
          classNorm: it.classNorm,
          subject: it.subject,
          group: it.group || "",
          targetThu: s[0],
          targetBuoi: s[1],
          targetLabel,
        });
        moveParts.push(`Chuyển ${lbl} ⟶ ${targetLabel}`);
      }

      if (opt.resolved === 1) {
        cf.proposalStatus = "resolved";
        cf.proposalText = `${moveParts.join("; ")} (giữ ${stayLbl})`;
      } else if (opt.moved > 0) {
        const unmovedLbls = items
          .map((it, j) => (!movedIndices.has(j) ? formatItemShort(it, items) : null))
          .filter(Boolean);
        cf.proposalStatus = "partial";
        cf.proposalText = `${moveParts.join("; ")}; Còn trùng không xếp được: ${unmovedLbls.join(", ")}`;
      } else {
        const allLbls = items.map((it) => formatItemShort(it, items));
        cf.proposalStatus = "infeasible";
        cf.proposalText = `Không có phương án khả thi (còn trùng: ${allLbls.join(", ")})`;
      }
      cf.proposalMoves = proposalMoves;
      cf.proposalStay = stayLbl;
    }
  }

  function formatWeeksCompactList(weeks) {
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
    return `W${parts.join(",")}`;
  }

  function buildClassTtcdDeadlineMap(khdtInfo, ttcdAssignments, rules) {
    let effAssigns = ttcdAssignments;
    let effRules = rules;
    if (!Array.isArray(effAssigns) && effRules === undefined) {
      effRules = ttcdAssignments;
      effAssigns = [];
    }
    const map = {};
    const addTokens = (rawToks, wks) => {
      if (!wks || !wks.length) return;
      const firstW = Math.min(...wks);
      for (const tok of rawToks || []) {
        const normTok = normalizeClassString(tok, effRules);
        if (!normTok) continue;
        if (map[normTok] === undefined || firstW < map[normTok]) {
          map[normTok] = firstW;
        }
      }
    };
    for (const ki of (khdtInfo && khdtInfo.items) || []) {
      const rawToks =
        ki.classTokens && ki.classTokens.length
          ? ki.classTokens
          : expandClassTokens(ki.classLabel || "", effRules);
      addTokens(rawToks, ki.weeks || []);
    }
    for (const ta of effAssigns || []) {
      const rawToks =
        ta.classTokens && ta.classTokens.length
          ? ta.classTokens
          : expandClassTokens(ta.classRaw || "", effRules);
      addTokens(rawToks, ta.weeks || []);
    }
    return map;
  }

  function matchFirstWeeksTheoryRule(subject, classNorm, firstWeeksRules) {
    for (const rule of firstWeeksRules || []) {
      if (!rule || rule.subject !== subject) continue;
      if (!rule.classPattern) return rule;
      try {
        if (new RegExp(rule.classPattern, "i").test(classNorm || "")) return rule;
      } catch (_err) {
        if ((classNorm || "").toUpperCase().includes(String(rule.classPattern).toUpperCase())) {
          return rule;
        }
      }
    }
    return null;
  }

  function getFirstNWeeksCutoff(weeksList, maxFirstWeeks) {
    const uniq = Array.from(new Set((weeksList || []).filter((w) => Number.isFinite(w)))).sort(
      (a, b) => a - b
    );
    if (!uniq.length) {
      return {
        allowedWeeks: [],
        maxAllowedWeek: null,
        practiceStartWeek: null,
        allowedWeeksLabel: "",
      };
    }
    const cnt = Math.max(1, parseInt(maxFirstWeeks, 10) || 2);
    const allowedWeeks = uniq.slice(0, cnt);
    const maxAllowedWeek = allowedWeeks[allowedWeeks.length - 1];
    const practiceStartWeek = uniq.length > cnt ? uniq[cnt] : maxAllowedWeek + 1;
    return {
      allowedWeeks,
      maxAllowedWeek,
      practiceStartWeek,
      allowedWeeksLabel: formatWeeksCompactList(allowedWeeks),
    };
  }

  function computePreTtcdChecks(
    matchedBlocks,
    rawBlocks,
    scheduledAssignments,
    deadlineMap,
    preTtcdSubjects,
    firstWeeksTheoryRules
  ) {
    const subSet = new Set(
      Array.isArray(preTtcdSubjects) && preTtcdSubjects.length
        ? preTtcdSubjects
        : ["CSSK cộng đồng", "QLHS & CSSKSSCĐ"]
    );
    const items = [];
    for (const a of scheduledAssignments || []) {
      const fwRule = matchFirstWeeksTheoryRule(a.subject, a.classNorm, firstWeeksTheoryRules);
      const deadline = deadlineMap[a.classNorm] || null;
      if (!fwRule && !(subSet.has(a.subject) && deadline)) continue;

      const blks = (matchedBlocks || []).filter(
        (b) => b.teacher === a.teacher && b.subject === a.subject && b.classNorm === a.classNorm
      );
      const wks = Array.from(new Set(blks.flatMap((b) => b.weeks || []))).sort((x, y) => x - y);

      if (fwRule) {
        let rawBlks = (rawBlocks || []).filter(
          (b) => b.teacher === a.teacher && b.subject === a.subject && b.classNorm === a.classNorm
        );
        if (!rawBlks.length) {
          rawBlks = (rawBlocks || []).filter(
            (b) => b.subject === a.subject && b.classNorm === a.classNorm
          );
        }
        const rawWks = Array.from(new Set(rawBlks.flatMap((b) => b.weeks || [])));
        const maxFirstWeeks = fwRule.maxFirstWeeks || 2;
        const cutoff = getFirstNWeeksCutoff(rawWks, maxFirstWeeks);
        const violatingWeeks = wks.filter(
          (w) =>
            (cutoff.maxAllowedWeek !== null && w > cutoff.maxAllowedWeek) ||
            (deadline && w >= deadline)
        );
        let status = "ok";
        if (!wks.length) status = "unscheduled";
        else if (violatingWeeks.length) status = "violation";
        items.push({
          ruleKind: "first_n_weeks",
          maxFirstWeeks,
          maxAllowedWeek: cutoff.maxAllowedWeek,
          practiceStartWeek: cutoff.practiceStartWeek,
          allowedWeeksLabel: cutoff.allowedWeeksLabel,
          teacher: a.teacher,
          subject: a.subject,
          classNorm: a.classNorm,
          ttcdStartWeek: deadline,
          scheduledWeeks: wks,
          weeksLabel: formatWeeksCompactList(wks),
          maxWeek: wks.length ? wks[wks.length - 1] : null,
          violatingWeeks,
          status,
        });
      } else {
        const violatingWeeks = wks.filter((w) => w >= deadline);
        let status = "ok";
        if (!wks.length) status = "unscheduled";
        else if (violatingWeeks.length) status = "violation";
        items.push({
          ruleKind: "before_ttcd",
          maxFirstWeeks: null,
          maxAllowedWeek: null,
          practiceStartWeek: null,
          allowedWeeksLabel: "",
          teacher: a.teacher,
          subject: a.subject,
          classNorm: a.classNorm,
          ttcdStartWeek: deadline,
          scheduledWeeks: wks,
          weeksLabel: formatWeeksCompactList(wks),
          maxWeek: wks.length ? wks[wks.length - 1] : null,
          violatingWeeks,
          status,
        });
      }
    }
    return {
      totalChecked: items.length,
      passedCount: items.filter((x) => x.status === "ok").length,
      violationCount: items.filter((x) => x.status === "violation").length,
      items,
    };
  }

  function computeAutoSplitPlan(rawBlocks, allAssignments, effTeachers, ttcdOptions = {}) {
    const byKey = new Map();
    for (const b of rawBlocks || []) {
      const k = `${b.teacher}|${b.subject}|${b.classNorm}`;
      if (!byKey.has(k)) byKey.set(k, []);
      byKey.get(k).push(b);
    }

    const requirePreTtcd = ttcdOptions.requirePreTtcd !== false;
    const requireCsskFirst2w =
      typeof ttcdOptions.requireCsskFirst2w === "boolean"
        ? ttcdOptions.requireCsskFirst2w
        : requirePreTtcd;
    const pBatchMon = Boolean(ttcdOptions.avoidTtcdBatchStartMonAm);
    const pBatchFri = Boolean(ttcdOptions.avoidTtcdBatchEndFriPm);
    const pFull = Boolean(ttcdOptions.avoidTtcdFull);
    const requireHs13PreTtcd =
      typeof ttcdOptions.requireHs13PreTtcd === "boolean"
        ? ttcdOptions.requireHs13PreTtcd
        : requirePreTtcd;
    const pDs14Early = Boolean(ttcdOptions.preferDs14Early);
    const pDs15Late = Boolean(ttcdOptions.preferDs15Late);
    const pKhtnAfterDs14 = Boolean(ttcdOptions.preferKhtnAfterDs14);
    const pKhtnLate = Boolean(ttcdOptions.preferKhtnLate);
    const pMon = Boolean(ttcdOptions.avoidTtcdMonAm);
    const pFri = Boolean(ttcdOptions.avoidTtcdFriPm);
    const pAvoidAh3Shift = Boolean(ttcdOptions.avoidAfterHours3ShiftDay);
    const pAvoidPreTetW22 = ttcdOptions.avoidPreTetW22 !== false;
    const preTetWeek = Number(ttcdOptions.preTetWeek) || 22;
    const classExamHk2StartMap = ttcdOptions.classExamHk2StartMap || {};
    const afterHoursRulesObj = {
      afterHoursClasses: Array.isArray(ttcdOptions.afterHoursClasses)
        ? ttcdOptions.afterHoursClasses
        : ["DS 14A", "DS 15A"],
    };
    const preTtcdSubSet = new Set(
      Array.isArray(ttcdOptions.preTtcdSubjects) && ttcdOptions.preTtcdSubjects.length
        ? ttcdOptions.preTtcdSubjects
        : ["CSSK cộng đồng", "QLHS & CSSKSSCĐ"]
    );
    const firstWeeksTheoryRules = Array.isArray(ttcdOptions.firstWeeksTheoryRules)
      ? ttcdOptions.firstWeeksTheoryRules
      : [];
    const classTtcdDeadlineMap = ttcdOptions.classTtcdDeadlineMap || {};
    const ttcdWeeksByTeacher = ttcdOptions.ttcdWeeksByTeacher || {};
    const ttcdBatchStartWeeksByTeacher = ttcdOptions.ttcdBatchStartWeeksByTeacher || {};
    const ttcdBatchEndWeeksByTeacher = ttcdOptions.ttcdBatchEndWeeksByTeacher || {};

    const buildOccs = (blks) => {
      const occs = [];
      for (const b of blks) {
        const ti = THU_ORDER.includes(b.thu) ? THU_ORDER.indexOf(b.thu) : 99;
        const bi = BUOI_ORDER.includes(b.buoi) ? BUOI_ORDER.indexOf(b.buoi) : 99;
        for (const w of b.weeks || []) {
          occs.push({
            w,
            thu: b.thu,
            buoi: b.buoi,
            thuI: ti,
            buoiI: bi,
            slots: b.slots || [],
            ppw: b.periodsPerWeek || 0,
            minR: b.bounds[0],
            minC: b.bounds[1],
            id: b.id,
          });
        }
      }
      occs.sort(
        (a, b) =>
          a.w - b.w ||
          a.thuI - b.thuI ||
          a.buoiI - b.buoiI ||
          a.minR - b.minR ||
          a.minC - b.minC ||
          a.id.localeCompare(b.id)
      );
      return occs;
    };

    const minimalSurplusWindows = (occs, quota) => {
      const n = occs.length;
      if (!n || quota <= 0) return [];
      const totalAll = occs.reduce((acc, o) => acc + o.ppw, 0);
      if (totalAll <= quota) return [[0, n - 1, totalAll, totalAll - quota]];
      let cands = [];
      let bestSurplus = Infinity;
      for (let i = 0; i < n; i++) {
        let s = 0;
        for (let j = i; j < n; j++) {
          s += occs[j].ppw;
          if (s >= quota) {
            const surp = s - quota;
            if (surp < bestSurplus) {
              bestSurplus = surp;
              cands = [[i, j, s, surp]];
            } else if (surp === bestSurplus) {
              cands.push([i, j, s, surp]);
            }
            break;
          }
        }
      }
      return cands;
    };

    const winSlotKeys = (occs, i, j) => {
      const set = new Set();
      for (let k = i; k <= j; k++) {
        const o = occs[k];
        for (const sl of o.slots) {
          set.add(`${o.w}|${o.thu}|${o.buoi}|${sl}`);
        }
      }
      return Array.from(set);
    };

    const allRules = [];
    const byTeacher = [];

    for (const t of effTeachers || []) {
      const tAssigns = (allAssignments || []).filter((a) => a.teacher === t);
      const tTtcdSet = new Set(ttcdWeeksByTeacher[t] || []);
      const tBatchStartSet = new Set(ttcdBatchStartWeeksByTeacher[t] || []);
      const tBatchEndSet = new Set(ttcdBatchEndWeeksByTeacher[t] || []);
      const postTtcdWeek = tTtcdSet.size ? Math.max(...tTtcdSet) + 1 : 32;
      const calcDs15Prio = (candOccs, i0, j0, rawTotalLen, isDs15Flag, isDs15DayFlag) => {
        if (!pDs15Late || !isDs15Flag) return 0;
        if (isDs15DayFlag) {
          const startW = candOccs[i0].w;
          const endW = candOccs[j0].w;
          if (startW < postTtcdWeek) return 100 + (postTtcdWeek - startW);
          return (startW - postTtcdWeek) * 10 + endW;
        }
        return 0;
      };
      let ds14TargetEndW = 29;
      const calcKhtnPrio = (candOccs, i0, j0, rawTotalLen, isKhtnFlag) => {
        if (!isKhtnFlag) return 0;
        if (pKhtnLate) {
          return rawTotalLen - 1 - j0;
        }
        if (pKhtnAfterDs14) {
          const startW = candOccs[i0].w;
          const endW = candOccs[j0].w;
          if (startW <= ds14TargetEndW) return 100 + (ds14TargetEndW + 1 - startW);
          return (startW - ds14TargetEndW - 1) * 10 + endW;
        }
        return 0;
      };
      const items = [];
      const rawSlotCounts = new Map();

      const calcWinTtcd = (occs, i0, j0, ltHours) => {
        if (!tTtcdSet.size && !tBatchStartSet.size && !tBatchEndSet.size) {
          return {
            wd: 0,
            mon: 0,
            fri: 0,
            bMon: 0,
            bMonLt: 0,
            bFri: 0,
            weeksHit: [],
            batchMonWeeks: [],
            batchMonLtWeeks: [],
            batchFriWeeks: [],
          };
        }
        const wdSet = new Set();
        const monSet = new Set();
        const friSet = new Set();
        const bMonSet = new Set();
        const bMonLtSet = new Set();
        const bFriSet = new Set();
        const wkHit = new Set();
        let cumHours = 0;
        for (let k = i0; k <= j0; k++) {
          const o = occs[k];
          const isLtSession = ltHours > 0 && cumHours < ltHours;
          if (
            tTtcdSet.has(o.w) &&
            ["2", "3", "4", "5", "6"].includes(o.thu) &&
            (o.buoi === "SÁNG" || o.buoi === "CHIỀU")
          ) {
            wdSet.add(`${o.w}|${o.thu}|${o.buoi}`);
            wkHit.add(o.w);
            if (o.thu === "2" && o.buoi === "SÁNG") monSet.add(o.w);
            if (o.thu === "6" && o.buoi === "CHIỀU") friSet.add(o.w);
          }
          if (tBatchStartSet.has(o.w) && o.thu === "2" && o.buoi === "SÁNG") {
            bMonSet.add(o.w);
            if (isLtSession) bMonLtSet.add(o.w);
          }
          if (tBatchEndSet.has(o.w) && o.thu === "6" && o.buoi === "CHIỀU") {
            bFriSet.add(o.w);
          }
          cumHours += o.ppw || 0;
        }
        return {
          wd: wdSet.size,
          mon: monSet.size,
          fri: friSet.size,
          bMon: bMonSet.size,
          bMonLt: bMonLtSet.size,
          bFri: bFriSet.size,
          weeksHit: Array.from(wkHit).sort((a, b) => a - b),
          batchMonWeeks: Array.from(bMonSet).sort((a, b) => a - b),
          batchMonLtWeeks: Array.from(bMonLtSet).sort((a, b) => a - b),
          batchFriWeeks: Array.from(bFriSet).sort((a, b) => a - b),
        };
      };

      const filterTheoryWins = (candOccs, candWins, fwCutoff, ttcdDeadline) => {
        if (fwCutoff && fwCutoff.maxAllowedWeek !== null) {
          if (!requireCsskFirst2w) return { wins: candWins, satisfied: true };
          const validFw = candWins.filter(
            ([, j]) =>
              candOccs[j].w <= fwCutoff.maxAllowedWeek &&
              (!requireHs13PreTtcd || !ttcdDeadline || candOccs[j].w < ttcdDeadline)
          );
          return validFw.length
            ? { wins: validFw, satisfied: true }
            : { wins: candWins, satisfied: false };
        }
        if (ttcdDeadline) {
          if (!requireHs13PreTtcd) return { wins: candWins, satisfied: true };
          const validPre = candWins.filter(([, j]) => candOccs[j].w < ttcdDeadline);
          return validPre.length
            ? { wins: validPre, satisfied: true }
            : { wins: candWins, satisfied: false };
        }
        return { wins: candWins, satisfied: true };
      };

      for (const a of tAssigns) {
        const blks = byKey.get(`${t}|${a.subject}|${a.classNorm}`) || [];
        const rawOccs = buildOccs(blks);
        if (!rawOccs.length) continue;
        rawOccs.forEach((o, idx) => {
          o.origIdx = idx + 1;
        });
        const fullKs = winSlotKeys(rawOccs, 0, rawOccs.length - 1);
        for (const k of fullKs) {
          rawSlotCounts.set(k, (rawSlotCounts.get(k) || 0) + 1);
        }
        const quota = Number(a.total) || 0;
        const rawWinsAll = minimalSurplusWindows(rawOccs, quota);
        const fwRule = matchFirstWeeksTheoryRule(a.subject, a.classNorm, firstWeeksTheoryRules);
        const fwCutoff = fwRule
          ? getFirstNWeeksCutoff(
              rawOccs.map((o) => o.w),
              fwRule.maxFirstWeeks || 2
            )
          : null;
        const ttcdDeadline =
          preTtcdSubSet.has(a.subject) && classTtcdDeadlineMap[a.classNorm]
            ? classTtcdDeadlineMap[a.classNorm]
            : null;
        const rawFiltered = filterTheoryWins(rawOccs, rawWinsAll, fwCutoff, ttcdDeadline);
        let occs = rawOccs;
        let wins = rawFiltered.wins;

        const tryHardSkip = (skipMon, skipFri) => {
          if (!skipMon && !skipFri) return false;
          const candOccs = rawOccs.filter(
            (o) =>
              !(skipMon && tBatchStartSet.has(o.w) && o.thu === "2" && o.buoi === "SÁNG") &&
              !(skipFri && tBatchEndSet.has(o.w) && o.thu === "6" && o.buoi === "CHIỀU")
          );
          if (candOccs.length === rawOccs.length) return false;
          if (candOccs.reduce((s, o) => s + o.ppw, 0) < quota) return false;
          const fWinsAll = minimalSurplusWindows(candOccs, quota);
          const fFiltered = filterTheoryWins(candOccs, fWinsAll, fwCutoff, ttcdDeadline);
          if (fFiltered.wins.length && (!rawFiltered.satisfied || fFiltered.satisfied)) {
            occs = candOccs;
            wins = fFiltered.wins;
            return true;
          }
          return false;
        };

        const wantMon = pBatchMon && tBatchStartSet.size > 0;
        const wantFri = pBatchFri && tBatchEndSet.size > 0;
        if (wantMon && wantFri) {
          if (!tryHardSkip(true, true)) {
            if (!tryHardSkip(true, false)) {
              tryHardSkip(false, true);
            }
          }
        } else if (wantMon) {
          tryHardSkip(true, false);
        } else if (wantFri) {
          tryHardSkip(false, true);
        }

        const isDs14 = /^DS 14/i.test(a.classNorm) && a.subject === "Thực hành NCKH";
        const isDs15 = /^DS 15/i.test(a.classNorm) && a.subject === "Thực hành NCKH";
        const isDs15Day = isDs15 && !isAfterHoursClass(a.classNorm, afterHoursRulesObj);
        const isKhtn = /khoa học tự nhiên|\bkhtn\b/i.test(a.subject || "");
        const winKeys = wins.map(([i, j]) => winSlotKeys(occs, i, j));
        const ltHours = Number(a.lt) || 0;
        const winTtcd = wins.map(([i, j]) => calcWinTtcd(occs, i, j, ltHours));
        const winPrio = wins.map(([i0, j0]) => ({
          ds14: pDs14Early && isDs14 ? occs[i0].w : 0,
          ds15: calcDs15Prio(occs, i0, j0, rawOccs.length, isDs15, isDs15Day),
          khtn: calcKhtnPrio(occs, i0, j0, rawOccs.length, isKhtn),
        }));
        const allK = new Set();
        winKeys.forEach((ks) => ks.forEach((k) => allK.add(k)));
        items.push({
          a,
          occs,
          rawOccs,
          rawPeriods: rawOccs.reduce((acc, o) => acc + o.ppw, 0),
          wins,
          winKeys,
          winTtcd,
          winPrio,
          allK,
          fwRule,
          fwCutoff,
          ttcdDeadline,
          rawTheorySatisfied: rawFiltered.satisfied,
          isDs14,
          isDs15,
          isDs15Day,
          isKhtn,
          slack: wins.length,
        });
      }

      // Avoid fixed single-window class slots (e.g., ĐD 19A-C fixed in W19-20) when non-fixed classes have spare capacity
      const runFixedSlotAvoidancePass = () => {
        const fixedSlots = new Set();
        for (const it of items) {
          if (it.wins.length === 1 && it.winKeys[0]) {
            for (const k of it.winKeys[0]) fixedSlots.add(k);
          }
        }
        if (!fixedSlots.size) return;
        for (const it of items) {
          if (it.wins.length <= 1) continue;
          const hitsFixed = (o) =>
            (o.slots || []).some((sl) => fixedSlots.has(`${o.w}|${o.thu}|${o.buoi}|${sl}`));
          if (!it.occs.some(hitsFixed)) continue;
          const quota = Number(it.a.total) || 0;
          const candOccs = it.occs.filter((o) => !hitsFixed(o));
          if (candOccs.reduce((acc, o) => acc + o.ppw, 0) < quota) continue;
          const fWinsAll = minimalSurplusWindows(candOccs, quota);
          const fFiltered = filterTheoryWins(candOccs, fWinsAll, it.fwCutoff, it.ttcdDeadline);
          if (fFiltered.wins.length && (!it.rawTheorySatisfied || fFiltered.satisfied)) {
            const ltHours = Number(it.a.lt) || 0;
            it.occs = candOccs;
            it.wins = fFiltered.wins;
            it.winKeys = fFiltered.wins.map(([i, j]) => winSlotKeys(candOccs, i, j));
            it.winTtcd = fFiltered.wins.map(([i, j]) => calcWinTtcd(candOccs, i, j, ltHours));
            it.winPrio = fFiltered.wins.map(([i0, j0]) => ({
              ds14: pDs14Early && it.isDs14 ? candOccs[i0].w : 0,
              ds15: calcDs15Prio(candOccs, i0, j0, it.rawOccs.length, it.isDs15, it.isDs15Day),
              khtn: calcKhtnPrio(candOccs, i0, j0, it.rawOccs.length, it.isKhtn),
            }));
            const nextAllK = new Set();
            it.winKeys.forEach((ks) => ks.forEach((k) => nextAllK.add(k)));
            it.allK = nextAllK;
            it.slack = fFiltered.wins.length;
          }
        }
      };

      runFixedSlotAvoidancePass();

      if (pAvoidPreTetW22) {
        const preTetMatchers = [
          (o) => o.w === preTetWeek && o.thu === "7",
          (o) => o.w === preTetWeek && o.thu === "6" && o.buoi === "CHIỀU",
          (o) => o.w === preTetWeek && o.thu === "6" && o.buoi === "SÁNG",
        ];
        for (const matchFn of preTetMatchers) {
          for (const it of items) {
            if (it.wins.length <= 1) continue;
            if (!it.occs.some(matchFn)) continue;
            const quota = Number(it.a.total) || 0;
            const candOccs = it.occs.filter((o) => !matchFn(o));
            if (candOccs.reduce((acc, o) => acc + o.ppw, 0) < quota) continue;
            const fWinsAll = minimalSurplusWindows(candOccs, quota);
            const fFiltered = filterTheoryWins(candOccs, fWinsAll, it.fwCutoff, it.ttcdDeadline);
            if (fFiltered.wins.length && (!it.rawTheorySatisfied || fFiltered.satisfied)) {
              const ltHours = Number(it.a.lt) || 0;
              it.occs = candOccs;
              it.wins = fFiltered.wins;
              it.winKeys = fFiltered.wins.map(([i, j]) => winSlotKeys(candOccs, i, j));
              it.winTtcd = fFiltered.wins.map(([i, j]) => calcWinTtcd(candOccs, i, j, ltHours));
              it.winPrio = fFiltered.wins.map(([i0, j0]) => ({
                ds14: pDs14Early && it.isDs14 ? candOccs[i0].w : 0,
                ds15: calcDs15Prio(candOccs, i0, j0, it.rawOccs.length, it.isDs15, it.isDs15Day),
                khtn: calcKhtnPrio(candOccs, i0, j0, it.rawOccs.length, it.isKhtn),
              }));
              const nextAllK = new Set();
              it.winKeys.forEach((ks) => ks.forEach((k) => nextAllK.add(k)));
              it.allK = nextAllK;
              it.slack = fFiltered.wins.length;
              it.avoidedPreTetW22 = true;
            }
          }
        }
      }

      // Pre-TTCĐ classes (e.g., HS 13 QLHS & CSSKSSCĐ) prefer latest valid window before TTCĐ when safe for remaining classes
      let lockedLatePreTtcd = false;
      for (const it of items) {
        if (!it.ttcdDeadline || it.fwCutoff || it.wins.length <= 1) continue;
        if (!requireHs13PreTtcd) continue;
        const candWinsIdx = it.wins
          .map((w, wi) => {
            const [i0, j0] = w;
            const tt = it.winTtcd[wi];
            const endW = it.occs[j0].w;
            const endOrig = it.occs[j0].origIdx || j0 + 1;
            const startOrig = it.occs[i0].origIdx || i0 + 1;
            return {
              wi,
              score: [
                pBatchMon ? tt.bMon : 0,
                pBatchFri ? tt.bFri : 0,
                pFull ? tt.wd : 0,
                -endW,
                -endOrig,
                -startOrig,
              ],
            };
          })
          .sort((a, b) => {
            for (let z = 0; z < a.score.length; z++) {
              if (a.score[z] !== b.score[z]) return a.score[z] - b.score[z];
            }
            return 0;
          });

        for (const cand of candWinsIdx) {
          const chosenKs = new Set(it.winKeys[cand.wi] || []);
          let safe = true;
          for (const other of items) {
            if (other === it) continue;
            if (other.wins.length === 1) {
              if ((other.winKeys[0] || []).some((k) => chosenKs.has(k))) {
                safe = false;
                break;
              }
              continue;
            }
            const remOccs = other.occs.filter(
              (o) => !(o.slots || []).some((sl) => chosenKs.has(`${o.w}|${o.thu}|${o.buoi}|${sl}`))
            );
            const otherQuota = Number(other.a.total) || 0;
            if (remOccs.reduce((acc, o) => acc + o.ppw, 0) < otherQuota) {
              safe = false;
              break;
            }
          }
          if (safe) {
            it.wins = [it.wins[cand.wi]];
            it.winKeys = [it.winKeys[cand.wi]];
            it.winTtcd = [it.winTtcd[cand.wi]];
            it.winPrio = [it.winPrio[cand.wi]];
            it.allK = chosenKs;
            it.slack = 1;
            it.preferLatePreTtcd = true;
            lockedLatePreTtcd = true;
            break;
          }
        }
      }
      if (lockedLatePreTtcd) {
        runFixedSlotAvoidancePass();
      }

      const ds14Items = items.filter((it) => it.isDs14 && it.wins.length);
      if (ds14Items.length) {
        ds14TargetEndW = Math.max(
          ...ds14Items.map((it) =>
            pDs14Early
              ? Math.min(...it.wins.map(([, j0]) => it.occs[j0].w))
              : it.occs[it.wins[0][1]].w
          )
        );
        for (const it of items) {
          if (it.isKhtn) {
            it.winPrio = it.wins.map(([i0, j0]) => ({
              ds14: pDs14Early && it.isDs14 ? it.occs[i0].w : 0,
              ds15: calcDs15Prio(it.occs, i0, j0, it.rawOccs.length, it.isDs15, it.isDs15Day),
              khtn: calcKhtnPrio(it.occs, i0, j0, it.rawOccs.length, true),
            }));
          }
        }
      }

      const rawCfSessions = new Set();
      for (const [k, c] of rawSlotCounts.entries()) {
        if (c >= 2) {
          const p = k.split("|");
          rawCfSessions.add(`${p[0]}|${p[1]}|${p[2]}`);
        }
      }
      const rawConflictCount = rawCfSessions.size;

      for (const it of items) {
        let cont = 0;
        for (const k of it.allK) {
          if ((rawSlotCounts.get(k) || 0) >= 2) cont += 1;
        }
        it.contention = cont;
      }

      const m = items.length;
      const adj = Array.from({ length: m }, () => []);
      for (let i = 0; i < m; i++) {
        for (let j = i + 1; j < m; j++) {
          let shared = false;
          for (const k of items[i].allK) {
            if (items[j].allK.has(k)) {
              shared = true;
              break;
            }
          }
          if (shared) {
            adj[i].push(j);
            adj[j].push(i);
          }
        }
      }

      const vis = new Array(m).fill(false);
      const chosen = new Array(m).fill(0);
      let optConflictTotal = 0;

      for (let start = 0; start < m; start++) {
        if (vis[start]) continue;
        const comp = [];
        const q = [start];
        vis[start] = true;
        while (q.length) {
          const u = q.pop();
          comp.push(u);
          for (const v of adj[u]) {
            if (!vis[v]) {
              vis[v] = true;
              q.push(v);
            }
          }
        }
        if (comp.length === 1) {
          const u = comp[0];
          const it = items[u];
          const nOccs = it.occs.length;
          let bestWi = 0;
          let bestTuple = [
            Infinity,
            Infinity,
            Infinity,
            Infinity,
            Infinity,
            Infinity,
            Infinity,
            Infinity,
            Infinity,
          ];
          for (let wi = 0; wi < it.wins.length; wi++) {
            const [i0, j0] = it.wins[wi];
            const tt = it.winTtcd[wi];
            const pr = it.winPrio[wi];
            const tup = [
              pBatchMon ? tt.bMon : 0,
              pBatchFri ? tt.bFri : 0,
              pFull ? tt.wd : 0,
              pr.ds14,
              pr.ds15,
              pr.khtn || 0,
              pMon ? tt.mon : 0,
              pFri ? tt.fri : 0,
              i0 === 0 || j0 === nOccs - 1 ? 0 : 1,
              i0,
            ];
            let less = false;
            for (let z = 0; z < tup.length; z++) {
              if (tup[z] !== bestTuple[z]) {
                less = tup[z] < bestTuple[z];
                break;
              }
            }
            if (less) {
              bestTuple = tup;
              bestWi = wi;
            }
          }
          chosen[u] = bestWi;
          continue;
        }

        comp.sort(
          (ia, ib) =>
            items[ia].slack - items[ib].slack ||
            items[ib].contention - items[ia].contention ||
            items[ib].a.total - items[ia].a.total ||
            items[ia].a.classNorm.localeCompare(items[ib].a.classNorm)
        );

        const sufBMon = new Array(comp.length + 1).fill(0);
        const sufBFri = new Array(comp.length + 1).fill(0);
        const sufWd = new Array(comp.length + 1).fill(0);
        const sufDs14 = new Array(comp.length + 1).fill(0);
        const sufDs15 = new Array(comp.length + 1).fill(0);
        const sufKhtn = new Array(comp.length + 1).fill(0);
        const sufMonFri = new Array(comp.length + 1).fill(0);
        for (let k = comp.length - 1; k >= 0; k--) {
          const itK = items[comp[k]];
          const wt = itK.winTtcd;
          const wp = itK.winPrio;
          sufBMon[k] = sufBMon[k + 1] + (pBatchMon ? Math.min(...wt.map((x) => x.bMon)) : 0);
          sufBFri[k] = sufBFri[k + 1] + (pBatchFri ? Math.min(...wt.map((x) => x.bFri)) : 0);
          sufWd[k] = sufWd[k + 1] + (pFull ? Math.min(...wt.map((x) => x.wd)) : 0);
          sufDs14[k] = sufDs14[k + 1] + Math.min(...wp.map((x) => x.ds14));
          sufDs15[k] = sufDs15[k + 1] + Math.min(...wp.map((x) => x.ds15));
          sufKhtn[k] = sufKhtn[k + 1] + Math.min(...wp.map((x) => x.khtn || 0));
          sufMonFri[k] =
            sufMonFri[k + 1] +
            Math.min(...wt.map((x) => (pMon ? x.mon : 0) + (pFri ? x.fri : 0)));
        }
        const theoLb = [
          0,
          0,
          sufBMon[0],
          sufBFri[0],
          sufWd[0],
          sufDs14[0],
          sufDs15[0],
          sufKhtn[0],
          sufMonFri[0],
        ];

        const slotCounts = new Map();
        const sessCf = new Map();
        let bestSc = [
          Infinity,
          Infinity,
          Infinity,
          Infinity,
          Infinity,
          Infinity,
          Infinity,
          Infinity,
          Infinity,
          Infinity,
          Infinity,
        ];
        let bestAssign = new Array(comp.length).fill(0);
        const curAssign = new Array(comp.length).fill(0);
        let nodes = 0;
        const limit = 25000;

        const isTupleLess = (a, b, len = a.length) => {
          for (let i = 0; i < len; i++) {
            if (a[i] !== b[i]) return a[i] < b[i];
          }
          return false;
        };
        const isTupleGreater = (a, b, len = a.length) => {
          for (let i = 0; i < len; i++) {
            if (a[i] !== b[i]) return a[i] > b[i];
          }
          return false;
        };
        const reachedTheoLb = () =>
          bestSc[0] === theoLb[0] &&
          bestSc[1] === theoLb[1] &&
          bestSc[2] === theoLb[2] &&
          bestSc[3] === theoLb[3] &&
          bestSc[4] === theoLb[4] &&
          bestSc[5] === theoLb[5] &&
          bestSc[6] === theoLb[6] &&
          bestSc[7] === theoLb[7] &&
          bestSc[8] === theoLb[8] &&
          bestSc[9] === 0;

        const dfs = (
          pos,
          curCf,
          curOv,
          curBMon,
          curBFri,
          curWd,
          curDs14,
          curDs15,
          curKhtn,
          curMonFri,
          curEp,
          curSt
        ) => {
          nodes += 1;
          if (nodes > limit || reachedTheoLb()) return;
          const lbVec = [
            curCf,
            curOv,
            curBMon + sufBMon[pos],
            curBFri + sufBFri[pos],
            curWd + sufWd[pos],
            curDs14 + sufDs14[pos],
            curDs15 + sufDs15[pos],
            curKhtn + sufKhtn[pos],
            curMonFri + sufMonFri[pos],
          ];
          if (isTupleGreater(lbVec, bestSc, 9)) return;
          if (pos === comp.length) {
            const sc = [
              curCf,
              curOv,
              curBMon,
              curBFri,
              curWd,
              curDs14,
              curDs15,
              curKhtn,
              curMonFri,
              curEp,
              curSt,
            ];
            if (isTupleLess(sc, bestSc)) {
              bestSc = sc;
              bestAssign = curAssign.slice();
            }
            return;
          }

          const u = comp[pos];
          const it = items[u];
          const nOccs = it.occs.length;
          const candOrder = [];

          for (let wi = 0; wi < it.winKeys.length; wi++) {
            const ks = it.winKeys[wi];
            let addCf = 0;
            let addOv = 0;
            const touched = new Set();
            for (const k of ks) {
              const c = slotCounts.get(k) || 0;
              if (c >= 1) {
                addOv += 1;
                if (c === 1) {
                  const lastPipe = k.lastIndexOf("|");
                  const sess = k.slice(0, lastPipe);
                  if ((sessCf.get(sess) || 0) === 0 && !touched.has(sess)) {
                    touched.add(sess);
                    addCf += 1;
                  }
                }
              }
            }
            const [i0, j0] = it.wins[wi];
            const tt = it.winTtcd[wi];
            const pr = it.winPrio[wi];
            const ep = i0 === 0 || j0 === nOccs - 1 ? 0 : 1;
            candOrder.push([
              addCf,
              addOv,
              pBatchMon ? tt.bMon : 0,
              pBatchFri ? tt.bFri : 0,
              pFull ? tt.wd : 0,
              pr.ds14,
              pr.ds15,
              pr.khtn || 0,
              (pMon ? tt.mon : 0) + (pFri ? tt.fri : 0),
              ep,
              i0,
              wi,
            ]);
          }
          candOrder.sort(
            (a, b) =>
              a[0] - b[0] ||
              a[1] - b[1] ||
              a[2] - b[2] ||
              a[3] - b[3] ||
              a[4] - b[4] ||
              a[5] - b[5] ||
              a[6] - b[6] ||
              a[7] - b[7] ||
              a[8] - b[8] ||
              a[9] - b[9] ||
              a[10] - b[10] ||
              a[11] - b[11]
          );

          for (const [
            addCf,
            addOv,
            abMon,
            abFri,
            awd,
            ads14,
            ads15,
            akhtn,
            amonFri,
            ep,
            i0,
            wi,
          ] of candOrder) {
            const nextLb = [
              curCf + addCf,
              curOv + addOv,
              curBMon + abMon + sufBMon[pos + 1],
              curBFri + abFri + sufBFri[pos + 1],
              curWd + awd + sufWd[pos + 1],
              curDs14 + ads14 + sufDs14[pos + 1],
              curDs15 + ads15 + sufDs15[pos + 1],
              curKhtn + akhtn + sufKhtn[pos + 1],
              curMonFri + amonFri + sufMonFri[pos + 1],
            ];
            if (isTupleGreater(nextLb, bestSc, 9)) continue;
            const ks = it.winKeys[wi];
            let newCf = curCf;
            for (const k of ks) {
              const nextC = (slotCounts.get(k) || 0) + 1;
              slotCounts.set(k, nextC);
              if (nextC === 2) {
                const sess = k.slice(0, k.lastIndexOf("|"));
                const prevS = sessCf.get(sess) || 0;
                if (prevS === 0) newCf += 1;
                sessCf.set(sess, prevS + 1);
              }
            }
            curAssign[pos] = wi;
            dfs(
              pos + 1,
              newCf,
              curOv + addOv,
              curBMon + abMon,
              curBFri + abFri,
              curWd + awd,
              curDs14 + ads14,
              curDs15 + ads15,
              curKhtn + akhtn,
              curMonFri + amonFri,
              curEp + ep,
              curSt + i0
            );
            for (const k of ks) {
              const curC = slotCounts.get(k) || 0;
              if (curC === 2) {
                const sess = k.slice(0, k.lastIndexOf("|"));
                sessCf.set(sess, (sessCf.get(sess) || 1) - 1);
              }
              slotCounts.set(k, curC - 1);
            }
            if (reachedTheoLb()) return;
          }
        };

        dfs(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
        for (let pos = 0; pos < comp.length; pos++) {
          chosen[comp[pos]] = bestAssign[pos];
        }
        optConflictTotal += bestSc[0];
      }

      const daytimeShiftsByDay = new Map();
      const occupiedAfterDaytime = new Set();
      const weekLoad = new Map();
      const ahIndices = [];
      for (let idx = 0; idx < m; idx++) {
        const it = items[idx];
        const [i0, j0] = it.wins[chosen[idx]];
        const isAh = isAfterHoursClass(it.a.classNorm, afterHoursRulesObj);
        for (let k = i0; k <= j0; k++) {
          const o = it.occs[k];
          if (o.buoi === "SÁNG" || o.buoi === "CHIỀU") {
            const dk = `${o.w}|${o.thu}`;
            if (!daytimeShiftsByDay.has(dk)) daytimeShiftsByDay.set(dk, new Set());
            daytimeShiftsByDay.get(dk).add(o.buoi);
          }
          if (!isAh) {
            weekLoad.set(o.w, (weekLoad.get(o.w) || 0) + 1);
          }
        }
        if (isAh) {
          ahIndices.push(idx);
        } else {
          for (const sk of it.winKeys[chosen[idx]] || []) occupiedAfterDaytime.add(sk);
        }
      }

      const isTripleDayOcc = (o) => {
        if (!o || o.buoi !== "TỐI") return false;
        const sh = daytimeShiftsByDay.get(`${o.w}|${o.thu}`);
        return Boolean(sh && sh.has("SÁNG") && sh.has("CHIỀU"));
      };

      const cmpTuplesAsc = (a, b) => {
        for (let z = 0; z < a.length; z++) {
          if (a[z] !== b[z]) return a[z] - b[z];
        }
        return 0;
      };

      ahIndices.sort((ia, ib) => {
        const aHas4 = items[ia].occs.some((o) => (o.ppw || 0) >= 4) ? 0 : 1;
        const bHas4 = items[ib].occs.some((o) => (o.ppw || 0) >= 4) ? 0 : 1;
        if (aHas4 !== bHas4) return aHas4 - bHas4;
        return (items[ia].occs[0] ? items[ia].occs[0].w : 99) - (items[ib].occs[0] ? items[ib].occs[0].w : 99);
      });

      for (const idx of ahIndices) {
        const it = items[idx];
        const freeOccs = it.occs.filter(
          (o) => !(o.slots || []).some((sl) => occupiedAfterDaytime.has(`${o.w}|${o.thu}|${o.buoi}|${sl}`))
        );
        if (!freeOccs.length) continue;

        const quota = Number(it.a.total) || 0;
        const ltHours = Number(it.a.lt) || 0;
        const day4Occs = freeOccs.filter((o) => (o.ppw || 0) >= 4);
        const eveOccs = freeOccs.filter((o) => (o.ppw || 0) < 4);
        const examStartW = classExamHk2StartMap[it.a.classNorm] || null;

        if (day4Occs.length > 0) {
          const day4Sum = day4Occs.reduce((s, o) => s + (o.ppw || 0), 0);
          if (day4Sum >= quota) {
            const wAll = minimalSurplusWindows(day4Occs, quota);
            const wFil = filterTheoryWins(day4Occs, wAll, it.fwCutoff, it.ttcdDeadline);
            if (wFil.wins.length && (!it.rawTheorySatisfied || wFil.satisfied)) {
              let bestIdx = 0;
              let bestScore = null;
              wFil.wins.forEach(([wi0, wj0, , wSurp], wIdx) => {
                let peakL = 0;
                let sumL = 0;
                for (let k = wi0; k <= wj0; k++) {
                  const wl = (weekLoad.get(day4Occs[k].w) || 0) + 1;
                  if (wl > peakL) peakL = wl;
                  sumL += wl;
                }
                const sc = [wSurp, peakL, sumL, wi0];
                if (!bestScore || cmpTuplesAsc(sc, bestScore) < 0) {
                  bestScore = sc;
                  bestIdx = wIdx;
                }
              });
              it.occs = day4Occs;
              it.wins = wFil.wins;
              it.winKeys = wFil.wins.map(([i, j]) => winSlotKeys(day4Occs, i, j));
              it.winTtcd = wFil.wins.map(([i, j]) => calcWinTtcd(day4Occs, i, j, ltHours));
              chosen[idx] = bestIdx;
              it.optimizedAfterHoursComfort = true;
            }
          } else {
            const totalFreeSum = freeOccs.reduce((s, o) => s + (o.ppw || 0), 0);
            if (totalFreeSum >= quota) {
              const day4Weeks = new Set(day4Occs.map((o) => o.w));
              const eveComfortScore = (o) => {
                const baseL = weekLoad.get(o.w) || 0;
                const preTetPen = pAvoidPreTetW22 && o.w === preTetWeek ? 1 : 0;
                const peakAfter = baseL + (day4Weeks.has(o.w) ? 1 : 0) + 1;
                return [baseL + preTetPen, peakAfter, o.w];
              };

              const safeEve = (pAvoidAh3Shift ? eveOccs.filter((o) => !isTripleDayOcc(o)) : eveOccs)
                .slice()
                .sort((a, b) => cmpTuplesAsc(eveComfortScore(a), eveComfortScore(b)));
              const tripleEve = pAvoidAh3Shift
                ? eveOccs
                    .filter((o) => isTripleDayOcc(o))
                    .slice()
                    .sort((a, b) => cmpTuplesAsc(eveComfortScore(a), eveComfortScore(b)))
                : [];

              let pickedEve = [];
              let curSum = day4Sum;
              for (const o of safeEve) {
                if (curSum >= quota) break;
                pickedEve.push(o);
                curSum += o.ppw || 0;
              }

              if (curSum < quota && tripleEve.length > 0) {
                const needMore = quota - curSum;
                let pickedTriple = null;
                if (tripleEve.length <= 14) {
                  let bestTup = null;
                  for (let targetK = 1; targetK <= tripleEve.length; targetK++) {
                    const curPick = [];
                    const dfsComfort = (startI, addSum) => {
                      if (curPick.length === targetK) {
                        if (addSum < needMore) return;
                        const surp = addSum - needMore;
                        let sumBasePen = 0;
                        let maxPeak = 0;
                        let sumWeeks = 0;
                        for (const o of curPick) {
                          const bL = weekLoad.get(o.w) || 0;
                          const pt = pAvoidPreTetW22 && o.w === preTetWeek ? 1 : 0;
                          sumBasePen += bL + pt;
                          const pk = bL + (day4Weeks.has(o.w) ? 1 : 0) + 1;
                          if (pk > maxPeak) maxPeak = pk;
                          sumWeeks += o.w;
                        }
                        const tup = [sumBasePen, maxPeak, surp, sumWeeks];
                        if (!bestTup || cmpTuplesAsc(tup, bestTup) < 0) {
                          bestTup = tup;
                          pickedTriple = curPick.slice();
                        }
                        return;
                      }
                      const left = targetK - curPick.length;
                      for (let i = startI; i <= tripleEve.length - left; i++) {
                        curPick.push(tripleEve[i]);
                        dfsComfort(i + 1, addSum + (tripleEve[i].ppw || 0));
                        curPick.pop();
                      }
                    };
                    dfsComfort(0, 0);
                    if (pickedTriple) break;
                  }
                } else {
                  const tmp = [];
                  let acc = 0;
                  for (const o of tripleEve) {
                    tmp.push(o);
                    acc += o.ppw || 0;
                    if (acc >= needMore) break;
                  }
                  if (acc >= needMore) pickedTriple = tmp;
                }
                if (pickedTriple) pickedEve = pickedEve.concat(pickedTriple);
              }

              const combinedOccs = [...day4Occs, ...pickedEve].sort(
                (a, b) => (a.origIdx || 0) - (b.origIdx || 0)
              );
              const totalP = combinedOccs.reduce((s, o) => s + (o.ppw || 0), 0);
              if (totalP >= quota) {
                it.occs = combinedOccs;
                it.wins = [[0, combinedOccs.length - 1, totalP, totalP - quota]];
                it.winKeys = [winSlotKeys(combinedOccs, 0, combinedOccs.length - 1)];
                it.winTtcd = [calcWinTtcd(combinedOccs, 0, combinedOccs.length - 1, ltHours)];
                chosen[idx] = 0;
                it.optimizedAfterHoursComfort = true;
                it.avoidedTripleShift = pAvoidAh3Shift;
              }
            }
          }
        } else {
          const wAll = minimalSurplusWindows(freeOccs, quota);
          const wFil = filterTheoryWins(freeOccs, wAll, it.fwCutoff, it.ttcdDeadline);
          if (wFil.wins.length && (!it.rawTheorySatisfied || wFil.satisfied)) {
            let bestIdx = 0;
            let bestScore = null;
            wFil.wins.forEach(([wi0, wj0, , wSurp], wIdx) => {
              let tri = 0;
              let peakL = 0;
              let sumL = 0;
              for (let k = wi0; k <= wj0; k++) {
                const o = freeOccs[k];
                if (pAvoidAh3Shift && isTripleDayOcc(o)) tri += 1;
                const wl = (weekLoad.get(o.w) || 0) + 1;
                if (wl > peakL) peakL = wl;
                sumL += wl;
              }
              const endW = freeOccs[wj0].w;
              const examBufferMiss = examStartW && endW >= examStartW - 1 ? 1 : 0;
              const sc = [tri, examBufferMiss, peakL, sumL, wSurp, endW, wi0];
              if (!bestScore || cmpTuplesAsc(sc, bestScore) < 0) {
                bestScore = sc;
                bestIdx = wIdx;
              }
            });
            it.occs = freeOccs;
            it.wins = wFil.wins;
            it.winKeys = wFil.wins.map(([i, j]) => winSlotKeys(freeOccs, i, j));
            it.winTtcd = wFil.wins.map(([i, j]) => calcWinTtcd(freeOccs, i, j, ltHours));
            chosen[idx] = bestIdx;
            it.optimizedAfterHoursComfort = true;
          }
        }

        const [finI, finJ] = it.wins[chosen[idx]];
        for (let k = finI; k <= finJ; k++) {
          const ow = it.occs[k].w;
          weekLoad.set(ow, (weekLoad.get(ow) || 0) + 1);
        }
        for (const sk of it.winKeys[chosen[idx]] || []) occupiedAfterDaytime.add(sk);
      }

      const groupRank = (it) => {
        if (it.fwCutoff && requireCsskFirst2w) return 0;
        if (it.ttcdDeadline && requireHs13PreTtcd) return 1;
        if (it.isDs14 && pDs14Early) return 2;
        if (it.isDs15 && pDs15Late) return 4;
        return 3;
      };
      const rankedIndices = Array.from({ length: m }, (_, idx) => idx).sort(
        (ia, ib) =>
          groupRank(items[ia]) - groupRank(items[ib]) ||
          items[ia].slack - items[ib].slack ||
          items[ib].contention - items[ia].contention ||
          items[ib].a.total - items[ia].a.total ||
          items[ia].a.classNorm.localeCompare(items[ib].a.classNorm)
      );

      const teacherItemsOut = [];
      const teacherRules = [];
      rankedIndices.forEach((idx, pos) => {
        const rank = pos + 1;
        const it = items[idx];
        const a = it.a;
        const wi = chosen[idx];
        const [i0, j0, setPeriods, surplus] = it.wins[wi];
        const rawOccs = it.rawOccs || it.occs;
        const rawTotal = rawOccs.length;
        const needCnt = j0 - i0 + 1;
        const freeCnt = Math.max(0, rawTotal - needCnt);
        const selWeeks = [];
        const chosenOrigSet = new Set();
        for (let k = i0; k <= j0; k++) {
          selWeeks.push(it.occs[k].w);
          chosenOrigSet.add(it.occs[k].origIdx || k + 1);
        }
        const wkLabel = formatWeeksCompactList(selWeeks);
        const origStart = it.occs[i0].origIdx || i0 + 1;
        const origEnd = it.occs[j0].origIdx || j0 + 1;
        const excludeSlots = [];
        const skipLabels = [];
        for (let oi = origStart; oi <= origEnd; oi++) {
          if (!chosenOrigSet.has(oi)) {
            const sk = rawOccs[oi - 1];
            if (sk) {
              const skey = `${sk.w}|${sk.thu}|${sk.buoi}`;
              if (!excludeSlots.includes(skey)) {
                excludeSlots.push(skey);
                skipLabels.push(formatExcludeSlotShort(skey));
              }
            }
          }
        }

        let ruleMode = "full";
        let ruleText = "Giữ toàn bộ khung";
        let ruleObj = null;

        if (excludeSlots.length > 0) {
          ruleMode = "range_n";
          ruleText = `Buổi ${origStart}-${origEnd} (trừ ${skipLabels.join(", ")})`;
          ruleObj = {
            id: `auto-${t}-${a.classNorm}-${rank}`,
            enabled: true,
            teacher: t,
            subject: a.subject,
            classNorm: a.classNorm,
            mode: "range_n",
            from: origStart,
            to: origEnd,
            excludeSlots,
            note: `Gợi ý App (${wkLabel}, trừ ${skipLabels.join(", ")})`,
          };
        } else if (origStart === 1 && origEnd === rawTotal) {
          ruleMode = "full";
          ruleText = "Giữ toàn bộ khung";
        } else if (origStart === 1) {
          ruleMode = "first_n";
          ruleText = `${needCnt} buổi đầu`;
          ruleObj = {
            id: `auto-${t}-${a.classNorm}-${rank}`,
            enabled: true,
            teacher: t,
            subject: a.subject,
            classNorm: a.classNorm,
            mode: "first_n",
            count: needCnt,
            note: `Gợi ý App (${wkLabel})`,
          };
        } else if (origEnd === rawTotal) {
          ruleMode = "last_n";
          ruleText = `${needCnt} buổi sau`;
          ruleObj = {
            id: `auto-${t}-${a.classNorm}-${rank}`,
            enabled: true,
            teacher: t,
            subject: a.subject,
            classNorm: a.classNorm,
            mode: "last_n",
            count: needCnt,
            note: `Gợi ý App (${wkLabel})`,
          };
        } else {
          ruleMode = "range_n";
          ruleText = `Buổi ${origStart}-${origEnd}`;
          ruleObj = {
            id: `auto-${t}-${a.classNorm}-${rank}`,
            enabled: true,
            teacher: t,
            subject: a.subject,
            classNorm: a.classNorm,
            mode: "range_n",
            from: origStart,
            to: origEnd,
            note: `Gợi ý App (${wkLabel})`,
          };
        }

        let priorityLevel = "flex";
        let priorityLabel = "Linh hoạt";
        let reason = `Dư ${freeCnt} buổi, xếp sau cùng`;
        if (it.slack <= 1) {
          priorityLevel = "fixed";
          priorityLabel = "Cố định";
          reason = "Khung vừa khít, cần chốt trước";
        } else if (it.slack <= 3) {
          priorityLevel = "high";
          priorityLabel = "Ưu tiên cao";
          reason = `Chỉ có ${it.slack} phương án chọn`;
        } else if (it.slack <= 6 || it.contention > 0) {
          priorityLevel = "medium";
          priorityLabel = "Ưu tiên vừa";
          reason =
            it.contention > 0
              ? `Có ${it.slack} phương án, cần lách trùng`
              : `Có ${it.slack} phương án`;
        }

        if (ruleObj) {
          teacherRules.push(ruleObj);
          allRules.push(ruleObj);
        }

        const ttInfo = it.winTtcd[wi] || {
          wd: 0,
          mon: 0,
          fri: 0,
          bMon: 0,
          bMonLt: 0,
          bFri: 0,
          weeksHit: [],
          batchMonWeeks: [],
          batchMonLtWeeks: [],
          batchFriWeeks: [],
        };
        const maxSelW = selWeeks.length ? Math.max(...selWeeks) : null;
        const theoryRuleKind = it.fwCutoff
          ? "first_n_weeks"
          : it.ttcdDeadline
          ? "before_ttcd"
          : null;
        let preTtcdOk = true;
        if (it.fwCutoff) {
          preTtcdOk =
            maxSelW !== null &&
            maxSelW <= it.fwCutoff.maxAllowedWeek &&
            (!it.ttcdDeadline || maxSelW < it.ttcdDeadline);
        } else if (it.ttcdDeadline) {
          preTtcdOk = maxSelW !== null && maxSelW < it.ttcdDeadline;
        }
        let reasonOut = reason;
        if (it.fwCutoff && requireCsskFirst2w) {
          reasonOut = `Học LT ${it.fwRule.maxFirstWeeks || 2} tuần đầu (${it.fwCutoff.allowedWeeksLabel}; từ W${it.fwCutoff.practiceStartWeek} có lịch TH/TT), ưu tiên 1`;
        } else if (it.ttcdDeadline && requireHs13PreTtcd) {
          reasonOut = it.preferLatePreTtcd
            ? `${needCnt} buổi sau (càng muộn càng tốt trước W${it.ttcdDeadline}; phần còn lại GV khác dạy)`
            : `${reason}; học LT trước W${it.ttcdDeadline}`;
        } else if (it.isDs14 && pDs14Early) {
          reasonOut = `${reason}; ưu tiên 1: hoàn tất trước Thi HK2 W32–33 & TTTN W34–43`;
        } else if (it.isKhtn && pKhtnLate) {
          reasonOut = `${reason}; ưu tiên 2: gom cuối khung W39–42 (trước GDQP W43–44)`;
        } else if (it.isKhtn && pKhtnAfterDs14) {
          reasonOut = `${reason}; ưu tiên 2: xếp sau khi xong DS 14 (sau W${ds14TargetEndW})`;
        } else if (it.isDs15 && pDs15Late && !it.optimizedAfterHoursComfort) {
          reasonOut = it.isDs15Day
            ? `${reason}; bắt đầu từ W${postTtcdWeek} (sau TTCĐ), dư tuần đệm trước thi HK2`
            : `${reason}; ưu tiên xếp cuối kỳ`;
        }
        if (it.optimizedAfterHoursComfort) {
          const has4h = it.occs.slice(i0, j0 + 1).some((o) => (o.ppw || 0) >= 4);
          reasonOut = has4h
            ? "Lớp ngoài giờ không né TTCĐ; ưu tiên ngày 4h (ít buổi nhất) và tuần nhẹ"
            : "Lớp ngoài giờ không né TTCĐ; xếp tuần nhẹ và dư tuần đệm trước thi HK2";
        }
        if (it.avoidedTripleShift && !it.optimizedAfterHoursComfort) {
          reasonOut = `${reasonOut}; ưu tiên tránh ngày 3 ca`;
        }
        if (it.avoidedPreTetW22 && !it.optimizedAfterHoursComfort) {
          reasonOut = `${reasonOut}; né W${preTetWeek} sát Tết`;
        }
        let itemTripleShiftDays = 0;
        for (let k = i0; k <= j0; k++) {
          if (isTripleDayOcc(it.occs[k])) itemTripleShiftDays += 1;
        }
        teacherItemsOut.push({
          rank,
          teacher: t,
          subject: a.subject,
          classNorm: a.classNorm,
          quota: a.total,
          rawPeriods: it.rawPeriods,
          setPeriods,
          surplus,
          needSessions: needCnt,
          totalSessions: rawTotal,
          freeSessions: freeCnt,
          slack: it.slack,
          contention: it.contention,
          priorityLevel,
          priorityLabel,
          reason: reasonOut,
          ruleMode,
          ruleText,
          weeksLabel: wkLabel,
          theoryRuleKind,
          maxFirstWeeks: it.fwRule ? it.fwRule.maxFirstWeeks || 2 : null,
          allowedWeeksLabel: it.fwCutoff ? it.fwCutoff.allowedWeeksLabel : "",
          practiceStartWeek: it.fwCutoff ? it.fwCutoff.practiceStartWeek : null,
          ttcdDeadline: it.ttcdDeadline || null,
          preTtcdOk,
          ttcdWeekday: ttInfo.wd,
          ttcdMonAm: ttInfo.mon,
          ttcdFriPm: ttInfo.fri,
          ttcdBatchStartMonAm: ttInfo.bMon,
          ttcdBatchStartMonAmLt: ttInfo.bMonLt,
          ttcdBatchEndFriPm: ttInfo.bFri,
          ttcdBatchStartWeeksHit: ttInfo.batchMonWeeks,
          ttcdBatchStartLtWeeksHit: ttInfo.batchMonLtWeeks,
          ttcdBatchEndWeeksHit: ttInfo.batchFriWeeks,
          ttcdWeeksHit: ttInfo.weeksHit,
          tripleShiftDays: itemTripleShiftDays,
          rule: ruleObj,
        });
      });

      // Compute distinct TTCĐ weekday/MonAM/FriPM/batch-start-MonAM/batch-end-FriPM sessions across the chosen plan
      const optWdSet = new Set();
      const optMonSet = new Set();
      const optFriSet = new Set();
      const optBMonSet = new Set();
      const optBMonLtSet = new Set();
      const optBFriSet = new Set();
      const optDayShifts = new Map();
      const optPreTetSatSet = new Set();
      const optPreTetFriPmSet = new Set();
      const optPreTetFriAmSet = new Set();
      for (let idx = 0; idx < m; idx++) {
        const it = items[idx];
        const ltHours = Number(it.a.lt) || 0;
        const [i0, j0] = it.wins[chosen[idx]];
        let cumHours = 0;
        for (let k = i0; k <= j0; k++) {
          const o = it.occs[k];
          const dk = `${o.w}|${o.thu}`;
          if (!optDayShifts.has(dk)) optDayShifts.set(dk, new Set());
          optDayShifts.get(dk).add(o.buoi);
          if (o.w === preTetWeek) {
            if (o.thu === "7") optPreTetSatSet.add(o.buoi);
            else if (o.thu === "6" && o.buoi === "CHIỀU") optPreTetFriPmSet.add("CHIỀU");
            else if (o.thu === "6" && o.buoi === "SÁNG") optPreTetFriAmSet.add("SÁNG");
          }
          const isLtSession = ltHours > 0 && cumHours < ltHours;
          if (
            tTtcdSet.has(o.w) &&
            ["2", "3", "4", "5", "6"].includes(o.thu) &&
            (o.buoi === "SÁNG" || o.buoi === "CHIỀU")
          ) {
            optWdSet.add(`${o.w}|${o.thu}|${o.buoi}`);
            if (o.thu === "2" && o.buoi === "SÁNG") optMonSet.add(o.w);
            if (o.thu === "6" && o.buoi === "CHIỀU") optFriSet.add(o.w);
          }
          if (tBatchStartSet.has(o.w) && o.thu === "2" && o.buoi === "SÁNG") {
            optBMonSet.add(o.w);
            if (isLtSession) optBMonLtSet.add(o.w);
          }
          if (tBatchEndSet.has(o.w) && o.thu === "6" && o.buoi === "CHIỀU") {
            optBFriSet.add(o.w);
          }
          cumHours += o.ppw || 0;
        }
      }
      const optTripleEntries = [];
      for (const [dk, sh] of optDayShifts.entries()) {
        if (sh.has("SÁNG") && sh.has("CHIỀU") && sh.has("TỐI")) {
          const [wStr, thuStr] = dk.split("|");
          optTripleEntries.push({ w: parseInt(wStr, 10), thu: thuStr });
        }
      }
      optTripleEntries.sort(
        (a, b) => a.w - b.w || THU_ORDER.indexOf(a.thu) - THU_ORDER.indexOf(b.thu)
      );
      const optTripleShiftDayLabels = optTripleEntries.map(
        (e) => `W${e.w} ${e.thu === "CN" ? "CN" : `T${e.thu}`}`
      );
      const optPreTetLabels = [];
      if (optPreTetSatSet.size) optPreTetLabels.push("T7");
      if (optPreTetFriPmSet.size) optPreTetLabels.push("Chiều T6");
      if (optPreTetFriAmSet.size) optPreTetLabels.push("Sáng T6");
      const optPreTetW22Hits = {
        sat: optPreTetSatSet.size,
        friPm: optPreTetFriPmSet.size,
        friAm: optPreTetFriAmSet.size,
        total: optPreTetSatSet.size + optPreTetFriPmSet.size + optPreTetFriAmSet.size,
        labels: optPreTetLabels,
      };

      byTeacher.push({
        teacher: t,
        rawConflicts: rawConflictCount,
        optimizedConflicts: optConflictTotal,
        reducedConflicts: Math.max(0, rawConflictCount - optConflictTotal),
        optTtcdWeekday: optWdSet.size,
        optTtcdMonAm: optMonSet.size,
        optTtcdFriPm: optFriSet.size,
        optTtcdBatchStartMonAm: optBMonSet.size,
        optTtcdBatchStartMonAmLt: optBMonLtSet.size,
        optTtcdBatchEndFriPm: optBFriSet.size,
        optTtcdBatchStartWeeksHit: Array.from(optBMonSet).sort((a, b) => a - b),
        optTtcdBatchEndWeeksHit: Array.from(optBFriSet).sort((a, b) => a - b),
        optTripleShiftDays: optTripleShiftDayLabels.length,
        optTripleShiftDayLabels,
        optPreTetW22Hits,
        totalClasses: teacherItemsOut.length,
        rulesCount: teacherRules.length,
        items: teacherItemsOut,
      });
    }

    return {
      byTeacher,
      rules: allRules,
      totalRawConflicts: byTeacher.reduce((acc, x) => acc + x.rawConflicts, 0),
      totalOptimizedConflicts: byTeacher.reduce((acc, x) => acc + x.optimizedConflicts, 0),
    };
  }

  function computeTeacherClassSwapPlan(sourceBlocks, allAssignments, swapTeachers, options = {}) {
    const teachers = Array.isArray(swapTeachers) ? swapTeachers.filter(Boolean) : [];
    const preferOriginalFirst = options.preferOriginalFirst !== false;
    const tSet = new Set(teachers);

    if (teachers.length < 2) {
      return {
        swapTeachers: teachers,
        preferOriginalFirst,
        beforeConflicts: 0,
        afterConflicts: 0,
        reducedConflicts: 0,
        beforeByTeacher: {},
        afterByTeacher: {},
        swaps: [],
        ownerMap: {},
      };
    }

    const blkByKey = new Map();
    for (const b of sourceBlocks || []) {
      const k = `${b.subject}|${b.classNorm}`;
      if (!blkByKey.has(k)) blkByKey.set(k, []);
      blkByKey.get(k).push(b);
    }

    const slotIdMap = new Map();
    const sessIdMap = new Map();
    const slotToSess = [];
    const assigns = [];

    for (const a of allAssignments || []) {
      const blks = blkByKey.get(`${a.subject}|${a.classNorm}`) || [];
      const sidSet = new Set();
      const schedParts = [];
      for (const b of blks) {
        const wLbl = formatWeeksCompactList(b.weeks || []);
        schedParts.push(`${formatDayLabel(b.thu)} ${b.buoi} ${wLbl}`);
        for (const w of b.weeks || []) {
          const skSess = `${w}|${b.thu}|${b.buoi}`;
          let sidSess = sessIdMap.get(skSess);
          if (sidSess === undefined) {
            sidSess = sessIdMap.size;
            sessIdMap.set(skSess, sidSess);
          }
          for (const sl of b.slots || []) {
            const sk = `${w}|${b.thu}|${b.buoi}|${sl}`;
            let sid = slotIdMap.get(sk);
            if (sid === undefined) {
              sid = slotIdMap.size;
              slotIdMap.set(sk, sid);
              slotToSess.push(sidSess);
            }
            sidSet.add(sid);
          }
        }
      }
      assigns.push({
        ...a,
        origTeacher: a.teacher,
        sids: Array.from(sidSet),
        scheduleSummary: schedParts.join(", "),
      });
    }

    const numSlots = slotIdMap.size;
    const numSess = sessIdMap.size;
    const slotCountsBuf = new Uint16Array(Math.max(1, numSlots));
    const sessHitBuf = new Uint8Array(Math.max(1, numSess));

    const scoreTeacher = (idxs) => {
      slotCountsBuf.fill(0);
      sessHitBuf.fill(0);
      let cfCount = 0;
      let ovCount = 0;
      for (let p = 0; p < idxs.length; p++) {
        const sids = assigns[idxs[p]].sids;
        for (let q = 0; q < sids.length; q++) {
          const s = sids[q];
          const next = slotCountsBuf[s] + 1;
          slotCountsBuf[s] = next;
          if (next === 2) {
            const sess = slotToSess[s];
            if (sessHitBuf[sess] === 0) {
              sessHitBuf[sess] = 1;
              cfCount += 1;
            }
          }
          if (next >= 2) ovCount += 1;
        }
      }
      return [cfCount, ovCount];
    };

    const owners = assigns.map((a) => a.origTeacher);
    const byT = new Map();
    for (const t of teachers) byT.set(t, []);
    assigns.forEach((a, idx) => {
      if (tSet.has(a.origTeacher)) byT.get(a.origTeacher).push(idx);
    });

    const tSc = new Map();
    const beforeByTeacher = {};
    let beforeConflicts = 0;
    for (const t of teachers) {
      const sc = scoreTeacher(byT.get(t));
      tSc.set(t, sc);
      beforeByTeacher[t] = sc[0];
      beforeConflicts += sc[0];
    }

    // Group swap-compatible buckets: exact same subject + exact same quota (preserves exact hours per teacher)
    const buckets = new Map();
    assigns.forEach((a, idx) => {
      if (!tSet.has(a.origTeacher)) return;
      const bk = `${a.subject}|${a.total}`;
      if (!buckets.has(bk)) buckets.set(bk, []);
      buckets.get(bk).push(idx);
    });

    const isLess3 = (a0, a1, a2, b0, b1, b2) => {
      if (a0 !== b0) return a0 < b0;
      if (a1 !== b1) return a1 < b1;
      return a2 < b2;
    };

    // Phase 1: fast 2-way swaps
    for (let iter = 0; iter < 60; iter++) {
      let best = null;
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;

      for (const idxs of buckets.values()) {
        if (idxs.length < 2) continue;
        for (let p1 = 0; p1 < idxs.length; p1++) {
          const i = idxs[p1];
          const ti = owners[i];
          const sciOld = tSc.get(ti);
          const listI = byT.get(ti);
          for (let p2 = p1 + 1; p2 < idxs.length; p2++) {
            const j = idxs[p2];
            const tj = owners[j];
            if (ti === tj) continue;
            const scjOld = tSc.get(tj);
            if (sciOld[0] + scjOld[0] === 0) continue;

            const li = listI.filter((x) => x !== i);
            li.push(j);
            const lj = byT.get(tj).filter((x) => x !== j);
            lj.push(i);

            const sciNew = scoreTeacher(li);
            const scjNew = scoreTeacher(lj);
            const dcf = sciNew[0] - sciOld[0] + (scjNew[0] - scjOld[0]);
            const dov = sciNew[1] - sciOld[1] + (scjNew[1] - scjOld[1]);
            const dch =
              (tj === assigns[i].origTeacher ? 0 : 1) +
              (ti === assigns[j].origTeacher ? 0 : 1) -
              (ti === assigns[i].origTeacher ? 0 : 1) -
              (tj === assigns[j].origTeacher ? 0 : 1);

            if (isLess3(dcf, dov, dch, b0, b1, b2)) {
              b0 = dcf;
              b1 = dov;
              b2 = dch;
              best = { i, j, li, lj, sciNew, scjNew };
            }
          }
        }
      }
      if (!best) break;
      const ti = owners[best.i];
      const tj = owners[best.j];
      byT.set(ti, best.li);
      byT.set(tj, best.lj);
      owners[best.i] = tj;
      owners[best.j] = ti;
      tSc.set(ti, best.sciNew);
      tSc.set(tj, best.scjNew);
    }

    // Phase 2: 3-way cyclic swaps (handles 3-teacher & 4-teacher rotations)
    if (teachers.length >= 3) {
      let phase2Evals = 0;
      const MAX_3WAY_EVALS = 40000;
      for (let iter = 0; iter < 20 && phase2Evals < MAX_3WAY_EVALS; iter++) {
        let best = null;
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;

        for (const idxs of buckets.values()) {
          if (phase2Evals >= MAX_3WAY_EVALS) break;
          if (idxs.length < 3) continue;
          for (let p1 = 0; p1 < idxs.length && phase2Evals < MAX_3WAY_EVALS; p1++) {
            const i = idxs[p1];
            const ti = owners[i];
            const sciOld = tSc.get(ti);
            for (let p2 = p1 + 1; p2 < idxs.length && phase2Evals < MAX_3WAY_EVALS; p2++) {
              const j = idxs[p2];
              const tj = owners[j];
              if (ti === tj) continue;
              const scjOld = tSc.get(tj);
              for (let p3 = p2 + 1; p3 < idxs.length && phase2Evals < MAX_3WAY_EVALS; p3++) {
                const k = idxs[p3];
                const tk = owners[k];
                if (tk === ti || tk === tj) continue;
                const sckOld = tSc.get(tk);
                if (sciOld[0] + scjOld[0] + sckOld[0] === 0) continue;

                const dirs = [
                  [tk, ti, tj],
                  [tj, tk, ti],
                ];
                for (const [niT, njT, nkT] of dirs) {
                  phase2Evals += 1;
                  if (phase2Evals > MAX_3WAY_EVALS) break;
                  const gi = njT === ti ? j : k;
                  const gj = niT === tj ? i : k;
                  const gk = niT === tk ? i : j;
                  const li = byT.get(ti).filter((x) => x !== i);
                  li.push(gi);
                  const lj = byT.get(tj).filter((x) => x !== j);
                  lj.push(gj);
                  const lk = byT.get(tk).filter((x) => x !== k);
                  lk.push(gk);

                  const sciNew = scoreTeacher(li);
                  const scjNew = scoreTeacher(lj);
                  const sckNew = scoreTeacher(lk);
                  const dcf =
                    sciNew[0] - sciOld[0] + (scjNew[0] - scjOld[0]) + (sckNew[0] - sckOld[0]);
                  if (dcf > b0) continue;
                  const dov =
                    sciNew[1] - sciOld[1] + (scjNew[1] - scjOld[1]) + (sckNew[1] - sckOld[1]);
                  const dch =
                    (niT === assigns[i].origTeacher ? 0 : 1) +
                    (njT === assigns[j].origTeacher ? 0 : 1) +
                    (nkT === assigns[k].origTeacher ? 0 : 1) -
                    (ti === assigns[i].origTeacher ? 0 : 1) -
                    (tj === assigns[j].origTeacher ? 0 : 1) -
                    (tk === assigns[k].origTeacher ? 0 : 1);

                  if (isLess3(dcf, dov, dch, b0, b1, b2)) {
                    b0 = dcf;
                    b1 = dov;
                    b2 = dch;
                    best = { i, j, k, niT, njT, nkT, li, lj, lk, sciNew, scjNew, sckNew };
                  }
                }
              }
            }
          }
        }
        if (!best) break;
        const ti = owners[best.i];
        const tj = owners[best.j];
        const tk = owners[best.k];
        byT.set(ti, best.li);
        byT.set(tj, best.lj);
        byT.set(tk, best.lk);
        owners[best.i] = best.niT;
        owners[best.j] = best.njT;
        owners[best.k] = best.nkT;
        tSc.set(ti, best.sciNew);
        tSc.set(tj, best.scjNew);
        tSc.set(tk, best.sckNew);
      }
    }

    const afterByTeacher = {};
    let afterConflicts = 0;
    for (const t of teachers) {
      const sc = tSc.get(t);
      afterByTeacher[t] = sc[0];
      afterConflicts += sc[0];
    }

    const swaps = [];
    const ownerMap = {};
    assigns.forEach((a, idx) => {
      const newT = owners[idx];
      if (newT !== a.origTeacher) {
        ownerMap[`${a.subject}|${a.classNorm}`] = newT;
        swaps.push({
          subject: a.subject,
          classNorm: a.classNorm,
          quota: a.total,
          fromTeacher: a.origTeacher,
          toTeacher: newT,
          scheduleSummary: a.scheduleSummary,
        });
      }
    });
    swaps.sort(
      (a, b) =>
        a.subject.localeCompare(b.subject) ||
        a.fromTeacher.localeCompare(b.fromTeacher) ||
        a.classNorm.localeCompare(b.classNorm)
    );

    return {
      swapTeachers: teachers,
      preferOriginalFirst,
      beforeConflicts,
      afterConflicts,
      reducedConflicts: Math.max(0, beforeConflicts - afterConflicts),
      beforeByTeacher,
      afterByTeacher,
      swaps,
      ownerMap,
    };
  }

  function applyOwnerMap(rawBlocks, allAssignments, ownerMap) {
    if (!ownerMap || !Object.keys(ownerMap).length) {
      return { blocks: rawBlocks, assignments: allAssignments };
    }
    const nextAssignments = (allAssignments || []).map((a) => {
      const k = `${a.subject}|${a.classNorm}`;
      const newT = ownerMap[k];
      if (newT && newT !== a.teacher) {
        return { ...a, swappedFrom: a.teacher, teacher: newT };
      }
      return a;
    });
    const nextBlocks = (rawBlocks || []).map((b) => {
      const k = `${b.subject}|${b.classNorm}`;
      const newT = ownerMap[k];
      if (newT && newT !== b.teacher) {
        return { ...b, swappedFrom: b.teacher, teacher: newT };
      }
      return b;
    });
    return { blocks: nextBlocks, assignments: nextAssignments };
  }

  function recomputePayload(baseData, rules, options = {}) {
    const khdtCalendar =
      options.khdtCalendar ||
      baseData.khdtCalendar ||
      (root.HK2_KHDT && root.HK2_KHDT.byClass ? root.HK2_KHDT : null);
    const khdtFiltered = filterBlocksByKhdt(baseData.rawBlocks || baseData.blocks || [], khdtCalendar);
    const baseRawBlocks = khdtFiltered.blocks;
    const baseAllAssignments = baseData.allAssignments || baseData.assignments || [];
    const allNonSchedule = baseData.allNonScheduleItems || baseData.nonScheduleItems || [];

    const classBusySet = new Set();
    for (const cb of baseData.classBusy || []) {
      if (typeof cb === "string") {
        classBusySet.add(cb);
      } else if (cb && cb.classNorm) {
        classBusySet.add(`${cb.classNorm}|${cb.week}|${cb.thu}|${cb.buoi}`);
      }
    }

    const defaultActive = rules.defaultActiveTeachers || rules.teachers;
    const effTeachers =
      Array.isArray(options.activeTeachers)
        ? options.activeTeachers
        : Array.isArray(baseData.activeTeachers)
        ? baseData.activeTeachers
        : defaultActive.slice();
    const effTeacherSet = new Set(effTeachers);

    const useAutoSuggest = Boolean(options.useAutoSuggest);
    const useTeacherSwap = Boolean(options.useTeacherSwap);
    const preferOriginalFirst = options.preferOriginalFirst !== false;
    const swapTeachers = Array.isArray(options.swapTeachers)
      ? options.swapTeachers.filter((t) => (rules.teachers || []).includes(t))
      : (rules.teachers || []).slice();
    const userSplits =
      options.sessionSplits !== undefined
        ? options.sessionSplits
        : rules.sessionSplits || [];

    const khdtTtcd = baseData.khdtTtcd || {
      sourceFile: "",
      sheetName: "",
      weekDates: {},
      items: [],
      allWeeks: [],
    };
    const ttcdAssignments = baseData.ttcdAssignments || [];
    const requirePreTtcdFlag = options.requirePreTtcd !== false;
    const requireCsskFirst2w =
      typeof options.requireCsskFirst2w === "boolean"
        ? options.requireCsskFirst2w
        : requirePreTtcdFlag;
    const requireHs13PreTtcd =
      typeof options.requireHs13PreTtcd === "boolean"
        ? options.requireHs13PreTtcd
        : requirePreTtcdFlag;
    const tetWeeksArr =
      (khdtCalendar && khdtCalendar.globalBlockedWeeks && khdtCalendar.globalBlockedWeeks.tet) ||
      [23, 24, 25];
    const preTetWeek = tetWeeksArr.length ? Math.min(...tetWeeksArr) - 1 : 22;
    const ttcdPrefs = {
      requireCsskFirst2w,
      avoidTtcdBatchStartMonAm: Boolean(options.avoidTtcdBatchStartMonAm),
      avoidTtcdBatchEndFriPm: Boolean(options.avoidTtcdBatchEndFriPm),
      avoidTtcdFull: Boolean(options.avoidTtcdFull),
      requireHs13PreTtcd,
      preferDs14Early: Boolean(options.preferDs14Early),
      preferDs15Late: Boolean(options.preferDs15Late),
      preferKhtnAfterDs14: Boolean(options.preferKhtnAfterDs14),
      preferKhtnLate: Boolean(options.preferKhtnLate),
      avoidAfterHours3ShiftDay: Boolean(options.avoidAfterHours3ShiftDay),
      avoidPreTetW22: options.avoidPreTetW22 !== false,
      preTetWeek,
      avoidTtcdMonAm: Boolean(options.avoidTtcdMonAm),
      avoidTtcdFriPm: Boolean(options.avoidTtcdFriPm),
      requirePreTtcd: requireCsskFirst2w || requireHs13PreTtcd,
    };
    const preTtcdSummary = computeTtcdSummary(khdtTtcd, ttcdAssignments, [], rules.teachers || effTeachers);
    const ttcdWeeksByTeacher = {};
    const ttcdBatchStartWeeksByTeacher = {};
    const ttcdBatchEndWeeksByTeacher = {};
    for (const ti of preTtcdSummary.byTeacher || []) {
      ttcdWeeksByTeacher[ti.teacher] = ti.weeks || [];
      ttcdBatchStartWeeksByTeacher[ti.teacher] = ti.batchStartWeeks || [];
      ttcdBatchEndWeeksByTeacher[ti.teacher] = ti.batchEndWeeks || [];
    }
    const classTtcdDeadlineMap = buildClassTtcdDeadlineMap(khdtTtcd, ttcdAssignments, rules);
    const classExamHk2StartMap = {};
    if (khdtCalendar && khdtCalendar.byClass) {
      for (const [cn, info] of Object.entries(khdtCalendar.byClass)) {
        if (info && Array.isArray(info.examHk2Weeks) && info.examHk2Weeks.length) {
          classExamHk2StartMap[cn] = Math.min(...info.examHk2Weeks);
        }
      }
    }
    const preTtcdSubjects = rules.preTtcdSubjects || ["CSSK cộng đồng", "QLHS & CSSKSSCĐ"];
    const firstWeeksTheoryRules = rules.firstWeeksTheoryRules || [];
    const ttcdOptPack = {
      ...ttcdPrefs,
      afterHoursClasses: rules.afterHoursClasses || ["DS 14A", "DS 15A"],
      ttcdWeeksByTeacher,
      ttcdBatchStartWeeksByTeacher,
      ttcdBatchEndWeeksByTeacher,
      classTtcdDeadlineMap,
      classExamHk2StartMap,
      preTtcdSubjects,
      firstWeeksTheoryRules,
    };

    // 2-tier priority:
    // - preferOriginalFirst = true: optimize class swaps on RAW Lịch gốc first, then apply splits/free slots
    // - preferOriginalFirst = false: optimize class swaps on trimmed/active schedule (after splits/auto-split)
    let swapSourceBlocks = baseRawBlocks;
    if (!preferOriginalFirst && swapTeachers.length >= 2) {
      const preSplits = useAutoSuggest
        ? computeAutoSplitPlan(baseRawBlocks, baseAllAssignments, swapTeachers, ttcdOptPack).rules
        : userSplits;
      swapSourceBlocks = applySessionSplits(baseRawBlocks, preSplits);
    }

    const teacherSwapPlan = computeTeacherClassSwapPlan(
      swapSourceBlocks,
      baseAllAssignments,
      swapTeachers,
      { preferOriginalFirst }
    );

    let rawBlocks = baseRawBlocks;
    let allAssignments = baseAllAssignments;
    if (useTeacherSwap && teacherSwapPlan.swaps.length) {
      const applied = applyOwnerMap(baseRawBlocks, baseAllAssignments, teacherSwapPlan.ownerMap);
      rawBlocks = applied.blocks;
      allAssignments = applied.assignments;
    }

    const autoPlan = computeAutoSplitPlan(rawBlocks, allAssignments, effTeachers, ttcdOptPack);
    const sessionSplits = useAutoSuggest ? autoPlan.rules : userSplits;

    const matchedBlocks = applySessionSplits(
      rawBlocks.filter((b) => effTeacherSet.has(b.teacher)),
      sessionSplits
    );
    const scheduledAssignments = allAssignments.filter((a) => effTeacherSet.has(a.teacher));
    const nonScheduleItems = allNonSchedule.filter((x) => effTeacherSet.has(x.teacher));

    const slotMap = new Map();
    const teacherBusy = new Set();
    for (const blk of matchedBlocks) {
      for (const w of blk.weeks) {
        teacherBusy.add(`${blk.teacher}|${w}|${blk.thu}|${blk.buoi}`);
        for (const sl of blk.slots) {
          const sk = `${blk.teacher}|${w}|${blk.thu}|${blk.buoi}|${sl}`;
          if (!slotMap.has(sk)) slotMap.set(sk, []);
          slotMap.get(sk).push(blk);
        }
      }
    }

    const conflictGroups = new Map();
    for (const [sk, blks] of slotMap.entries()) {
      if (blks.length < 2) continue;
      blks.forEach((b) => (b.isConflict = true));
      const [teacher, wStr, thu, buoi, slStr] = sk.split("|");
      const week = parseInt(wStr, 10);
      const sl = parseInt(slStr, 10);
      const gk = `${teacher}|${week}|${thu}|${buoi}`;
      if (!conflictGroups.has(gk)) {
        conflictGroups.set(gk, {
          teacher,
          week,
          thu,
          buoi,
          slots: new Set(),
          blocks: new Map(),
        });
      }
      const cg = conflictGroups.get(gk);
      cg.slots.add(sl);
      blks.forEach((b) => cg.blocks.set(b.id, b));
    }

    const swapDefaults = rules.swapOptions || {};
    const allowSat =
      options.allowSat !== undefined
        ? Boolean(options.allowSat)
        : Boolean(swapDefaults.allowSat);
    const allowSun =
      options.allowSun !== undefined
        ? Boolean(options.allowSun)
        : Boolean(swapDefaults.allowSun);

    const conflictsOut = Array.from(conflictGroups.values())
      .sort((a, b) => {
        if (a.teacher !== b.teacher) return lexCmp(a.teacher, b.teacher);
        if (a.week !== b.week) return a.week - b.week;
        const ti = THU_ORDER.indexOf(a.thu) - THU_ORDER.indexOf(b.thu);
        if (ti !== 0) return ti;
        return lexCmp(a.buoi, b.buoi);
      })
      .map((cg) => {
        const blksList = Array.from(cg.blocks.values()).sort((a, b) => {
          return (
            lexCmp(a.classNorm, b.classNorm) ||
            lexCmp(a.subject, b.subject) ||
            lexCmp(a.localGroup || a.rawGroup || "", b.localGroup || b.rawGroup || "") ||
            lexCmp(a.id, b.id)
          );
        });
        const involvedClasses = Array.from(new Set(blksList.map((b) => b.classNorm))).sort(lexCmp);
        const daySlots = getCandidateSlots(cg.teacher, cg.week, teacherBusy, allowSat, allowSun);
        const ahSlots = getAfterHoursCandidateSlots(cg.teacher, cg.week, teacherBusy);
        const isPreTetSkipSlot = (thu, buoi) =>
          thu === "7" || (thu === "6" && (buoi === "CHIỀU" || buoi === "SÁNG"));
        const preTetSlotOrderPen = (s) => {
          if (!ttcdPrefs.avoidPreTetW22 || cg.week !== preTetWeek) return 0;
          if (s[0] === "7") return 3;
          if (s[0] === "6" && s[1] === "CHIỀU") return 2;
          if (s[0] === "6" && s[1] === "SÁNG") return 1;
          return 0;
        };
        const hasNonPreTetByClass = new Map();
        for (const cn of involvedClasses) {
          const allowedList = isAfterHoursClass(cn, rules) ? ahSlots : daySlots;
          const freeAll = allowedList.filter(
            (s) => !classBusySet.has(`${cn}|${cg.week}|${s[0]}|${s[1]}`)
          );
          hasNonPreTetByClass.set(
            cn,
            freeAll.some((s) => !isPreTetSkipSlot(s[0], s[1]))
          );
        }
        const candSlotList = [...daySlots, ...ahSlots].sort(
          (a, b) => preTetSlotOrderPen(a) - preTetSlotOrderPen(b)
        );
        const slotBuckets = [];
        const slotSeen = new Set();
        for (const s of candSlotList) {
          const sk = `${s[0]}|${s[1]}`;
          if (slotSeen.has(sk)) continue;
          slotSeen.add(sk);
          const skipPreTet =
            ttcdPrefs.avoidPreTetW22 && cg.week === preTetWeek && isPreTetSkipSlot(s[0], s[1]);
          const freeFor = involvedClasses.filter((cn) => {
            if (skipPreTet && hasNonPreTetByClass.get(cn)) return false;
            const isAh = isAfterHoursClass(cn, rules);
            const allowedList = isAh ? ahSlots : daySlots;
            const isAllowedSlot = allowedList.some((as) => as[0] === s[0] && as[1] === s[1]);
            return isAllowedSlot && !classBusySet.has(`${cn}|${cg.week}|${s[0]}|${s[1]}`);
          });
          if (freeFor.length) {
            slotBuckets.push(`${formatDayLabel(s[0])} ${s[1]} (${freeFor.join(", ")})`);
          }
        }
        const suggestions = slotBuckets;
        const timeLabel = `${formatDayLabel(cg.thu)} ${cg.buoi}`;
        blksList.forEach((b) => b.conflictDetails.push(`Tuần ${cg.week}: ${timeLabel}`));
        const sortedSlots = Array.from(cg.slots).sort((a, b) => a - b);
        return {
          teacher: cg.teacher,
          week: cg.week,
          thu: cg.thu,
          buoi: cg.buoi,
          timeLabel,
          slots: sortedSlots,
          slotsText: formatSlotsCompact(sortedSlots),
          items: blksList.map((b) => ({
            id: b.id,
            classNorm: b.classNorm,
            subject: b.subject,
            rawText: b.rawText,
            group: b.localGroup || b.rawGroup,
          })),
          summary: blksList.map((b) => `${b.classNorm} (${b.subject})`).join(" | "),
          suggestions,
          proposalStatus: "infeasible",
          proposalText: "",
          proposalMoves: [],
          proposalStay: "",
        };
      });

    const byTeacherWeek = new Map();
    for (const cf of conflictsOut) {
      const k = `${cf.teacher}|${cf.week}`;
      if (!byTeacherWeek.has(k)) byTeacherWeek.set(k, []);
      byTeacherWeek.get(k).push(cf);
    }
    for (const wkCfs of byTeacherWeek.values()) {
      const tName = wkCfs[0].teacher;
      const wNum = wkCfs[0].week;
      const isTtcdWk = (ttcdWeeksByTeacher[tName] || []).includes(wNum);
      const isBatchStartWk = (ttcdBatchStartWeeksByTeacher[tName] || []).includes(wNum);
      const isBatchEndWk = (ttcdBatchEndWeeksByTeacher[tName] || []).includes(wNum);
      solveWeekProposals(
        wkCfs,
        tName,
        wNum,
        teacherBusy,
        classBusySet,
        allowSat,
        allowSun,
        isTtcdWk,
        ttcdPrefs,
        isBatchStartWk,
        isBatchEndWk,
        rules
      );
    }

    const proposalSummary = {
      totalConflicts: conflictsOut.length,
      resolvedCount: conflictsOut.filter((c) => c.proposalStatus === "resolved").length,
      partialCount: conflictsOut.filter((c) => c.proposalStatus === "partial").length,
      infeasibleCount: conflictsOut.filter((c) => c.proposalStatus === "infeasible").length,
      allowSat,
      allowSun,
    };

    const scheduledByKey = new Map();
    const blocksByKey = new Map();
    for (const b of matchedBlocks) {
      const k = `${b.teacher}|${b.subject}|${b.classNorm}`;
      scheduledByKey.set(k, (scheduledByKey.get(k) || 0) + b.totalPeriods);
      blocksByKey.set(k, (blocksByKey.get(k) || 0) + 1);
    }

    const teacherTotals = {};
    for (const t of effTeachers) {
      teacherTotals[t] = {
        teacher: t,
        quotaScheduled: 0,
        actualScheduled: 0,
        nonScheduledHours: 0,
        conflictCount: 0,
        unscheduledCount: 0,
      };
    }

    const assignmentStats = scheduledAssignments.map((a) => {
      const k = `${a.teacher}|${a.subject}|${a.classNorm}`;
      const actual = scheduledByKey.get(k) || 0;
      const quota = a.total;
      const diff = actual - quota;
      let status = "Dư";
      if (actual === 0) {
        status = "Chưa có trên Lịch gốc";
        teacherTotals[a.teacher].unscheduledCount += 1;
      } else if (Math.abs(diff) < 0.01) {
        status = "Đủ";
      } else if (diff < 0) {
        status = "Thiếu";
      }
      teacherTotals[a.teacher].quotaScheduled += quota;
      teacherTotals[a.teacher].actualScheduled += actual;
      return {
        ...a,
        actualPeriods: actual,
        diff,
        blockCount: blocksByKey.get(k) || 0,
        status,
      };
    });

    for (const item of nonScheduleItems) {
      teacherTotals[item.teacher].nonScheduledHours += item.total;
    }
    for (const c of conflictsOut) {
      teacherTotals[c.teacher].conflictCount += 1;
    }

    const allWeeks = Array.from(new Set(matchedBlocks.flatMap((b) => b.weeks))).sort(
      (a, b) => a - b
    );

    const ttcdSummary = computeTtcdSummary(khdtTtcd, ttcdAssignments, matchedBlocks, effTeachers);
    const khdtAdvisory = computeKhdtAdvisory(matchedBlocks, khdtCalendar, effTeachers);
    const preTtcdChecks = computePreTtcdChecks(
      matchedBlocks,
      rawBlocks,
      scheduledAssignments,
      classTtcdDeadlineMap,
      preTtcdSubjects,
      firstWeeksTheoryRules
    );

    return {
      generatedAt: baseData.generatedAt || new Date().toLocaleString("vi-VN"),
      timestampTag: baseData.timestampTag || formatTimestamp(new Date()),
      sourceFiles: baseData.sourceFiles || {},
      warnings: baseData.warnings || [],
      teachers: rules.teachers,
      activeTeachers: effTeachers,
      weeks: allWeeks,
      teacherTotals: effTeachers.map((t) => teacherTotals[t]),
      assignments: assignmentStats,
      nonScheduleItems,
      blocks: matchedBlocks,
      conflicts: conflictsOut,
      proposalSummary,
      rawBlocks,
      allAssignments,
      allNonScheduleItems: allNonSchedule,
      khdtTtcd,
      khdtCalendar,
      khdtFilterSummary: khdtFiltered.summary,
      khdtAdvisory,
      ttcdAssignments,
      ttcdSummary,
      ttcdPrefs,
      preTtcdChecks,
      autoPlan,
      useAutoSuggest,
      teacherSwapPlan,
      useTeacherSwap,
      preferOriginalFirst,
      swapTeachers,
      classBusy: baseData.classBusy || [],
    };
  }

  function computeTtcdSummary(khdtInfo, ttcdAssignments, matchedBlocks, effTeachers) {
    const khdt = khdtInfo || { sourceFile: "", sheetName: "", weekDates: {}, items: [], allWeeks: [] };
    const weekDates = khdt.weekDates || {};
    const khdtItems = khdt.items || [];
    const assigns = ttcdAssignments || [];

    // Count ONLY Mon-Fri SÁNG/CHIỀU (ignore T7, CN, TỐI)
    const weekdaySlots = new Map();
    for (const b of matchedBlocks || []) {
      const t = b.teacher;
      const thu = b.thu;
      const buoi = b.buoi;
      if (["2", "3", "4", "5", "6"].includes(thu) && (buoi === "SÁNG" || buoi === "CHIỀU")) {
        for (const w of b.weeks || []) {
          const key = `${t}|${w}`;
          if (!weekdaySlots.has(key)) weekdaySlots.set(key, new Set());
          weekdaySlots.get(key).add(`${thu}|${buoi}`);
        }
      }
    }

    const fmtWeekRange = (w) => {
      const d = weekDates[String(w)];
      return d && d.start && d.end ? `${d.start}-${d.end}` : "";
    };

    const byTeacher = [];
    for (const t of effTeachers || []) {
      const tAssigns = assigns.filter((a) => a.teacher === t);
      const weekMap = new Map();
      const batchStartSet = new Set();
      const batchEndSet = new Set();
      let scope = "none";

      if (tAssigns.length) {
        scope = "teacher";
        for (const a of tAssigns) {
          const aTokens = new Set(a.classTokens || []);
          const matchedKhdtWeeks = new Set();
          if (khdtItems.length && aTokens.size) {
            for (const ki of khdtItems) {
              if ((ki.classTokens || []).some((tok) => aTokens.has(tok))) {
                (ki.weeks || []).forEach((w) => matchedKhdtWeeks.add(w));
              }
            }
          }
          const effWks = matchedKhdtWeeks.size
            ? Array.from(matchedKhdtWeeks).sort((x, y) => x - y)
            : (a.weeks || []).slice();
          if (effWks.length) {
            batchStartSet.add(Math.min(...effWks));
            batchEndSet.add(Math.max(...effWks));
          }
          for (const w of effWks) {
            if (!weekMap.has(w)) weekMap.set(w, { classes: [], sites: [] });
            const entry = weekMap.get(w);
            if (a.classRaw && !entry.classes.includes(a.classRaw)) entry.classes.push(a.classRaw);
            if (a.site && !entry.sites.includes(a.site)) entry.sites.push(a.site);
          }
        }
      } else if (khdtItems.length) {
        scope = "khdt-all";
        const multiItems = khdtItems.filter((ki) => (ki.weeks || []).length >= 2);
        const batchSrc = multiItems.length ? multiItems : khdtItems;
        for (const ki of batchSrc) {
          if ((ki.weeks || []).length) {
            batchStartSet.add(Math.min(...ki.weeks));
            batchEndSet.add(Math.max(...ki.weeks));
          }
        }
        for (const ki of khdtItems) {
          for (const w of ki.weeks || []) {
            if (!weekMap.has(w)) weekMap.set(w, { classes: [], sites: [] });
            const entry = weekMap.get(w);
            if (ki.classLabel && !entry.classes.includes(ki.classLabel)) {
              entry.classes.push(ki.classLabel);
            }
          }
        }
      }

      const weeksSorted = Array.from(weekMap.keys()).sort((a, b) => a - b);
      const batchStartSorted = Array.from(batchStartSet).sort((a, b) => a - b);
      const batchEndSorted = Array.from(batchEndSet).sort((a, b) => a - b);
      const weekRows = [];
      let totalWd = 0;
      let totalMonAm = 0;
      let totalFriPm = 0;
      let totalBatchStartMonAm = 0;
      let totalBatchEndFriPm = 0;
      const monAmWeeks = [];
      const friPmWeeks = [];
      const batchStartMonAmWeeks = [];
      const batchEndFriPmWeeks = [];
      const allSites = [];

      for (const w of weeksSorted) {
        const key = `${t}|${w}`;
        const wdSet = weekdaySlots.get(key) || new Set();
        const wdCnt = wdSet.size;
        const hasMonAm = wdSet.has("2|SÁNG");
        const hasFriPm = wdSet.has("6|CHIỀU");
        const isBatchStart = batchStartSet.has(w);
        const isBatchEnd = batchEndSet.has(w);
        const hasBatchStartMonAm = isBatchStart && hasMonAm;
        const hasBatchEndFriPm = isBatchEnd && hasFriPm;
        totalWd += wdCnt;
        if (hasMonAm) {
          totalMonAm += 1;
          monAmWeeks.push(w);
        }
        if (hasFriPm) {
          totalFriPm += 1;
          friPmWeeks.push(w);
        }
        if (hasBatchStartMonAm) {
          totalBatchStartMonAm += 1;
          batchStartMonAmWeeks.push(w);
        }
        if (hasBatchEndFriPm) {
          totalBatchEndFriPm += 1;
          batchEndFriPmWeeks.push(w);
        }
        const info = weekMap.get(w);
        for (const s of info.sites) {
          if (!allSites.includes(s)) allSites.push(s);
        }
        const sortedWd = Array.from(wdSet)
          .map((s) => s.split("|"))
          .sort((a, b) => {
            const ta = THU_ORDER.includes(a[0]) ? THU_ORDER.indexOf(a[0]) : 99;
            const tb = THU_ORDER.includes(b[0]) ? THU_ORDER.indexOf(b[0]) : 99;
            if (ta !== tb) return ta - tb;
            const ba = BUOI_ORDER.includes(a[1]) ? BUOI_ORDER.indexOf(a[1]) : 99;
            const bb = BUOI_ORDER.includes(b[1]) ? BUOI_ORDER.indexOf(b[1]) : 99;
            return ba - bb;
          });
        weekRows.push({
          week: w,
          dateRange: fmtWeekRange(w),
          classes: info.classes,
          sites: info.sites,
          overlapWeekdaySessions: wdCnt,
          hasMonAm,
          hasFriPm,
          isBatchStart,
          isBatchEnd,
          hasBatchStartMonAm,
          hasBatchEndFriPm,
          overlapSlotLabels: sortedWd.map(([th, bu]) => `${formatDayLabel(th)} ${bu}`),
        });
      }

      byTeacher.push({
        teacher: t,
        scope,
        weeks: weeksSorted,
        batchStartWeeks: batchStartSorted,
        batchEndWeeks: batchEndSorted,
        totalWeeks: weeksSorted.length,
        totalBatchStartWeeks: batchStartSorted.length,
        totalBatchEndWeeks: batchEndSorted.length,
        totalOverlapWeekdaySessions: totalWd,
        totalMonAmSessions: totalMonAm,
        totalFriPmSessions: totalFriPm,
        totalBatchStartMonAmSessions: totalBatchStartMonAm,
        totalBatchEndFriPmSessions: totalBatchEndFriPm,
        monAmWeeks,
        friPmWeeks,
        batchStartMonAmWeeks,
        batchEndFriPmWeeks,
        sites: allSites,
        byWeek: weekRows,
      });
    }

    return {
      sourceFile: khdt.sourceFile || "",
      sheetName: khdt.sheetName || "",
      allKhdtWeeks: khdt.allWeeks || [],
      byTeacher,
    };
  }

  root.HK2Engine = {
    THU_ORDER,
    BUOI_ORDER,
    formatDayLabel,
    formatExcludeSlotShort,
    formatSlotsCompact,
    formatWeeksCompactList,
    formatTimestamp,
    isAfterHoursClass,
    getCandidateSlotsForClass,
    filterBlocksByKhdt,
    computeKhdtAdvisory,
    computeTtcdSummary,
    computePreTtcdChecks,
    computeAutoSplitPlan,
    computeTeacherClassSwapPlan,
    recomputePayload,
    applySessionSplits,
    colToLetter,
    _internal: {
      normWs,
      decodeA1Range,
      parseWeekRange,
      normalizeClassString,
      buildColumnClassName,
      matchSubjectRule,
      filterBlockWeeks,
      fmtDateDdMm,
      fmtDateIso,
      expandClassTokens,
      expandKhdtClassTokens,
      DEFAULT_KHDT_POLICY,
      classifyKhdtCell,
      matchTeacherName,
      parseWeeksExpr,
    },
  };
})(typeof window !== "undefined" ? window : globalThis);
