/* 云栖中学 · 高二 12 月联考：交互层（状态、DOM、本地备注、CSV 下载）。
 * 口径全部交给 engine.js；本文件不重算分数。
 */
(function () {
  'use strict';

  const Engine = window.ExamEngine;
  const DATA = window.EXAM_DATA;
  const STORE_KEY = 'clawhunt-10964-notes-v1';
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function svgEl(tag, attrs, text) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      for (const k of Object.keys(attrs)) node.setAttribute(k, attrs[k]);
    }
    if (text != null) node.textContent = text;
    return node;
  }

  const exam = Engine.computeExam(DATA);
  const META = exam.meta;

  const state = {
    filters: Engine.emptyFilters(),
    selectedId: null,
    rows: [],
    notes: {},
    noteDraft: null,
    storageOk: true,
  };

  // ---------------- 本地存储 ----------------
  function loadNotes() {
    let raw = null;
    try {
      raw = window.localStorage.getItem(STORE_KEY);
    } catch (err) {
      state.storageOk = false;
      return;
    }
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        for (const k of Object.keys(parsed)) {
          if (typeof parsed[k] === 'string' && parsed[k].trim()) state.notes[k] = parsed[k];
        }
      }
    } catch (err) {
      // 本机存了损坏的 JSON：忽略旧内容，页面按空备注继续，不影响可用性。
    }
  }

  function persistNotes() {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(state.notes));
      state.storageOk = true;
      return true;
    } catch (err) {
      state.storageOk = false;
      return false;
    }
  }

  function isMobile() {
    return window.matchMedia('(max-width: 880px)').matches;
  }

  function noteHintText() {
    return state.storageOk ? '本机保存 · 不改变成绩、名次、上线与赋分' : '存储受限 · 仅本页有效（刷新后不保留）';
  }

  // ---------------- 控件 ----------------
  const ui = {
    direction: $('#direction'),
    classSel: $('#classSel'),
    q: $('#q'),
    reset: $('#reset'),
    tally: $('#tally'),
    rows: $('#rows'),
    empty: $('#empty'),
    recover: $('#recover'),
    recover2: $('#recover2'),
    download: $('#download'),
    downloadList: $('#downloadList'),
    detail: $('#detail'),
    noDetail: $('#noDetail'),
    noteInput: $('#noteInput'),
    noteFeedback: $('#noteFeedback'),
    noteHint: $('#noteHint'),
    back: $('#back'),
    context: $('#context'),
  };

  function buildDirectionOptions() {
    ui.direction.innerHTML = '';
    ui.direction.appendChild(new Option('全部方向', ''));
    for (const d of META.directions) ui.direction.appendChild(new Option(d, d));
  }

  function buildClassOptions() {
    const current = state.filters.classId;
    const allowed = META.classes.filter((c) => !state.filters.direction || c.direction === state.filters.direction);
    ui.classSel.innerHTML = '';
    ui.classSel.appendChild(new Option('全部班级', ''));
    for (const c of allowed) ui.classSel.appendChild(new Option(c.name, c.id));
    if (current && allowed.some((c) => c.id === current)) {
      ui.classSel.value = current;
    } else {
      state.filters.classId = '';
      ui.classSel.value = '';
    }
  }

  function syncControls() {
    ui.direction.value = state.filters.direction;
    buildClassOptions();
    ui.classSel.value = state.filters.classId;
    ui.q.value = state.filters.q;
    $$('.pill[data-focus]').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.focus === state.filters.focus ? 'true' : 'false');
    });
  }

  // ---------------- KPI / 文案 ----------------
  function renderMeta(rows) {
    const k = Engine.kpi(rows);
    if (k.n === 0) {
      ui.context.textContent = '当前筛选没有学生；可清除筛选恢复全年级 ' + exam.students.length + ' 人。';
    } else {
      ui.context.textContent =
        '当前范围：' + k.n + ' 人 · 本科上线 ' + k.benke + '（' + k.benkeRate + '）· 特控上线 ' +
        k.teckong + '（' + k.teckongRate + '）· 临界生 ' + k.crit + ' 人';
    }
    const setKpi = (name, strong, small) => {
      const card = $('.kpi[data-kpi="' + name + '"]');
      $('strong', card).textContent = strong;
      $('small', card).textContent = small;
    };
    setKpi('count', String(k.n), '物理类 ' + k.countPhy + ' · 历史类 ' + k.countHis);
    setKpi('mean', k.mean == null ? '—' : Engine.fmt1(k.mean), '最高 ' + (k.max == null ? '—' : k.max) + ' · 最低 ' + (k.min == null ? '—' : k.min));
    setKpi('benke', k.benkeRate, '上线 ' + k.benke + ' / ' + k.n + ' 人');
    setKpi('teckong', k.teckongRate, '上线 ' + k.teckong + ' / ' + k.n + ' 人');
    setKpi('critical', k.crit + ' 人', '本科临界 ' + k.benkeCrit + ' · 特控临界 ' + k.teckongCrit);
    setKpi('va', k.va == null ? '—' : Engine.fmtSigned(k.va), '较入口百分位 · 单位：百分点');
  }

  // ---------------- 总分分布 ----------------
  function renderBins(rows) {
    const bins = Engine.scoreBins(exam, rows);
    const wrap = $('#bins');
    wrap.innerHTML = '';
    const empty = rows.length === 0;
    $('#binsEmpty').hidden = !empty;
    wrap.hidden = empty;
    if (empty) return;
    let max = 1;
    for (const b of bins) max = Math.max(max, b.phy, b.his);
    for (const b of bins) {
      const row = el('div', 'bin-row');
      row.dataset.bin = b.key;
      row.dataset.phy = String(b.phy);
      row.dataset.his = String(b.his);
      row.appendChild(el('span', 'bin-label', b.key));
      const bars = el('div', 'bin-bars');
      for (const [series, count] of [['phy', b.phy], ['his', b.his]]) {
        const track = el('div', 'bin-track');
        const fill = el('i', 'bin-fill ' + series);
        fill.style.width = count === 0 ? '0%' : Math.max(2, (count / max) * 100) + '%';
        track.appendChild(fill);
        bars.appendChild(track);
      }
      row.appendChild(bars);
      const counts = el('span', 'bin-counts');
      counts.appendChild(el('b', 'bin-n phy', String(b.phy)));
      counts.appendChild(el('b', 'bin-n his', String(b.his)));
      row.appendChild(counts);
      row.setAttribute(
        'aria-label',
        b.key + ' 分段：物理类 ' + b.phy + ' 人，历史类 ' + b.his + ' 人'
      );
      wrap.appendChild(row);
    }
  }

  // ---------------- 班级对比 ----------------
  function renderClasses() {
    const stats = Engine.classStats(exam, state.filters.direction);
    const scope = state.filters.direction || '全部方向';
    const okB = stats.filter((c) => c.benkeOk).length;
    const okT = stats.filter((c) => c.teckongOk).length;
    $('#classSummary').textContent =
      scope + ' · ' + stats.length + ' 个班 · 本科目标达标 ' + okB + '/' + stats.length + ' · 特控目标达标 ' + okT + '/' + stats.length;

    const wrap = $('#classBars');
    wrap.innerHTML = '';
    const maxMean = Math.max.apply(null, stats.map((c) => c.mean || 0));
    for (const c of stats) {
      const row = el('div', 'cbar' + (state.filters.classId === c.id ? ' is-current' : ''));
      row.dataset.class = c.id;
      row.dataset.mean = Engine.fmt1(c.mean == null ? 0 : c.mean);
      row.appendChild(el('span', 'cbar-label', c.name));
      const track = el('div', 'cbar-track');
      const fill = el('i', 'cbar-fill ' + (c.direction === '物理类' ? 'phy' : 'his'));
      fill.style.width = maxMean ? Math.max(6, ((c.mean || 0) / maxMean) * 100) + '%' : '0%';
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(el('b', 'cbar-val', c.mean == null ? '—' : Engine.fmt1(c.mean)));
      row.setAttribute('aria-label', c.name + ' 总分均分 ' + Engine.fmt1(c.mean == null ? 0 : c.mean));
      wrap.appendChild(row);
    }

    const tbody = $('#classTable tbody');
    tbody.innerHTML = '';
    for (const c of stats) {
      const tr = el('tr');
      tr.dataset.class = c.id;
      if (state.filters.classId === c.id) tr.className = 'is-current';
      tr.appendChild(el('td', 'cell-strong', c.name));
      tr.appendChild(el('td', 'cell-muted', c.direction));
      tr.appendChild(el('td', 'num', String(c.n)));
      tr.appendChild(el('td', 'num', Engine.fmt1(c.mean == null ? 0 : c.mean)));
      tr.appendChild(el('td', '', c.benke + '/' + c.n + ' · ' + c.benkeRate));
      tr.appendChild(el('td', '', c.teckong + '/' + c.n + ' · ' + c.teckongRate));
      const td = el('td', c.benkeOk ? 'ach-ok' : 'ach-bad', c.benke + '/' + c.targetBenke + ' · ' + c.benkeAch + ' ' + (c.benkeOk ? '达标' : '未达标'));
      tr.appendChild(td);
      const td2 = el('td', c.teckongOk ? 'ach-ok' : 'ach-bad', c.teckong + '/' + c.targetTeckong + ' · ' + c.teckongAch + ' ' + (c.teckongOk ? '达标' : '未达标'));
      tr.appendChild(td2);
      tr.appendChild(el('td', 'num ' + (c.va > 0 ? 'pos' : c.va < 0 ? 'neg' : ''), c.va == null ? '—' : Engine.fmtSigned(c.va)));
      tbody.appendChild(tr);
    }
  }

  // ---------------- 学科分析 ----------------
  function renderSubjects() {
    const stats = Engine.subjectStats(exam, state.filters.direction);
    const scope = state.filters.direction || '全部方向';
    const electives = META.elective_subjects.map((e) => {
      const item = stats.find((s) => s.subj === e);
      return e + ' ' + (item ? item.n : 0);
    });
    $('#subjectSummary').textContent = scope + ' · 再选考生：' + electives.join(' / ') + '（赋分按全年级）';
    const tbody = $('#subjectTable tbody');
    tbody.innerHTML = '';
    for (const s of stats) {
      const tr = el('tr');
      tr.dataset.subject = s.subj;
      tr.dataset.n = String(s.n);
      tr.dataset.meanRaw = s.n ? Engine.fmt1(s.meanRaw) : '';
      tr.dataset.meanScaled = s.elective && s.n ? Engine.fmt1(s.meanScaled) : '';
      tr.dataset.grades = s.elective && s.n ? ['A', 'B', 'C', 'D', 'E'].map((g) => s.grades[g]).join('/') : '';
      if (s.elective) tr.className = 'row-elective';
      tr.appendChild(el('td', 'cell-strong', s.subj));
      tr.appendChild(el('td', 'cell-muted', s.type));
      tr.appendChild(el('td', 'num', String(s.n)));
      tr.appendChild(el('td', 'num', String(s.full)));
      tr.appendChild(el('td', 'num', s.n ? Engine.fmt1(s.meanRaw) : '—'));
      tr.appendChild(el('td', 'num', s.n ? s.rate : '—'));
      tr.appendChild(el('td', 'num', s.n ? s.excellent : '—'));
      tr.appendChild(el('td', 'num', s.n ? s.pass : '—'));
      tr.appendChild(el('td', 'num', s.n ? s.max + ' / ' + s.min : '—'));
      tr.appendChild(el('td', 'num', s.elective && s.n ? Engine.fmt1(s.meanScaled) : '—'));
      const grades = s.elective && s.n ? ['A', 'B', 'C', 'D', 'E'].map((g) => g + ' ' + s.grades[g]).join(' · ') : '—';
      tr.appendChild(el('td', 'grades', grades));
      tbody.appendChild(tr);
    }
  }

  // ---------------- 位次增值散点 ----------------
  function renderVA() {
    const dir = state.filters.direction;
    const scope = dir || '全部方向';
    const sm = Engine.vaSummary(exam, dir);
    $('#vaSummary').textContent =
      scope + ' · ' + sm.n + ' 人 · 平均 ' + (sm.mean == null ? '—' : Engine.fmtSigned(sm.mean)) +
      ' · 最高 ' + (sm.max == null ? '—' : Engine.fmtSigned(sm.max)) +
      ' · 最低 ' + (sm.min == null ? '—' : Engine.fmtSigned(sm.min));

    const svg = $('#vaScatter');
    svg.innerHTML = '';
    const W = 460, H = 340, L = 50, R = 14, T = 18, B = 42;
    const x = (p) => L + (p / 100) * (W - L - R);
    const y = (p) => H - B - (p / 100) * (H - T - B);
    svg.appendChild(svgEl('title', null, '位次增值散点图：横轴入口百分位，纵轴出口百分位；对角线上方为相对位次上升'));
    for (const p of [0, 25, 50, 75, 100]) {
      svg.appendChild(svgEl('line', { x1: x(p), y1: y(0), x2: x(p), y2: y(100), class: 'grid' }));
      svg.appendChild(svgEl('line', { x1: x(0), y1: y(p), x2: x(100), y2: y(p), class: 'grid' }));
      svg.appendChild(svgEl('text', { x: x(p), y: H - B + 18, class: 'tick', 'text-anchor': 'middle' }, String(p)));
      svg.appendChild(svgEl('text', { x: L - 9, y: y(p) + 4, class: 'tick', 'text-anchor': 'end' }, String(p)));
    }
    svg.appendChild(svgEl('line', { x1: x(0), y1: y(0), x2: x(100), y2: y(100), class: 'diag' }));
    svg.appendChild(svgEl('text', { x: (x(0) + x(100)) / 2 + 42, y: y(50) - 8, class: 'diag-label', 'text-anchor': 'middle' }, '入口 = 出口'));
    svg.appendChild(svgEl('text', { x: W / 2, y: H - 8, class: 'axis-label', 'text-anchor': 'middle' }, '入口百分位（高一期末）→'));
    svg.appendChild(
      svgEl('text', { x: 14, y: H / 2, class: 'axis-label', 'text-anchor': 'middle', transform: 'rotate(-90 14 ' + H / 2 + ')' }, '出口百分位（本次）→')
    );
    const scopeRows = exam.students.filter((s) => !dir || s.direction === dir);
    const selected = state.selectedId ? exam.byId[state.selectedId] : null;
    const ordered = scopeRows.slice().sort((a, b) => {
      const asel = selected && a.id === selected.id ? 1 : 0;
      const bsel = selected && b.id === selected.id ? 1 : 0;
      if (asel !== bsel) return asel - bsel;
      return a.id < b.id ? -1 : 1;
    });
    for (const s of ordered) {
      const inClass = Boolean(state.filters.classId) && s.classId === state.filters.classId;
      const isSel = selected && s.id === selected.id;
      let r = 2.8;
      let cls = 'pt ' + (s.direction === '物理类' ? 'phy' : 'his');
      if (inClass || isSel) {
        r = isSel ? 6.2 : 3.8;
        cls += ' in-class';
      }
      if (isSel) cls += ' sel';
      const c = svgEl('circle', {
        cx: x(s.entryPct / 10).toFixed(2),
        cy: y(s.exitPct / 10).toFixed(2),
        r: String(r),
        class: cls,
        'data-id': s.id,
        'data-entry': Engine.fmt1(s.entryPct),
        'data-exit': Engine.fmt1(s.exitPct),
        'data-va': Engine.fmt1(s.va),
      });
      c.appendChild(svgEl('title', null, s.name + ' · 入口 ' + Engine.fmt1(s.entryPct) + ' → 出口 ' + Engine.fmt1(s.exitPct) + '（' + Engine.fmtSigned(s.va) + '）'));
      svg.appendChild(c);
    }
  }

  // ---------------- 名单 ----------------
  function rowFlags(s) {
    const flags = [];
    if (s.benkeCrit || s.teckongCrit) flags.push('crit');
    if (state.notes[s.id]) flags.push('note');
    return flags;
  }

  function paintRowFlags(rowEl, s) {
    const box = $('.r-flags', rowEl);
    box.innerHTML = '';
    for (const f of rowFlags(s)) {
      const tag = el('i', 'flag ' + f, f === 'crit' ? '临' : '备');
      tag.title = f === 'crit' ? (s.benkeCrit ? '本科临界生' : '特控临界生') : '已有班主任备注';
      tag.setAttribute('aria-label', tag.title);
      box.appendChild(tag);
    }
  }

  function renderList(rows) {
    ui.rows.innerHTML = '';
    ui.empty.hidden = rows.length > 0;
    ui.rows.hidden = rows.length === 0;
    ui.tally.textContent = rows.length + ' / ' + exam.students.length + ' 人';
    rows.forEach((s, index) => {
      const btn = el('button', 'srow' + (s.id === state.selectedId ? ' sel' : ''));
      btn.type = 'button';
      btn.dataset.id = s.id;
      btn.tabIndex = s.id === state.selectedId ? 0 : -1;
      btn.setAttribute('aria-current', s.id === state.selectedId ? 'true' : 'false');
      btn.setAttribute('aria-label', s.name + '，' + s.className + '，总分 ' + s.total + '，方向第 ' + s.dirRank + ' 名');
      btn.appendChild(el('span', 'r-id', s.id));
      btn.appendChild(el('span', 'r-name', s.name));
      btn.appendChild(el('span', 'r-class', s.className));
      btn.appendChild(el('span', 'r-combo', s.combo));
      btn.appendChild(el('span', 'r-total', String(s.total)));
      btn.appendChild(el('span', 'r-rank', String(s.dirRank)));
      btn.appendChild(el('span', 'r-crank', String(s.classRank)));
      const flags = el('span', 'r-flags');
      btn.appendChild(flags);
      paintRowFlags(btn, s);
      btn.addEventListener('click', () => selectStudent(s.id, true));
      btn.addEventListener('keydown', (evt) => {
        let next = null;
        if (evt.key === 'ArrowDown') next = index + 1;
        else if (evt.key === 'ArrowUp') next = index - 1;
        else if (evt.key === 'Home') next = 0;
        else if (evt.key === 'End') next = rows.length - 1;
        if (next == null || next < 0 || next >= rows.length) return;
        evt.preventDefault();
        const target = rows[next];
        selectStudent(target.id, false);
        const nextEl = $('.srow[data-id="' + target.id + '"]', ui.rows);
        if (nextEl) {
          nextEl.focus({ preventScroll: true });
          nextEl.scrollIntoView({ block: 'nearest' });
        }
      });
      ui.rows.appendChild(btn);
    });
  }

  function updateRowSelection() {
    $$('.srow', ui.rows).forEach((b) => {
      const on = b.dataset.id === state.selectedId;
      b.classList.toggle('sel', on);
      b.tabIndex = on ? 0 : -1;
      b.setAttribute('aria-current', on ? 'true' : 'false');
    });
  }

  // ---------------- 详情 ----------------
  function renderTags(s) {
    const box = $('#dTags');
    box.innerHTML = '';
    const add = (text, cls) => box.appendChild(el('span', 'tag ' + cls, text));
    add(s.benke ? '本科上线' : '本科未上线', s.benke ? 'ok' : 'bad');
    add(s.teckong ? '特控上线' : '特控未上线', s.teckong ? 'gold' : 'muted');
    if (s.benkeCrit) add('本科临界', 'danger');
    if (s.teckongCrit) add('特控临界', 'danger');
    if (state.notes[s.id]) add('已有备注', 'note');
  }

  function renderDetail() {
    const id = state.selectedId;
    if (!id || !exam.byId[id] || !state.rows.some((s) => s.id === id)) {
      ui.detail.hidden = true;
      ui.noDetail.hidden = false;
      state.noteDraft = null;
      return;
    }
    const d = Engine.detail(exam, id);
    const s = d.student;
    ui.detail.hidden = false;
    ui.noDetail.hidden = true;
    $('#dName').textContent = s.name;
    $('#dMeta').textContent = s.id + ' · ' + s.className + ' · ' + s.direction + ' · ' + s.combo;
    renderTags(s);
    $('#dTotal').textContent = String(s.total);
    $('#dTotalNote').textContent = '满分 ' + META.exam.total_full;
    $('#dDirRank').textContent = '第 ' + s.dirRank + ' 名';
    $('#dDirNote').textContent = '方向内 ' + s.dirN + ' 人';
    $('#dClassRank').textContent = '第 ' + s.classRank + ' 名';
    const classN = (exam.byClass[s.classId] || []).length;
    $('#dClassNote').textContent = '班内 ' + classN + ' 人';
    $('#dVa').textContent = Engine.fmtSigned(s.va);
    $('#dPct').textContent = '入口 ' + Engine.fmt1(s.entryPct) + ' → 出口 ' + Engine.fmt1(s.exitPct);

    const tbody = $('#dSubjectTable tbody');
    tbody.innerHTML = '';
    for (const r of d.subjects) {
      const tr = el('tr');
      tr.dataset.subject = r.subj;
      tr.appendChild(el('td', 'cell-strong', r.subj));
      tr.appendChild(el('td', 'num', String(r.raw)));
      tr.appendChild(el('td', 'num', r.elective ? r.grade : '—'));
      tr.appendChild(el('td', 'num', r.elective ? String(r.scaled) : '—'));
      tr.appendChild(el('td', 'num', Engine.fmt1(r.classMean)));
      tr.appendChild(el('td', 'num', Engine.fmt1(r.dirMean)));
      tbody.appendChild(tr);
    }

    const bars = $('#dSubjectBars');
    bars.innerHTML = '';
    const legend = el('div', 'db-legend');
    legend.appendChild(el('span', '', '本人'));
    legend.appendChild(el('span', '', '班均'));
    legend.appendChild(el('span', '', '方向均'));
    bars.appendChild(legend);
    for (const r of d.subjects) {
      const row = el('div', 'db-row');
      row.dataset.subject = r.subj;
      row.dataset.self = String(r.selfRate);
      row.dataset.classRate = String(r.classRate);
      row.dataset.dirRate = String(r.dirRate);
      row.setAttribute(
        'aria-label',
        r.subj + ' 得分率：本人 ' + Engine.fmt1(r.selfRate) + '%，班均 ' + Engine.fmt1(r.classRate) + '%，方向均 ' + Engine.fmt1(r.dirRate) + '%'
      );
      row.title = row.getAttribute('aria-label');
      row.appendChild(el('span', 'db-label', r.subj));
      const tracks = el('div', 'db-tracks');
      for (const [key, val] of [['self', r.selfRate], ['class', r.classRate], ['dir', r.dirRate]]) {
        const track = el('div', 'db-track');
        const fill = el('i', 'db-fill ' + key);
        fill.style.width = Math.max(0, Math.min(100, val / 10)) + '%';
        track.appendChild(fill);
        tracks.appendChild(track);
      }
      row.appendChild(tracks);
      row.appendChild(el('b', 'db-val', Engine.fmt1(r.selfRate) + '%'));
      bars.appendChild(row);
    }

    const notes = d.subjects.filter((r) => r.elective);
    $('#dElectiveNote').textContent =
      '赋分对账：' +
      notes
        .map((r) => r.subj + ' 原始 ' + r.raw + '（全年级第 ' + r.rank + '/' + r.cohortN + ' 名）→ ' + r.grade + ' → 赋分 ' + r.scaled)
        .join('；') +
      '。再选科目按全年级该科考生排名，同分同赋、就高不就低。';

    if (state.noteDraft && state.noteDraft.id === id) {
      ui.noteInput.value = state.noteDraft.value;
    } else {
      ui.noteInput.value = state.notes[id] || '';
      state.noteDraft = null;
    }
    ui.noteFeedback.textContent = '';
    ui.noteHint.textContent = noteHintText();
  }

  // ---------------- 选择与筛选 ----------------
  function selectStudent(id, fromUser) {
    if (!state.rows.some((s) => s.id === id)) return;
    if (state.selectedId !== id) {
      state.selectedId = id;
      state.noteDraft = null;
    }
    updateRowSelection();
    renderDetail();
    renderVA();
    if (fromUser && isMobile()) {
      const detail = ui.detail;
      detail.scrollIntoView({ block: 'start', behavior: 'auto' });
      detail.focus({ preventScroll: true });
    }
  }

  function applyFilters() {
    const rows = Engine.filterStudents(exam, state.filters);
    state.rows = rows;
    const visible = rows.some((s) => s.id === state.selectedId);
    if (!visible) {
      state.selectedId = rows.length ? rows[0].id : null;
      state.noteDraft = null;
    }
    renderMeta(rows);
    renderBins(rows);
    renderClasses();
    renderSubjects();
    renderVA();
    renderList(rows);
    renderDetail();
    const has = rows.length > 0;
    ui.download.disabled = !has;
    ui.downloadList.disabled = !has;
  }

  function resetFilters() {
    state.filters = Engine.emptyFilters();
    state.selectedId = null;
    state.noteDraft = null;
    syncControls();
    applyFilters();
  }

  // ---------------- 备注 ----------------
  function saveNote() {
    const id = state.selectedId;
    if (!id) return;
    const value = ui.noteInput.value.trim().slice(0, 120);
    if (value) state.notes[id] = value;
    else delete state.notes[id];
    state.noteDraft = null;
    const ok = persistNotes();
    ui.noteInput.value = value;
    ui.noteFeedback.textContent = ok ? (value ? '已保存到本机' : '已清空备注') : '存储受限 · 仅本页有效';
    ui.noteHint.textContent = noteHintText();
    const s = exam.byId[id];
    const rowEl = $('.srow[data-id="' + id + '"]', ui.rows);
    if (rowEl) paintRowFlags(rowEl, s);
    renderTags(s);
  }

  function clearNote() {
    const id = state.selectedId;
    if (!id) return;
    delete state.notes[id];
    state.noteDraft = null;
    ui.noteInput.value = '';
    const ok = persistNotes();
    ui.noteFeedback.textContent = ok ? '已清空备注' : '存储受限 · 仅本页有效';
    ui.noteHint.textContent = noteHintText();
    const s = exam.byId[id];
    const rowEl = $('.srow[data-id="' + id + '"]', ui.rows);
    if (rowEl) paintRowFlags(rowEl, s);
    renderTags(s);
  }

  // ---------------- 导出 ----------------
  function downloadCsv() {
    if (!state.rows.length) return;
    const text = Engine.csvText(exam, state.rows, state.notes);
    const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = Engine.CSV_FILENAME;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  // ---------------- 口径说明 ----------------
  function renderRules() {
    const grid = $('#rulesGrid');
    grid.innerHTML = '';
    const items = [
      ['赋分规则', '再选科目（' + META.elective_subjects.join(' / ') + '）按全年级该科全体考生排名（物理类 + 历史类合并）。累计比例 A 15% / B 50% / C 85% / D 98%（累计人数向上取整）；赋分区间 A 100–86、B 85–71、C 70–56、D 55–41、E 40–30。同分同赋、就高不就低；名次与等级人数均在同分并列处整体就高。本等级仅 1 人时取该等级上限。'],
      ['赋分公式', '赋分 = 等级上限 −（名次 − 本等级起始名次）÷（本等级人数 − 1）×（等级上限 − 等级下限），四舍五入（half up）到整数。'],
      ['总分与科目', '赋分总分 = 语文 + 数学 + 英语 + 首选原始分 + 两门再选赋分，满分 750。语数英各 150；首选（物理 / 历史）与再选各 100；再选原始分不计入总分。'],
      ['排名规则', '方向内名次（物理类、历史类分开）与班内名次均为竞争排名：同分同名次，下一名次跳过并列人数（1, 2, 2, 4…）。物理类与历史类不混排。'],
      ['模拟划线', '物理类：本科线 ' + META.lines['物理类'].benke + '，特控线 ' + META.lines['物理类'].teckong + '；历史类：本科线 ' + META.lines['历史类'].benke + '，特控线 ' + META.lines['历史类'].teckong + '。'],
      ['临界生', '本科临界 = 本科线 − ' + META.critical_band + ' ≤ 赋分总分 < 本科线；特控临界 = 特控线 − ' + META.critical_band + ' ≤ 赋分总分 < 特控线（含线下 ' + META.critical_band + ' 分，不含线上）。临界生 = 两者并集。'],
      ['位次增值', '入口百分位按高一期末总分在方向内竞争排名换算；出口百分位按本次赋分总分在方向内竞争排名换算。百分位 =（方向人数 − 方向名次）÷（方向人数 − 1）× 100；位次增值 = 出口百分位 − 入口百分位（百分点）；班级增值 = 班内均值。物理类与历史类分别标准化，不跨方向比较；受并列名次影响，方向内均值可略偏离 0。位次增值只反映年级内相对位置变化，不是分数增值，不代表教学因果。'],
      ['目标达成', '班级目标为校方模拟下达人数；达成率 = 实际上线人数 ÷ 目标人数 × 100%，实际 ≥ 目标记为「达标」；目标为 0 时显示「—」。'],
      ['口径分层', '方向 / 班级 / 关注 / 搜索影响：概览指标、总分分布、学生名单、详情选中与 CSV 导出。班级对比、学科分析、位次增值只随「方向」变化。赋分、名次、划线、临界与百分位始终按全年级或方向全体考生计算，不因筛选重算。'],
      ['数据与隐私', '全为虚构合成数据：云栖中学、班级、姓名、学号、成绩、目标与入口成绩均由生成器固定生成；无真实学校、教师、学生信息，无外部接口、账号或凭证。'],
    ];
    for (const [title, body] of items) {
      const item = el('div', 'rule-item');
      item.appendChild(el('h3', '', title));
      item.appendChild(el('p', '', body));
      grid.appendChild(item);
    }
  }

  // ---------------- 事件 ----------------
  function bindEvents() {
    ui.direction.addEventListener('change', () => {
      state.filters.direction = ui.direction.value;
      buildClassOptions();
      ui.classSel.value = state.filters.classId;
      applyFilters();
    });
    ui.classSel.addEventListener('change', () => {
      state.filters.classId = ui.classSel.value;
      applyFilters();
    });
    ui.q.addEventListener('input', () => {
      state.filters.q = ui.q.value;
      applyFilters();
    });
    $$('.pill[data-focus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.focus = btn.dataset.focus || '';
        $$('.pill[data-focus]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.focus === state.filters.focus ? 'true' : 'false'));
        applyFilters();
      });
    });
    ui.reset.addEventListener('click', resetFilters);
    ui.recover.addEventListener('click', resetFilters);
    ui.recover2.addEventListener('click', resetFilters);
    ui.download.addEventListener('click', downloadCsv);
    ui.downloadList.addEventListener('click', downloadCsv);
    ui.noteInput.addEventListener('input', () => {
      if (state.selectedId) state.noteDraft = { id: state.selectedId, value: ui.noteInput.value };
    });
    $('#saveNote').addEventListener('click', saveNote);
    $('#clearNote').addEventListener('click', clearNote);
    ui.back.addEventListener('click', () => {
      const row = $('.srow[data-id="' + state.selectedId + '"]', ui.rows);
      if (row) {
        row.scrollIntoView({ block: 'nearest' });
        row.focus({ preventScroll: true });
      }
    });
  }

  function init() {
    loadNotes();
    buildDirectionOptions();
    buildClassOptions();
    syncControls();
    renderRules();
    bindEvents();
    applyFilters();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
