/* 云栖中学 · 高二 12 月联考：纯函数口径引擎（无 DOM、无存储、无网络）。
 * 所有数字都从 input/exam.json（即 reference/data.js）按 input/README.md 的规则算出；
 * 整数十分位运算 + half-up，避免浮点误差。测试可用 window.ExamEngine 单独核对。
 */
(function () {
  'use strict';

  const DIRS = ['物理类', '历史类'];
  const CORE = ['语文', '数学', '英语'];
  const GRADE_ORDER = ['A', 'B', 'C', 'D', 'E'];

  function halfUp(num, den) {
    // 非负/负整数均按“四舍五入（half up，向 +∞ 取半）”统一实现；den > 0。
    return Math.floor((2 * num + den) / (2 * den));
  }

  function fmt1(tenths) {
    const sign = tenths < 0 ? '-' : '';
    const a = Math.abs(tenths);
    return sign + Math.floor(a / 10) + '.' + (a % 10);
  }

  function fmtSigned(tenths) {
    return tenths > 0 ? '+' + fmt1(tenths) : fmt1(tenths);
  }

  function pctText(count, total) {
    if (!total) return '—';
    return fmt1(halfUp(count * 1000, total)) + '%';
  }

  function sum(arr, fn) {
    let s = 0;
    for (const x of arr) s += fn ? fn(x) : x;
    return s;
  }

  function cmpId(a, b) {
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  }

  function competitionRanks(items, keyFn) {
    const sorted = items.slice().sort((a, b) => keyFn(b) - keyFn(a) || cmpId(a, b));
    const ranks = {};
    let prev = null;
    let prevRank = 0;
    sorted.forEach((it, idx) => {
      const v = keyFn(it);
      const rank = prev !== null && v === prev ? prevRank : idx + 1;
      ranks[it.id] = rank;
      prev = v;
      prevRank = rank;
    });
    return ranks;
  }

  function pctTenths(rank, n) {
    if (n <= 1) return 1000;
    return halfUp((n - rank) * 1000, n - 1);
  }

  function computeScoring(data) {
    const meta = data.meta;
    const students = data.students;
    const bounds = meta.scoring.grade_bounds;
    const cum = meta.scoring.cumulative_pct;
    const result = { scaled: {}, grade: {}, rank: {}, subjects: {} };
    for (const subj of meta.elective_subjects) {
      const takers = students
        .filter((s) => s.electives.indexOf(subj) >= 0)
        .map((s) => ({ id: s.id, raw: s.scores[subj] }))
        .sort((a, b) => b.raw - a.raw || (a.id < b.id ? -1 : 1));
      const n = takers.length;
      const ranks = {};
      let prev = null;
      let prevRank = 0;
      takers.forEach((t, idx) => {
        const r = prev !== null && t.raw === prev ? prevRank : idx + 1;
        ranks[t.id] = r;
        prev = t.raw;
        prevRank = r;
      });
      const cut = {
        A: Math.floor((n * cum.A + 99) / 100),
        B: Math.floor((n * cum.B + 99) / 100),
        C: Math.floor((n * cum.C + 99) / 100),
        D: Math.floor((n * cum.D + 99) / 100),
      };
      const gradeOf = (r) => {
        if (r <= cut.A) return 'A';
        if (r <= cut.B) return 'B';
        if (r <= cut.C) return 'C';
        if (r <= cut.D) return 'D';
        return 'E';
      };
      const groups = { A: [], B: [], C: [], D: [], E: [] };
      for (const t of takers) {
        const g = gradeOf(ranks[t.id]);
        groups[g].push({ rank: ranks[t.id], id: t.id });
        result.grade[t.id + '|' + subj] = g;
        result.rank[t.id + '|' + subj] = ranks[t.id];
      }
      const counts = {};
      for (const g of GRADE_ORDER) {
        counts[g] = groups[g].length;
        if (!groups[g].length) continue;
        const group = groups[g].slice().sort((a, b) => a.rank - b.rank || (a.id < b.id ? -1 : 1));
        const m = group.length;
        const s0 = group[0].rank;
        const upper = bounds[g][0];
        const lower = bounds[g][1];
        for (const item of group) {
          const scaled = m === 1 ? upper : halfUp(upper * (m - 1) - (item.rank - s0) * (upper - lower), m - 1);
          result.scaled[item.id + '|' + subj] = scaled;
        }
      }
      result.subjects[subj] = { n, cut, counts, bounds, ranks };
    }
    return result;
  }

  function computeExam(data) {
    const meta = data.meta;
    const scoring = computeScoring(data);
    const students = data.students.map((raw) => {
      const s = {
        id: raw.id,
        name: raw.name,
        classId: raw.class_id,
        className: raw.class_name,
        direction: raw.direction,
        first: raw.first,
        electives: raw.electives.slice(),
        combo: raw.combo,
        scores: Object.assign({}, raw.scores),
        priorTotal: raw.prior_total,
        scaled: {},
        grade: {},
        electiveRank: {},
      };
      for (const e of s.electives) {
        s.scaled[e] = scoring.scaled[s.id + '|' + e];
        s.grade[e] = scoring.grade[s.id + '|' + e];
        s.electiveRank[e] = scoring.rank[s.id + '|' + e];
      }
      s.total = sum(CORE, (k) => s.scores[k]) + s.scores[s.first] + sum(s.electives, (e) => s.scaled[e]);
      return s;
    });
    const byId = {};
    const byClass = {};
    const byDirection = {};
    for (const s of students) {
      byId[s.id] = s;
      (byClass[s.classId] = byClass[s.classId] || []).push(s);
      (byDirection[s.direction] = byDirection[s.direction] || []).push(s);
    }
    const dirN = {};
    const dirRanks = {};
    const entryRanks = {};
    for (const d of meta.directions) {
      dirN[d] = (byDirection[d] || []).length;
      Object.assign(dirRanks, competitionRanks(byDirection[d] || [], (x) => x.total));
      Object.assign(entryRanks, competitionRanks(byDirection[d] || [], (x) => x.priorTotal));
    }
    const classRanks = {};
    for (const c of meta.classes) {
      Object.assign(classRanks, competitionRanks(byClass[c.id] || [], (x) => x.total));
    }
    for (const s of students) {
      s.dirN = dirN[s.direction];
      s.dirRank = dirRanks[s.id];
      s.classRank = classRanks[s.id];
      s.entryRank = entryRanks[s.id];
      s.exitPct = pctTenths(s.dirRank, s.dirN);
      s.entryPct = pctTenths(s.entryRank, s.dirN);
      s.va = s.exitPct - s.entryPct;
      const line = meta.lines[s.direction];
      s.benke = s.total >= line.benke;
      s.teckong = s.total >= line.teckong;
      s.benkeCrit = s.total >= line.benke - meta.critical_band && s.total < line.benke;
      s.teckongCrit = s.total >= line.teckong - meta.critical_band && s.total < line.teckong;
    }
    return { meta, students, byId, byClass, byDirection, dirN, scoring };
  }

  function emptyFilters() {
    return { direction: '', classId: '', focus: '', q: '' };
  }

  function focusMatch(s, focus) {
    if (focus === 'benke_crit') return s.benkeCrit;
    if (focus === 'teckong_crit') return s.teckongCrit;
    if (focus === 'benke_fail') return !s.benke;
    return true;
  }

  function filterStudents(exam, filters) {
    const f = filters || emptyFilters();
    const q = String(f.q || '').trim().toLowerCase();
    const rows = exam.students.filter((s) => {
      if (f.direction && s.direction !== f.direction) return false;
      if (f.classId && s.classId !== f.classId) return false;
      if (!focusMatch(s, f.focus)) return false;
      if (q && s.id.toLowerCase().indexOf(q) < 0 && s.name.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    const order = exam.meta.direction_order || { 物理类: 0, 历史类: 1 };
    return rows.sort((a, b) => {
      const da = order[a.direction] - order[b.direction];
      if (da) return da;
      if (a.dirRank !== b.dirRank) return a.dirRank - b.dirRank;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    });
  }

  function kpi(rows) {
    const n = rows.length;
    const benke = rows.filter((s) => s.benke).length;
    const teckong = rows.filter((s) => s.teckong).length;
    const benkeCrit = rows.filter((s) => s.benkeCrit).length;
    const teckongCrit = rows.filter((s) => s.teckongCrit).length;
    return {
      n,
      countPhy: rows.filter((s) => s.direction === '物理类').length,
      countHis: rows.filter((s) => s.direction === '历史类').length,
      mean: n ? halfUp(sum(rows, (s) => s.total) * 10, n) : null,
      max: n ? Math.max.apply(null, rows.map((s) => s.total)) : null,
      min: n ? Math.min.apply(null, rows.map((s) => s.total)) : null,
      benke,
      teckong,
      benkeRate: pctText(benke, n),
      teckongRate: pctText(teckong, n),
      benkeCrit,
      teckongCrit,
      crit: benkeCrit + teckongCrit,
      va: n ? halfUp(sum(rows, (s) => s.va), n) : null,
    };
  }

  function scoreBins(exam, rows) {
    return exam.meta.score_bins.map((b) => {
      const phy = rows.filter((s) => s.direction === '物理类' && s.total >= b.min && s.total <= b.max).length;
      const his = rows.filter((s) => s.direction === '历史类' && s.total >= b.min && s.total <= b.max).length;
      return { key: b.key, phy, his, total: phy + his };
    });
  }

  function classStats(exam, direction) {
    return exam.meta.classes
      .filter((c) => !direction || c.direction === direction)
      .map((c) => {
        const rows = exam.byClass[c.id] || [];
        const n = rows.length;
        const benke = rows.filter((s) => s.benke).length;
        const teckong = rows.filter((s) => s.teckong).length;
        const va = n ? halfUp(sum(rows, (s) => s.va), n) : null;
        return {
          id: c.id,
          name: c.name,
          direction: c.direction,
          n,
          mean: n ? halfUp(sum(rows, (s) => s.total) * 10, n) : null,
          benke,
          benkeRate: pctText(benke, n),
          teckong,
          teckongRate: pctText(teckong, n),
          targetBenke: c.target_benke,
          benkeAch: pctText(benke, c.target_benke),
          benkeOk: benke >= c.target_benke,
          targetTeckong: c.target_teckong,
          teckongAch: pctText(teckong, c.target_teckong),
          teckongOk: teckong >= c.target_teckong,
          va,
        };
      });
  }

  function subjectType(subj, meta) {
    if (meta.core_subjects.indexOf(subj) >= 0) return '核心';
    if (meta.first_subjects.indexOf(subj) >= 0) return '首选';
    return '再选（赋分）';
  }

  function subjectStats(exam, direction) {
    const meta = exam.meta;
    const pool = exam.students.filter((s) => !direction || s.direction === direction);
    return meta.subject_order.map((subj) => {
      const full = meta.subjects[subj].full;
      const rows = pool.filter((s) => Object.prototype.hasOwnProperty.call(s.scores, subj));
      const n = rows.length;
      const elective = meta.elective_subjects.indexOf(subj) >= 0;
      const item = { subj, type: subjectType(subj, meta), full, n, elective };
      if (!n) return item;
      const rawSum = sum(rows, (s) => s.scores[subj]);
      item.meanRaw = halfUp(rawSum * 10, n);
      item.rate = pctText(rawSum, n * full);
      const exTh = Math.floor((full * 8) / 10);
      const passTh = Math.floor((full * 6) / 10);
      item.excellent = pctText(rows.filter((s) => s.scores[subj] >= exTh).length, n);
      item.pass = pctText(rows.filter((s) => s.scores[subj] >= passTh).length, n);
      item.max = Math.max.apply(null, rows.map((s) => s.scores[subj]));
      item.min = Math.min.apply(null, rows.map((s) => s.scores[subj]));
      if (elective) {
        const scaled = rows.map((s) => s.scaled[subj]);
        item.meanScaled = halfUp(sum(scaled) * 10, n);
        item.maxScaled = Math.max.apply(null, scaled);
        item.minScaled = Math.min.apply(null, scaled);
        item.grades = {};
        for (const g of GRADE_ORDER) {
          item.grades[g] = rows.filter((s) => s.grade[subj] === g).length;
        }
      }
      return item;
    });
  }

  function detail(exam, id) {
    const s = exam.byId[id];
    if (!s) return null;
    const meta = exam.meta;
    const subjects = [];
    const order = ['语文', '数学', '英语', s.first].concat(s.electives);
    for (const subj of order) {
      const full = meta.subjects[subj].full;
      const classRows = exam.students.filter((x) => x.classId === s.classId && Object.prototype.hasOwnProperty.call(x.scores, subj));
      const dirRows = exam.students.filter((x) => x.direction === s.direction && Object.prototype.hasOwnProperty.call(x.scores, subj));
      const classSum = sum(classRows, (x) => x.scores[subj]);
      const dirSum = sum(dirRows, (x) => x.scores[subj]);
      const elective = s.electives.indexOf(subj) >= 0;
      subjects.push({
        subj,
        raw: s.scores[subj],
        full,
        elective,
        grade: elective ? s.grade[subj] : null,
        scaled: elective ? s.scaled[subj] : null,
        rank: elective ? s.electiveRank[subj] : null,
        cohortN: elective ? exam.scoring.subjects[subj].n : null,
        classMean: halfUp(classSum * 10, classRows.length),
        dirMean: halfUp(dirSum * 10, dirRows.length),
        selfRate: halfUp(s.scores[subj] * 1000, full),
        classRate: halfUp(classSum * 1000, classRows.length * full),
        dirRate: halfUp(dirSum * 1000, dirRows.length * full),
      });
    }
    return { student: s, subjects };
  }

  function vaSummary(exam, direction) {
    const rows = exam.students.filter((s) => !direction || s.direction === direction);
    if (!rows.length) return { n: 0, mean: null, max: null, min: null };
    return {
      n: rows.length,
      mean: halfUp(sum(rows, (s) => s.va), rows.length),
      max: Math.max.apply(null, rows.map((s) => s.va)),
      min: Math.min.apply(null, rows.map((s) => s.va)),
    };
  }

  // ---------------- CSV ----------------
  const CSV_HEADER = [
    '学号', '姓名', '班级', '方向', '选科组合',
    '语文', '数学', '英语', '首选科目', '首选分',
    '再选1科目', '再选1原始分', '再选1赋分',
    '再选2科目', '再选2原始分', '再选2赋分',
    '赋分总分', '方向名次', '班级名次',
    '本科上线', '特控上线', '本科临界', '特控临界',
    '入口百分位', '出口百分位', '位次增值', '班主任备注',
  ];
  const CSV_TEXT_COLS = [0, 1, 2, 3, 4, 8, 10, 13, 19, 20, 21, 22, 26];

  function guardText(value) {
    // 文本列防公式注入：去掉前导空白后以 = + - @ 开头（或以制表/回车打头）时前置单引号。
    const s = String(value == null ? '' : value);
    const trimmed = s.replace(/^[\s\u3000]+/, '');
    if (/^[=+\-@]/.test(trimmed) || /^[\t\r]/.test(s)) return "'" + s;
    return s;
  }

  function yesNo(v) {
    return v ? '是' : '否';
  }

  function csvRows(exam, rows, notes) {
    const noteMap = notes || {};
    return rows.map((s) => {
      const note = String(noteMap[s.id] || '');
      const cells = [
        s.id, s.name, s.className, s.direction, s.combo,
        s.scores['语文'], s.scores['数学'], s.scores['英语'], s.first, s.scores[s.first],
        s.electives[0], s.scores[s.electives[0]], s.scaled[s.electives[0]],
        s.electives[1], s.scores[s.electives[1]], s.scaled[s.electives[1]],
        s.total, s.dirRank, s.classRank,
        yesNo(s.benke), yesNo(s.teckong), yesNo(s.benkeCrit), yesNo(s.teckongCrit),
        fmt1(s.entryPct), fmt1(s.exitPct), fmt1(s.va), note,
      ];
      CSV_TEXT_COLS.forEach((idx) => {
        cells[idx] = guardText(cells[idx]);
      });
      return cells.map((v) => String(v));
    });
  }

  function csvText(exam, rows, notes) {
    const all = [CSV_HEADER].concat(csvRows(exam, rows, notes));
    const body = all
      .map((cells) => cells.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(','))
      .join('\r\n');
    return '\uFEFF' + body + '\r\n';
  }

  const CSV_FILENAME = '云栖中学-高二12月联考-成绩明细.csv';

  window.ExamEngine = {
    DIRS,
    CSV_HEADER,
    CSV_FILENAME,
    CSV_TEXT_COLS,
    halfUp,
    fmt1,
    fmtSigned,
    pctText,
    competitionRanks,
    computeScoring,
    computeExam,
    emptyFilters,
    filterStudents,
    kpi,
    scoreBins,
    classStats,
    subjectStats,
    detail,
    vaSummary,
    guardText,
    csvRows,
    csvText,
  };
})();
