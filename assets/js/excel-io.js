/* Lazy-loaded ExcelJS I/O and Export Engine for LichGiangHK2_20262027 */
(function (root) {
  "use strict";

  const MAX_WORKSHEET_ROWS = 5000;
  const MAX_WORKSHEET_COLS = 500;
  const MAX_TEACHER_CLONE_ROWS = 2000;

  function getEngine() {
    if (!root.HK2Engine || !root.HK2Engine._internal) {
      throw new Error("HK2Engine chưa được nạp trước excel-io.js");
    }
    return root.HK2Engine;
  }

  function safeSheetText(val) {
    if (root.HK2Security && typeof root.HK2Security.safeSheetText === "function") {
      return root.HK2Security.safeSheetText(val);
    }
    const s = String(val ?? "");
    return /^[\t\r\n ]*[=+\-@]|^[\t\r]/.test(s) ? `'${s}` : s;
  }

  function assertSafeWorkbookDimensions(wb) {
    for (const ws of wb.worksheets || []) {
      if (ws.rowCount > MAX_WORKSHEET_ROWS || ws.columnCount > MAX_WORKSHEET_COLS) {
        throw new Error(
          `Sheet "${ws.name}" vượt quá giới hạn an toàn (${ws.rowCount}x${ws.columnCount}, tối đa ${MAX_WORKSHEET_ROWS}x${MAX_WORKSHEET_COLS}).`
        );
      }
    }
  }

  function cloneModelFast(obj) {
    if (typeof structuredClone === "function") {
      try {
        return structuredClone(obj);
      } catch (_) {}
    }
    return JSON.parse(JSON.stringify(obj));
  }

  async function classifyWorkbookBuffer(ExcelJS, buffer) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buffer);
    assertSafeWorkbookDimensions(wb);
    const rawNames = wb.worksheets.map((ws) => ws.name.trim());
    const names = rawNames.map((s) => s.toLowerCase().replace(/[-_\s]+/g, " "));
    if (names.some((n) => n === "lịch gốc" || n === "lich goc")) {
      return { kind: "lich_goc", wb };
    }
    if (names.includes("@2026") || names.some((n) => n.startsWith("@"))) {
      return { kind: "phan_gio", wb };
    }
    if (rawNames.some((s) => s === "26-27" || /^\d{2}\s*[-–]\s*\d{2}$/.test(s))) {
      return { kind: "khdt", wb };
    }
    return { kind: null, wb };
  }

  function parseKhdtFromWorkbook(wb, sourceFileName, rules) {
    const eng = getEngine();
    const {
      normWs,
      decodeA1Range,
      fmtDateDdMm,
      fmtDateIso,
      expandClassTokens,
      expandKhdtClassTokens,
      DEFAULT_KHDT_POLICY,
      classifyKhdtCell,
    } = eng._internal;

    if (!wb) {
      return { sourceFile: "", sheetName: "", weekDates: {}, items: [], allWeeks: [], calendar: null };
    }
    const ws =
      wb.getWorksheet("26-27") ||
      wb.worksheets.find((s) => /^\d{2}\s*[-–]\s*\d{2}$/.test(s.name.trim())) ||
      wb.worksheets[0];
    const maxR = Math.min(ws.rowCount, MAX_WORKSHEET_ROWS);
    const maxC = Math.min(ws.columnCount, MAX_WORKSHEET_COLS);

    const rawGrid = Array.from({ length: maxR }, () => new Array(maxC).fill(null));
    const fillGrid = Array.from({ length: maxR }, () => new Array(maxC).fill(null));
    const readFillMeta = (cell) => {
      const f = cell && cell.fill;
      const fg = f && f.fgColor;
      if (!f || !fg || f.type !== "pattern" || !f.pattern || f.pattern === "none") {
        return { rgb: "", theme: null };
      }
      let rgb = "";
      if (fg.argb && !["00000000", "FFFFFFFF"].includes(String(fg.argb).toUpperCase())) {
        rgb = String(fg.argb).slice(-6).toUpperCase();
      }
      const theme = fg.theme !== undefined && fg.theme !== null ? Number(fg.theme) : null;
      return { rgb, theme };
    };
    for (let r = 1; r <= maxR; r++) {
      const row = ws.getRow(r);
      for (let c = 1; c <= maxC; c++) {
        const cell = row.getCell(c);
        rawGrid[r - 1][c - 1] = cell.value;
        fillGrid[r - 1][c - 1] = readFillMeta(cell);
      }
    }
    const merges = (ws.model && ws.model.merges) || [];
    for (const ref of merges) {
      const [minR, minC, bMaxR, bMaxC] = decodeA1Range(ref);
      const val = rawGrid[minR - 1] ? rawGrid[minR - 1][minC - 1] : null;
      const fMeta = fillGrid[minR - 1] ? fillGrid[minR - 1][minC - 1] : { rgb: "", theme: null };
      for (let r = minR; r <= bMaxR && r <= maxR; r++) {
        for (let c = minC; c <= bMaxC && c <= maxC; c++) {
          if (rawGrid[r - 1]) rawGrid[r - 1][c - 1] = val;
          if (fillGrid[r - 1]) fillGrid[r - 1][c - 1] = fMeta;
        }
      }
    }

    let weekRow = 5;
    for (let r = 1; r <= Math.min(12, maxR); r++) {
      if (normWs(rawGrid[r - 1][0]).toLowerCase().includes("tuần")) {
        weekRow = r;
        break;
      }
    }

    const weekCols = [];
    const weekDates = {};
    const calWeekDates = {};
    for (let c = 2; c <= maxC; c++) {
      const s = normWs(rawGrid[weekRow - 1][c - 1]);
      if (!/^\d{1,2}$/.test(s)) continue;
      const wNum = parseInt(s, 10);
      weekCols.push([c, wNum]);
      const v1 = weekRow < maxR ? rawGrid[weekRow][c - 1] : null;
      const v2 = weekRow + 1 < maxR ? rawGrid[weekRow + 1][c - 1] : null;
      const dStart = fmtDateDdMm(v1);
      const dEnd = fmtDateDdMm(v2);
      weekDates[String(wNum)] = { start: dStart, end: dEnd };
      calWeekDates[String(wNum)] = {
        start: dStart,
        end: dEnd,
        startIso: fmtDateIso(v1),
        endIso: fmtDateIso(v2),
      };
    }

    const items = [];
    const allWeeksSet = new Set();
    const cohorts = [];
    const byClass = {};
    const tetGlobal = new Set();
    const startDataRow = weekRow + 3;
    for (let r = startDataRow; r <= maxR; r++) {
      const clsLabel = normWs(rawGrid[r - 1][0]);
      if (!clsLabel || clsLabel.toLowerCase().startsWith("ghi chú")) continue;
      const hitWeeks = [];
      const eventsRaw = [];
      for (const [c, wNum] of weekCols) {
        const val = normWs(rawGrid[r - 1][c - 1]);
        const txt = val.toUpperCase();
        if (txt.includes("CỘNG ĐỒNG") || txt.includes("CONG DONG") || txt.includes("TTCĐ")) {
          hitWeeks.push(wNum);
        }
        if (wNum < 19) continue;
        const fm = (fillGrid[r - 1] && fillGrid[r - 1][c - 1]) || { rgb: "", theme: null };
        const info = classifyKhdtCell(val, fm.rgb, fm.theme);
        if (!info) continue;
        if (info.type === "tet") tetGlobal.add(wNum);
        const lastEv = eventsRaw[eventsRaw.length - 1];
        if (
          lastEv &&
          lastEv.type === info.type &&
          lastEv.label === info.label &&
          lastEv.blockedBuois.join("|") === info.blockedBuois.join("|") &&
          lastEv.weeks[lastEv.weeks.length - 1] === wNum - 1
        ) {
          lastEv.weeks.push(wNum);
        } else {
          eventsRaw.push({
            type: info.type,
            label: info.label,
            blockedBuois: [...info.blockedBuois],
            weeks: [wNum],
          });
        }
      }
      if (hitWeeks.length) {
        hitWeeks.forEach((w) => allWeeksSet.add(w));
        items.push({
          classLabel: clsLabel,
          classTokens: expandClassTokens(clsLabel, rules),
          weeks: hitWeeks,
          label: "CỘNG ĐỒNG",
        });
      }
      if (eventsRaw.length) {
        const tokens = expandKhdtClassTokens(clsLabel, rules);
        const collectWks = (types) =>
          Array.from(
            new Set(eventsRaw.filter((e) => types.includes(e.type)).flatMap((e) => e.weeks))
          ).sort((a, b) => a - b);
        const examHk1 = collectWks(["exam_hk1"]);
        const examHk2 = collectWks(["exam_hk2"]);
        const tetWks = collectWks(["tet"]);
        const tttnWks = collectWks(["tttn"]);
        const gdqpWks = collectWks(["gdqp"]);
        const ttcdWks = collectWks(["ttcd"]);
        const hk2Start = examHk1.length ? Math.max(...examHk1, ...tetWks) + 1 : 19;
        const hk2End = examHk2.length ? Math.min(...examHk2) - 1 : 52;
        cohorts.push({
          row: r,
          classLabel: clsLabel,
          classTokens: tokens,
          hk2StartWeek: hk2Start,
          hk2EndWeek: hk2End,
          tetWeeks: tetWks,
          examHk1Weeks: examHk1,
          examHk2Weeks: examHk2,
          tttnWeeks: tttnWks,
          gdqpWeeks: gdqpWks,
          ttcdWeeks: ttcdWks,
          events: eventsRaw,
        });
        for (const tok of tokens) {
          byClass[tok] = {
            classLabel: clsLabel,
            hk2StartWeek: hk2Start,
            hk2EndWeek: hk2End,
            tetWeeks: tetWks,
            examHk1Weeks: examHk1,
            examHk2Weeks: examHk2,
            tttnWeeks: tttnWks,
            gdqpWeeks: gdqpWks,
            ttcdWeeks: ttcdWks,
            events: eventsRaw,
          };
        }
      }
    }

    const calendar = {
      sourceFile: sourceFileName || "",
      sheetName: ws.name,
      weekDates: calWeekDates,
      globalBlockedWeeks: { tet: tetGlobal.size ? Array.from(tetGlobal).sort((a, b) => a - b) : [23, 24, 25] },
      enforcementPolicy: DEFAULT_KHDT_POLICY,
      cohorts,
      byClass,
    };

    return {
      sourceFile: sourceFileName || "",
      sheetName: ws.name,
      weekDates,
      items,
      allWeeks: Array.from(allWeeksSet).sort((a, b) => a - b),
      calendar,
    };
  }

  function parseAssignmentsFromWorkbook(wb, rules) {
    const eng = getEngine();
    const {
      normWs,
      normalizeClassString,
      matchTeacherName,
      parseWeeksExpr,
      expandClassTokens,
    } = eng._internal;

    const ws = wb.getWorksheet("@2026") || wb.worksheets[0];
    const maxR = Math.min(ws.rowCount, MAX_WORKSHEET_ROWS);
    const maxC = Math.min(ws.columnCount, MAX_WORKSHEET_COLS);
    const allRuleTeachers = [
      ...(Array.isArray(rules.teachers) ? rules.teachers : []),
      ...(Array.isArray(rules.extraTeachers) ? rules.extraTeachers : []),
    ];
    const targetTeachers = new Set(allRuleTeachers);
    const ignoreSubs = new Set(rules.ignoreSubjects || []);

    const headers = {};
    const r1 = ws.getRow(1);
    for (let c = 1; c <= maxC; c++) {
      const h = normWs(r1.getCell(c).value);
      if (h) headers[h] = c;
    }
    const colMon = headers["Môn"] || 2;
    const colLop = headers["Lớp"] || 3;
    const colLt = headers["LT"] || 5;
    const colTh = headers["TH"] || 6;
    const colCong = headers["Cộng"] || 7;
    const colHk2 = headers["HK2"] || 12;
    const colNote = headers["Note"] || 13;

    const scheduledAssignments = [];
    const nonScheduleItems = [];

    for (let r = 2; r <= maxR; r++) {
      const row = ws.getRow(r);
      const teacher = normWs(row.getCell(colHk2).value);
      if (!targetTeachers.has(teacher)) continue;

      const mon = normWs(row.getCell(colMon).value);
      const lopRaw = normWs(row.getCell(colLop).value);
      const lopNorm = lopRaw ? normalizeClassString(lopRaw, rules) : "";
      const numVal = (v) => {
        if (v && typeof v === "object" && v.result !== undefined) return Number(v.result) || 0;
        return Number(v) || 0;
      };
      const lt = numVal(row.getCell(colLt).value);
      const th = numVal(row.getCell(colTh).value);
      const cong = numVal(row.getCell(colCong).value) || lt + th;
      const note = normWs(row.getCell(colNote).value);

      const item = {
        row: r,
        teacher,
        subject: mon,
        classRaw: lopRaw,
        classNorm: lopNorm,
        lt,
        th,
        total: cong,
        note,
      };
      if (ignoreSubs.has(mon)) {
        nonScheduleItems.push(item);
      } else {
        scheduledAssignments.push(item);
      }
    }

    const ttcdAssignments = [];
    let hdrRow = null;
    let colTLop = null;
    let colTSite = null;
    let colTWeeks = null;
    let colTGv = null;
    for (let r = 1; r <= Math.min(30, maxR); r++) {
      const row = ws.getRow(r);
      const rowMap = new Map();
      for (let c = 14; c <= maxC; c++) {
        const k = normWs(row.getCell(c).value).toLowerCase();
        if (k) rowMap.set(k, c);
      }
      let gvC = null;
      let wkC = null;
      for (const [k, c] of rowMap.entries()) {
        if (k.includes("cb hướng dẫn") || k.includes("hướng dẫn")) gvC = c;
        if (k === "tuần" || k.startsWith("tuần")) wkC = c;
      }
      if (gvC && wkC) {
        hdrRow = r;
        colTGv = gvC;
        colTWeeks = wkC;
        for (const [k, c] of rowMap.entries()) {
          if (k.includes("lớp") || k.includes("nhóm")) colTLop = c;
          if (k.includes("cơ sở")) colTSite = c;
        }
        colTLop = colTLop || gvC - 6;
        colTSite = colTSite || gvC - 2;
        break;
      }
    }

    if (hdrRow && colTGv && colTWeeks) {
      for (let r = hdrRow + 1; r <= maxR; r++) {
        const row = ws.getRow(r);
        const rawGv = normWs(row.getCell(colTGv).value);
        const rawWk = normWs(row.getCell(colTWeeks).value);
        if (!rawGv && !rawWk) continue;
        const teacher = matchTeacherName(rawGv, allRuleTeachers);
        if (!teacher) continue;
        const rawCls = colTLop ? normWs(row.getCell(colTLop).value) : "";
        const rawSite = colTSite ? normWs(row.getCell(colTSite).value) : "";
        const wkList = Array.from(parseWeeksExpr(rawWk)).sort((a, b) => a - b);
        ttcdAssignments.push({
          teacher,
          classRaw: rawCls,
          classTokens: expandClassTokens(rawCls, rules),
          site: rawSite,
          weeksRaw: rawWk,
          weeks: wkList,
        });
      }
    }

    if (Array.isArray(rules.extraAssignments)) {
      const seenExtra = new Set(
        scheduledAssignments.map((a) => `${a.teacher}|${a.subject}|${a.classNorm}`)
      );
      let nextRow = maxR + 1;
      for (const ea of rules.extraAssignments) {
        if (!ea || !ea.teacher || !ea.subject || !ea.classNorm) continue;
        const k = `${ea.teacher}|${ea.subject}|${ea.classNorm}`;
        if (seenExtra.has(k)) continue;
        seenExtra.add(k);
        scheduledAssignments.push({
          row: ea.row || nextRow++,
          teacher: ea.teacher,
          subject: ea.subject,
          classRaw: ea.classRaw || ea.classNorm,
          classNorm: ea.classNorm,
          lt: Number(ea.lt) || 0,
          th: Number(ea.th) || 0,
          total: Number(ea.total) || (Number(ea.lt) || 0) + (Number(ea.th) || 0),
          note: ea.note || "",
        });
      }
    }

    return { scheduledAssignments, nonScheduleItems, ttcdAssignments };
  }

  function analyzeWorkbooks(lichGocWb, phanGioWb, fileNames, rules, options = {}) {
    const { scheduledAssignments, nonScheduleItems, ttcdAssignments } = parseAssignmentsFromWorkbook(
      phanGioWb,
      rules
    );
    return analyzeLichGocWithAssignments(
      lichGocWb,
      scheduledAssignments,
      nonScheduleItems,
      fileNames,
      rules,
      { ...options, ttcdAssignments }
    );
  }

  function analyzeLichGocWithAssignments(
    lichGocWb,
    scheduledAssignments,
    nonScheduleItems,
    fileNames,
    rules,
    options = {}
  ) {
    const eng = getEngine();
    const {
      normWs,
      decodeA1Range,
      parseWeekRange,
      buildColumnClassName,
      matchSubjectRule,
      filterBlockWeeks,
    } = eng._internal;

    const mergedAssigns = Array.isArray(scheduledAssignments) ? scheduledAssignments.slice() : [];
    if (rules && Array.isArray(rules.extraAssignments)) {
      const seenAssign = new Set(
        mergedAssigns.map((a) => `${a.teacher}|${a.subject}|${a.classNorm}`)
      );
      let nextRow = 900;
      for (const ea of rules.extraAssignments) {
        if (!ea || !ea.teacher || !ea.subject || !ea.classNorm) continue;
        const k = `${ea.teacher}|${ea.subject}|${ea.classNorm}`;
        if (seenAssign.has(k)) continue;
        seenAssign.add(k);
        mergedAssigns.push({
          row: ea.row || nextRow++,
          teacher: ea.teacher,
          subject: ea.subject,
          classRaw: ea.classRaw || ea.classNorm,
          classNorm: ea.classNorm,
          lt: Number(ea.lt) || 0,
          th: Number(ea.th) || 0,
          total: Number(ea.total) || (Number(ea.lt) || 0) + (Number(ea.th) || 0),
          note: ea.note || "",
        });
      }
    }

    const warnings = [];
    const assignLookup = new Map();
    for (const a of mergedAssigns) {
      const k = `${a.subject}|${a.classNorm}`;
      if (!assignLookup.has(k)) assignLookup.set(k, []);
      assignLookup.get(k).push(a);
    }

    const ws = lichGocWb.getWorksheet("lịch gốc") || lichGocWb.worksheets[0];
    const maxR = Math.min(ws.rowCount, MAX_WORKSHEET_ROWS);
    const maxC = Math.min(ws.columnCount, MAX_WORKSHEET_COLS);

    const grid = Array.from({ length: maxR }, () => new Array(maxC).fill(""));
    for (let r = 1; r <= maxR; r++) {
      const row = ws.getRow(r);
      for (let c = 1; c <= maxC; c++) {
        grid[r - 1][c - 1] = normWs(row.getCell(c).value);
      }
    }

    const cellToMerge = new Map();
    const merges = (ws.model && ws.model.merges) || [];
    for (const ref of merges) {
      const [minR, minC, bMaxR, bMaxC] = decodeA1Range(ref);
      const val = grid[minR - 1] ? grid[minR - 1][minC - 1] : "";
      for (let r = minR; r <= bMaxR && r <= maxR; r++) {
        for (let c = minC; c <= bMaxC && c <= maxC; c++) {
          if (grid[r - 1]) grid[r - 1][c - 1] = val;
          cellToMerge.set(`${r},${c}`, [minR, minC, bMaxR, bMaxC]);
        }
      }
    }

    const rowMeta = new Map();
    const buoiCounter = new Map();
    for (let r = 7; r <= maxR; r++) {
      const thu = grid[r - 1][0];
      const buoi = grid[r - 1][1].toUpperCase();
      if (!thu || !buoi) continue;
      const ck = `${thu}|${buoi}`;
      const slot = (buoiCounter.get(ck) || 0) + 1;
      buoiCounter.set(ck, slot);
      rowMeta.set(r, { thu, buoi, slot });
    }

    const colMeta = new Map();
    const groupTracker = new Map();
    for (let c = 3; c <= maxC; c++) {
      const r3 = grid[2] ? grid[2][c - 1] : "";
      const r4 = grid[3] ? grid[3][c - 1] : "";
      const r5 = grid[4] ? grid[4][c - 1] : "";
      const r6 = grid[5] ? grid[5][c - 1] : "";
      const classNorm = buildColumnClassName(r3, r5, rules);
      const weekSrc = /(?:tuần|\bw\b|\d{1,2}\s*[-–]\s*\d{1,2})/i.test(r4) ? r4 : r5;
      const weeksCol = parseWeekRange(weekSrc, rules.weekFixes, warnings, c, classNorm || r3);
      const weekKey = weeksCol.length ? `${weeksCol[0]}-${weeksCol[weeksCol.length - 1]}` : "";

      const mGrp = /^N\s*(\d+)$/i.exec(r6);
      const rawGrpNum = mGrp ? parseInt(mGrp[1], 10) : null;
      if (rawGrpNum !== null && classNorm && weekKey) {
        const gk = `${classNorm}|${weekKey}`;
        if (!groupTracker.has(gk)) groupTracker.set(gk, new Set());
        groupTracker.get(gk).add(rawGrpNum);
      }

      colMeta.set(c, {
        col: c,
        classNorm,
        r3,
        r4,
        r5,
        r6,
        weeks: weeksCol,
        weekKey,
        rawGrpNum,
        localGroup: null,
      });
    }

    for (const meta of colMeta.values()) {
      if (meta.rawGrpNum !== null && meta.classNorm && meta.weekKey) {
        const sorted = Array.from(groupTracker.get(`${meta.classNorm}|${meta.weekKey}`)).sort(
          (a, b) => a - b
        );
        meta.localGroup = `N${sorted.indexOf(meta.rawGrpNum) + 1}`;
      }
    }

    const classBusySet = new Set();
    const seenBlocks = new Set();
    const matchedBlocks = [];

    for (let r = 7; r <= maxR; r++) {
      if (!rowMeta.has(r)) continue;
      for (let c = 3; c <= maxC; c++) {
        const blk = cellToMerge.get(`${r},${c}`) || [r, c, r, c];
        const bKey = blk.join(",");
        if (seenBlocks.has(bKey)) continue;
        seenBlocks.add(bKey);

        const [minR, minC, bMaxR, bMaxC] = blk;
        const rawText = grid[minR - 1] ? grid[minR - 1][minC - 1] : "";
        if (!rawText) continue;

        const blockCols = [];
        for (let cc = minC; cc <= bMaxC; cc++) {
          if (colMeta.has(cc)) blockCols.push(colMeta.get(cc));
        }
        if (!blockCols.length) continue;
        const weekSet = new Set();
        for (const cm of blockCols) cm.weeks.forEach((w) => weekSet.add(w));
        const blockWeeksBase = Array.from(weekSet).sort((a, b) => a - b);

        const primaryCol = blockCols[0];
        const classNorm = primaryCol.classNorm;
        const localGroup = primaryCol.localGroup;
        const thu = rowMeta.get(minR).thu;
        const buoi = rowMeta.get(minR).buoi;

        const blockClasses = new Set(blockCols.map((cm) => cm.classNorm).filter(Boolean));
        for (const cn of blockClasses) {
          for (const w of blockWeeksBase) {
            classBusySet.add(`${cn}|${w}|${thu}|${buoi}`);
          }
        }

        const canonicalSub = matchSubjectRule(rawText, localGroup, rules);
        if (!canonicalSub) continue;

        const matchedAssigns = assignLookup.get(`${canonicalSub}|${classNorm}`) || [];
        if (!matchedAssigns.length) continue;

        const { weeks: effWeeks, note: weekNote } = filterBlockWeeks(
          rawText,
          blockWeeksBase,
          canonicalSub
        );
        if (!effWeeks.length) continue;

        const slots = [];
        for (let rr = minR; rr <= bMaxR; rr++) {
          if (rowMeta.has(rr)) slots.push(rowMeta.get(rr).slot);
        }
        const periodsPerWeek = slots.length || bMaxR - minR + 1;
        const teacher = matchedAssigns[0].teacher;

        matchedBlocks.push({
          id: `B_${minR}_${minC}`,
          bounds: [minR, minC, bMaxR, bMaxC],
          teacher,
          subject: canonicalSub,
          rawText,
          classNorm,
          localGroup: localGroup || "",
          rawGroup: primaryCol.r6,
          thu,
          buoi,
          slots,
          periodsPerWeek,
          weeks: effWeeks,
          totalPeriods: effWeeks.length * periodsPerWeek,
          weekNote,
          isConflict: false,
          conflictDetails: [],
        });
      }
    }

    const baseData = {
      generatedAt: new Date().toLocaleString("vi-VN"),
      timestampTag: eng.formatTimestamp(new Date()),
      sourceFiles: fileNames,
      warnings: Array.from(new Set(warnings)).sort(),
      rawBlocks: matchedBlocks,
      allAssignments: mergedAssigns,
      allNonScheduleItems: nonScheduleItems,
      khdtTtcd: options.khdtTtcd || null,
      khdtCalendar: options.khdtCalendar || root.HK2_KHDT || null,
      ttcdAssignments: options.ttcdAssignments || [],
      classBusy: Array.from(classBusySet).sort(),
    };

    return eng.recomputePayload(baseData, rules, options);
  }

  async function exportColoredExcelBuffer(ExcelJS, lichGocBuffer, payload, rules, options = {}) {
    const eng = getEngine();
    const exportMode = options.exportMode === "original" ? "original" : "applied";
    const sheetTeachers = Array.isArray(options.sheetTeachers)
      ? options.sheetTeachers
      : options.includeTeacherSheets === false
      ? []
      : payload.activeTeachers || rules.teachers;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(lichGocBuffer);
    assertSafeWorkbookDimensions(wb);
    const ws = wb.getWorksheet("lịch gốc") || wb.worksheets[0];

    const noFill = { type: "pattern", pattern: "none" };
    for (let r = 1; r <= Math.min(ws.rowCount, MAX_TEACHER_CLONE_ROWS); r++) {
      const row = ws.getRow(r);
      for (let c = 1; c <= ws.columnCount; c++) {
        const cell = row.getCell(c);
        cell.style = { ...cell.style, fill: noFill };
      }
    }

    const makeFill = (argb) => ({
      type: "pattern",
      pattern: "solid",
      fgColor: { argb },
      bgColor: { argb },
    });

    const neutralColor = { argb: "FFE2E8F0", fontArgb: "FF0F172A" };
    const paintBlocks = (targetWs, blocks, addConflictNote) => {
      for (const blk of blocks || []) {
        if (!Array.isArray(blk.bounds) || blk.bounds.length !== 4) continue;
        const [minR, minC, bMaxR, bMaxC] = blk.bounds;
        const isAh =
          !blk.isConflict &&
          eng.isAfterHoursClass(blk.classNorm, rules) &&
          rules.colors &&
          rules.colors.AFTER_HOURS;
        const colorSpec = blk.isConflict
          ? rules.colors.CONFLICT
          : isAh
          ? rules.colors.AFTER_HOURS
          : (rules.colors && rules.colors[blk.teacher]) || neutralColor;
        const fill = makeFill(colorSpec.argb);
        for (let rr = minR; rr <= bMaxR; rr++) {
          const row = targetWs.getRow(rr);
          for (let cc = minC; cc <= bMaxC; cc++) {
            const cell = row.getCell(cc);
            const nextStyle = { ...cell.style, fill };
            if (blk.isConflict) {
              nextStyle.font = {
                ...(cell.font || {}),
                bold: true,
                color: { argb: colorSpec.fontArgb },
              };
            }
            cell.style = nextStyle;
          }
        }
        const notes = [];
        if (addConflictNote && blk.isConflict) {
          notes.push(`GV: ${blk.teacher} (TRÙNG LỊCH)`);
        }
        if (isAh) {
          notes.push("Lớp ngoài giờ (Tối T2-T6 / cả ngày T7, CN)");
        }
        if (exportMode === "applied" && blk.swappedFrom) {
          notes.push(`Đổi lớp GV: ${blk.swappedFrom} ⟶ ${blk.teacher}`);
        }
        if (exportMode === "applied" && blk.splitNote) {
          notes.push(`Áp dụng: ${eng.formatWeeksCompactList(blk.weeks)} (${blk.splitNote})`);
        }
        if (notes.length) {
          targetWs.getCell(minR, minC).note = safeSheetText(notes.join("\n"));
        }
      }
    };

    if (sheetTeachers.length) {
      const cleanModel = cloneModelFast(ws.model);
      for (const t of sheetTeachers) {
        if (!rules.colors || !rules.colors[t]) continue;
        const sname = `Lich_${t}`;
        const existing = wb.getWorksheet(sname);
        if (existing) wb.removeWorksheet(existing.id);
        const wsT = wb.addWorksheet(sname);
        const cloned = cloneModelFast(cleanModel);
        cloned.id = wsT.id;
        cloned.name = sname;
        cloned.properties = {
          ...(cloned.properties || {}),
          tabColor: { argb: rules.colors[t].argb },
        };
        wsT.model = cloned;
        for (const ref of cleanModel.merges || []) {
          wsT.mergeCells(ref);
        }
        paintBlocks(
          wsT,
          (payload.blocks || []).filter((b) => b.teacher === t),
          false
        );
      }
    }

    paintBlocks(ws, payload.blocks || [], true);

    ["ThongKe_4GV", "XungDot_4GV", "GoiY_SetLich", "DoiLop_GV"].forEach((name) => {
      const existing = wb.getWorksheet(name);
      if (existing) wb.removeWorksheet(existing.id);
    });

    const thinBorder = {
      top: { style: "thin", color: { argb: "FFCBD5E1" } },
      left: { style: "thin", color: { argb: "FFCBD5E1" } },
      bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
      right: { style: "thin", color: { argb: "FFCBD5E1" } },
    };
    const headerFill = makeFill("FF1E293B");
    const headerFont = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    const safeCell = (val) => (typeof val === "number" ? val : safeSheetText(val));

    const modeTag =
      exportMode === "original"
        ? "CHẾ ĐỘ: THEO LỊCH GỐC INPUT (CHƯA ÁP DỤNG CHIA BUỔI)"
        : payload.useAutoSuggest
        ? "CHẾ ĐỘ: ĐÃ ÁP DỤNG GỢI Ý TỰ ĐỘNG CỦA APP"
        : "CHẾ ĐỘ: ĐÃ ÁP DỤNG TÙY CHỌN CÀI ĐẶT TRÊN APP";

    const wsTk = wb.addWorksheet("ThongKe_4GV");
    wsTk.addRow([safeCell(`TỔNG HỢP LỊCH GIẢNG HK2 2026-2027 (${modeTag})`)]);
    wsTk.getCell(1, 1).font = { name: "Calibri", size: 13, bold: true };
    const rHdr = wsTk.addRow([
      "GV",
      "Định mức trên lịch",
      "Đã xếp trên lịch",
      "Chênh lệch",
      "TTCĐ & Công tác khác",
      "Số ca trùng",
      "Môn chưa thấy trên Lịch gốc",
    ]);
    rHdr.eachCell((cell) => {
      cell.fill = headerFill;
      cell.font = headerFont;
      cell.border = thinBorder;
    });

    for (const tt of payload.teacherTotals || []) {
      const row = wsTk.addRow([
        safeCell(tt.teacher),
        tt.quotaScheduled,
        tt.actualScheduled,
        tt.actualScheduled - tt.quotaScheduled,
        tt.nonScheduledHours,
        tt.conflictCount,
        tt.unscheduledCount,
      ]);
      row.eachCell((cell, idx) => {
        cell.border = thinBorder;
        if (idx === 1 && rules.colors && rules.colors[tt.teacher]) {
          cell.fill = makeFill(rules.colors[tt.teacher].argb);
          cell.font = { name: "Calibri", size: 11, bold: true };
        }
      });
    }

    wsTk.addRow([]);
    const rTitle2 = wsTk.addRow(["CHI TIẾT PHÂN CÔNG HK2 (4 GV)"]);
    rTitle2.getCell(1).font = { name: "Calibri", size: 12, bold: true };
    const rHdr2 = wsTk.addRow([
      "GV",
      "Môn",
      "Lớp",
      "Định mức LT",
      "Định mức TH",
      "Định mức Cộng",
      "Đã xếp",
      "Chênh lệch",
      "Trạng thái",
      "Ghi chú",
    ]);
    rHdr2.eachCell((cell) => {
      cell.fill = headerFill;
      cell.font = headerFont;
      cell.border = thinBorder;
    });

    for (const a of payload.assignments || []) {
      const row = wsTk.addRow([
        safeCell(a.teacher),
        safeCell(a.subject),
        safeCell(a.classNorm || a.classRaw),
        a.lt,
        a.th,
        a.total,
        a.actualPeriods,
        a.diff,
        safeCell(a.status),
        safeCell(a.note || ""),
      ]);
      for (let c = 1; c <= 10; c++) {
        const cell = row.getCell(c);
        cell.border = thinBorder;
        if (c === 1 && rules.colors && rules.colors[a.teacher]) {
          cell.fill = makeFill(rules.colors[a.teacher].argb);
          cell.font = { name: "Calibri", size: 11, bold: true };
        }
      }
    }

    const ttcdRows = (payload.ttcdSummary && payload.ttcdSummary.byTeacher) || [];
    if (ttcdRows.some((tInfo) => (tInfo.byWeek || []).length > 0)) {
      wsTk.addRow([]);
      const srcKhdt = (payload.ttcdSummary && payload.ttcdSummary.sourceFile) || "03-KHDT";
      const shKhdt = (payload.ttcdSummary && payload.ttcdSummary.sheetName) || "26-27";
      const rTtcdTitle = wsTk.addRow([
        safeCell(`THAM KHẢO LỊCH TTCĐ (${srcKhdt}, SHEET ${shKhdt} - KHÔNG TÍNH VÀO XUNG ĐỘT)`),
      ]);
      rTtcdTitle.getCell(1).font = { name: "Calibri", size: 12, bold: true };
      const rTtcdHdr = wsTk.addRow([
        "GV",
        "Tuần TTCĐ",
        "Thời gian",
        "Lớp / Nhóm",
        "Cơ sở thực tập",
        "Buổi trùng T2-T6 (S/C)",
        "Các buổi T2-T6 trùng lịch giảng (tham khảo)",
      ]);
      rTtcdHdr.eachCell((cell) => {
        cell.fill = headerFill;
        cell.font = headerFont;
        cell.border = thinBorder;
      });
      for (const tInfo of ttcdRows) {
        for (const wr of tInfo.byWeek || []) {
          const row = wsTk.addRow([
            safeCell(tInfo.teacher),
            safeCell(`Tuần ${wr.week}`),
            safeCell(wr.dateRange || ""),
            safeCell((wr.classes || []).join(", ")),
            safeCell((wr.sites || []).join(", ")),
            wr.overlapWeekdaySessions,
            safeCell(
              wr.overlapSlotLabels && wr.overlapSlotLabels.length
                ? wr.overlapSlotLabels.join(", ")
                : "Không trùng buổi T2-T6"
            ),
          ]);
          for (let c = 1; c <= 7; c++) {
            const cell = row.getCell(c);
            cell.border = thinBorder;
            if (c === 1 && rules.colors && rules.colors[tInfo.teacher]) {
              cell.fill = makeFill(rules.colors[tInfo.teacher].argb);
              cell.font = { name: "Calibri", size: 11, bold: true };
            }
          }
        }
      }
    }

    for (let c = 1; c <= 10; c++) {
      wsTk.getColumn(c).width = c === 2 ? 30 : 18;
    }

    const wsXd = wb.addWorksheet("XungDot_4GV");
    const rXdHdr = wsXd.addRow([
      "GV",
      "Tuần",
      "Thứ",
      "Buổi",
      "Tiết",
      "Các lớp / môn trùng",
      "Gợi ý slot trống an toàn",
      "Đề xuất",
    ]);
    rXdHdr.eachCell((cell) => {
      cell.fill = headerFill;
      cell.font = headerFont;
      cell.border = thinBorder;
    });
    const infeasibleFill = makeFill("FFFEF2F2");
    const infeasibleFont = { name: "Calibri", size: 11, bold: true, color: { argb: "FFDC2626" } };
    const resolvedFont = { name: "Calibri", size: 11, bold: true, color: { argb: "FF15803D" } };

    for (const cf of payload.conflicts || []) {
      const row = wsXd.addRow([
        safeCell(cf.teacher),
        cf.week,
        safeCell(eng.formatDayLabel(cf.thu)),
        safeCell(cf.buoi),
        safeCell(cf.slotsText || eng.formatSlotsCompact(cf.slots)),
        safeCell(cf.summary),
        safeCell(cf.suggestions.length ? cf.suggestions.join(" ; ") : "Không có slot trống chung"),
        safeCell(cf.proposalText || ""),
      ]);
      for (let c = 1; c <= 8; c++) {
        const cell = row.getCell(c);
        cell.border = thinBorder;
        if (c === 1 && rules.colors && rules.colors[cf.teacher]) {
          cell.fill = makeFill(rules.colors[cf.teacher].argb);
          cell.font = { name: "Calibri", size: 11, bold: true };
        } else if (c === 8) {
          if (cf.proposalStatus === "infeasible") {
            cell.fill = infeasibleFill;
            cell.font = infeasibleFont;
          } else if (cf.proposalStatus === "resolved") {
            cell.font = resolvedFont;
          }
        }
      }
    }
    [10, 8, 10, 10, 10, 44, 48, 52].forEach((w, idx) => {
      wsXd.getColumn(idx + 1).width = w;
    });

    if (
      exportMode === "applied" &&
      payload.autoPlan &&
      Array.isArray(payload.autoPlan.byTeacher) &&
      payload.autoPlan.byTeacher.some((ti) => ti.items && ti.items.length)
    ) {
      const wsGy = wb.addWorksheet("GoiY_SetLich");
      const rGyHdr = wsGy.addRow([
        "GV",
        "Ưu tiên",
        "Mức độ",
        "Lớp",
        "Môn học",
        "Định mức",
        "Khung gốc",
        "Set tiết (Chênh)",
        "Số buổi cần / Tổng",
        "Phương án gợi ý",
        "Tuần chọn",
        "Lý do ưu tiên",
      ]);
      rGyHdr.eachCell((cell) => {
        cell.fill = headerFill;
        cell.font = headerFont;
        cell.border = thinBorder;
      });
      for (const ti of payload.autoPlan.byTeacher) {
        for (const it of ti.items || []) {
          const row = wsGy.addRow([
            safeCell(it.teacher),
            safeCell(`#${it.rank}`),
            safeCell(it.priorityLabel),
            safeCell(it.classNorm),
            safeCell(it.subject),
            it.quota,
            it.rawPeriods,
            safeCell(`${it.setPeriods} (+${it.surplus})`),
            safeCell(`${it.needSessions}/${it.totalSessions}`),
            safeCell(it.ruleText),
            safeCell(it.weeksLabel),
            safeCell(it.reason),
          ]);
          for (let c = 1; c <= 12; c++) {
            const cell = row.getCell(c);
            cell.border = thinBorder;
            if (c === 1 && rules.colors && rules.colors[it.teacher]) {
              cell.fill = makeFill(rules.colors[it.teacher].argb);
              cell.font = { name: "Calibri", size: 11, bold: true };
            }
          }
        }
      }
      [10, 10, 14, 12, 28, 12, 12, 16, 18, 18, 14, 34].forEach((w, idx) => {
        wsGy.getColumn(idx + 1).width = w;
      });
    }

    if (
      exportMode === "applied" &&
      payload.useTeacherSwap &&
      payload.teacherSwapPlan &&
      payload.teacherSwapPlan.swaps &&
      payload.teacherSwapPlan.swaps.length
    ) {
      const wsDl = wb.addWorksheet("DoiLop_GV");
      const rDlHdr = wsDl.addRow([
        "Môn học",
        "Lớp học phần",
        "Định mức",
        "GV gốc",
        "GV sau đổi",
        "Khung lịch gốc",
        "Chế độ ưu tiên",
      ]);
      rDlHdr.eachCell((cell) => {
        cell.fill = headerFill;
        cell.font = headerFont;
        cell.border = thinBorder;
      });
      const modeLabel = payload.preferOriginalFirst
        ? "Ưu tiên bám sát Lịch gốc input"
        : "Tối ưu kết hợp sau cắt buổi";
      for (const sw of payload.teacherSwapPlan.swaps) {
        const row = wsDl.addRow([
          safeCell(sw.subject),
          safeCell(sw.classNorm),
          sw.quota,
          safeCell(sw.fromTeacher),
          safeCell(sw.toTeacher),
          safeCell(sw.scheduleSummary || ""),
          safeCell(modeLabel),
        ]);
        for (let c = 1; c <= 7; c++) {
          const cell = row.getCell(c);
          cell.border = thinBorder;
          if (c === 4 && rules.colors && rules.colors[sw.fromTeacher]) {
            cell.fill = makeFill(rules.colors[sw.fromTeacher].argb);
            cell.font = { name: "Calibri", size: 11, bold: true };
          } else if (c === 5 && rules.colors && rules.colors[sw.toTeacher]) {
            cell.fill = makeFill(rules.colors[sw.toTeacher].argb);
            cell.font = { name: "Calibri", size: 11, bold: true };
          }
        }
      }
      [28, 14, 12, 12, 12, 34, 30].forEach((w, idx) => {
        wsDl.getColumn(idx + 1).width = w;
      });
    }

    return wb.xlsx.writeBuffer();
  }

  const exported = {
    classifyWorkbookBuffer,
    parseKhdtFromWorkbook,
    parseAssignmentsFromWorkbook,
    analyzeWorkbooks,
    analyzeLichGocWithAssignments,
    exportColoredExcelBuffer,
  };
  root.HK2ExcelIO = exported;
  if (root.HK2Engine) {
    Object.assign(root.HK2Engine, exported);
  }
})(typeof window !== "undefined" ? window : globalThis);
