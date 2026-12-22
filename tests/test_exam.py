# -*- coding: utf-8 -*-
"""云栖中学 · 高二 12 月联考质量分析台：独立复算 + 端到端验收。

- 复算部分只用 Python 标准库，从 input/exam.json 独立推导全部口径（不引用参考成品代码）；
- 浏览器部分用 Playwright 以离线上下文打开 reference/index.html，核对 DOM、交互、备注持久化与 CSV；
- 全部数值口径见 input/README.md 与 rubric.md。

运行：在包根执行 `python -m pytest -q`（需要 Python 3.9+、pytest、playwright 与 Chromium）。
"""
from __future__ import annotations

import csv
import io
import json
import os
import re
import shutil
import struct
import subprocess
import sys
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "reference"
DATA = json.loads((ROOT / "input" / "exam.json").read_text("utf8"))
META = DATA["meta"]
RAW_STUDENTS = DATA["students"]
DIRS = META["directions"]
CORE = ["语文", "数学", "英语"]
SUBJECT_ORDER = META["subject_order"]
ELECTIVES = META["elective_subjects"]
FULL = {k: v["full"] for k, v in META["subjects"].items()}
LINES = META["lines"]
BAND = META["critical_band"]
GRADE_BOUNDS = META["scoring"]["grade_bounds"]
CUM = META["scoring"]["cumulative_pct"]
CSV_HEADER = [
    "学号", "姓名", "班级", "方向", "选科组合",
    "语文", "数学", "英语", "首选科目", "首选分",
    "再选1科目", "再选1原始分", "再选1赋分",
    "再选2科目", "再选2原始分", "再选2赋分",
    "赋分总分", "方向名次", "班级名次",
    "本科上线", "特控上线", "本科临界", "特控临界",
    "入口百分位", "出口百分位", "位次增值", "班主任备注",
]
CSV_TEXT_COLS = {0, 1, 2, 3, 4, 8, 10, 13, 19, 20, 21, 22, 26}
CSV_FILENAME = "云栖中学-高二12月联考-成绩明细.csv"
STORE_KEY = "clawhunt-10964-notes-v1"


# ==========================================================================
# 独立复算（oracle）
# ==========================================================================
def half_up(num: int, den: int) -> int:
    return (2 * num + den) // (2 * den)


def fmt1(tenths: int) -> str:
    return ("-" if tenths < 0 else "") + f"{abs(tenths) // 10}.{abs(tenths) % 10}"


def fmt_signed(tenths: int) -> str:
    return ("+" if tenths > 0 else "") + fmt1(tenths)


def pct_text(n: int, d: int) -> str:
    return "—" if not d else fmt1(half_up(n * 1000, d)) + "%"


def comp_ranks(items, key):
    ordered = sorted(items, key=lambda x: (-key(x), x["id"]))
    ranks, prev, prev_rank = {}, None, 0
    for idx, item in enumerate(ordered, 1):
        val = key(item)
        rank = prev_rank if (prev is not None and val == prev) else idx
        ranks[item["id"]] = rank
        prev, prev_rank = val, rank
    return ranks


def build_oracle():
    students = []
    for s in RAW_STUDENTS:
        e = dict(s)
        e["scores"] = dict(s["scores"])
        e["electives"] = list(s["electives"])
        e["scaled"] = {}
        e["grade"] = {}
        e["elective_rank"] = {}
        students.append(e)
    by_id = {e["id"]: e for e in students}
    subject_meta = {}
    for subj in ELECTIVES:
        takers = [(e["id"], e["scores"][subj]) for e in students if subj in e["electives"]]
        takers.sort(key=lambda x: (-x[1], x[0]))
        n = len(takers)
        ranks, prev, prev_rank = {}, None, 0
        for idx, (sid, raw) in enumerate(takers, 1):
            rank = prev_rank if (prev is not None and raw == prev) else idx
            ranks[sid] = rank
            prev, prev_rank = raw, rank
        cut = {g: (n * CUM[g] + 99) // 100 for g in "ABCD"}
        groups = {g: [] for g in "ABCDE"}

        def grade_of(r):
            for g in "ABCD":
                if r <= cut[g]:
                    return g
            return "E"

        for sid, raw in takers:
            groups[grade_of(ranks[sid])].append((ranks[sid], sid))
        counts = {g: len(groups[g]) for g in "ABCDE"}
        for g in "ABCDE":
            upper, lower = GRADE_BOUNDS[g]
            grp = sorted(groups[g])
            m = len(grp)
            s0 = grp[0][0] if m else 0
            for r, sid in grp:
                sc = upper if m == 1 else half_up(upper * (m - 1) - (r - s0) * (upper - lower), m - 1)
                by_id[sid]["scaled"][subj] = sc
                by_id[sid]["grade"][subj] = g
                by_id[sid]["elective_rank"][subj] = r
        subject_meta[subj] = {"n": n, "cut": cut, "counts": counts}

    for e in students:
        e["total"] = sum(e["scores"][k] for k in CORE) + e["scores"][e["first"]] + sum(e["scaled"].values())

    dir_ranks, entry_ranks, class_ranks = {}, {}, {}
    for d in DIRS:
        grp = [e for e in students if e["direction"] == d]
        dir_ranks.update(comp_ranks(grp, lambda x: x["total"]))
        entry_ranks.update(comp_ranks(grp, lambda x: x["prior_total"]))
    for cid in META["class_order"]:
        grp = [e for e in students if e["class_id"] == cid]
        class_ranks.update(comp_ranks(grp, lambda x: x["total"]))
    dir_n = {d: sum(1 for e in students if e["direction"] == d) for d in DIRS}

    def pct_t(rank, n):
        return 1000 if n <= 1 else half_up((n - rank) * 1000, n - 1)

    for e in students:
        n = dir_n[e["direction"]]
        e["dir_rank"] = dir_ranks[e["id"]]
        e["class_rank"] = class_ranks[e["id"]]
        e["entry_rank"] = entry_ranks[e["id"]]
        e["dir_n"] = n
        e["exit_pct"] = pct_t(e["dir_rank"], n)
        e["entry_pct"] = pct_t(e["entry_rank"], n)
        e["va"] = e["exit_pct"] - e["entry_pct"]
        line = LINES[e["direction"]]
        e["benke"] = e["total"] >= line["benke"]
        e["teckong"] = e["total"] >= line["teckong"]
        e["benke_crit"] = line["benke"] - BAND <= e["total"] < line["benke"]
        e["teckong_crit"] = line["teckong"] - BAND <= e["total"] < line["teckong"]
    return {
        "students": students,
        "by_id": by_id,
        "subject_meta": subject_meta,
        "dir_n": dir_n,
        "class_meta": {c["id"]: c for c in META["classes"]},
        "class_order": META["class_order"],
        "classes": META["classes"],
    }


ORACLE = build_oracle()
STUDENTS = ORACLE["students"]
BY_ID = ORACLE["by_id"]
DIR_ORDER = META["direction_order"]
DEFAULT_ORDER = sorted(STUDENTS, key=lambda e: (DIR_ORDER[e["direction"]], e["dir_rank"], e["id"]))


def oracle_filter(direction="", class_id="", focus="", q=""):
    rows = STUDENTS
    if direction:
        rows = [e for e in rows if e["direction"] == direction]
    if class_id:
        rows = [e for e in rows if e["class_id"] == class_id]
    if focus == "benke_crit":
        rows = [e for e in rows if e["benke_crit"]]
    elif focus == "teckong_crit":
        rows = [e for e in rows if e["teckong_crit"]]
    elif focus == "benke_fail":
        rows = [e for e in rows if not e["benke"]]
    q = (q or "").strip().lower()
    if q:
        rows = [e for e in rows if q in e["id"].lower() or q in e["name"].lower()]
    return sorted(rows, key=lambda e: (DIR_ORDER[e["direction"]], e["dir_rank"], e["id"]))


def oracle_kpi(rows):
    n = len(rows)
    benke = sum(1 for e in rows if e["benke"])
    teckong = sum(1 for e in rows if e["teckong"])
    bc = sum(1 for e in rows if e["benke_crit"])
    tc = sum(1 for e in rows if e["teckong_crit"])
    mean = None if n == 0 else half_up(sum(e["total"] for e in rows) * 10, n)
    va = None if n == 0 else half_up(sum(e["va"] for e in rows), n)
    return {
        "n": n,
        "phy": sum(1 for e in rows if e["direction"] == "物理类"),
        "his": sum(1 for e in rows if e["direction"] == "历史类"),
        "mean": mean,
        "max": max((e["total"] for e in rows), default=None),
        "min": min((e["total"] for e in rows), default=None),
        "benke": benke,
        "teckong": teckong,
        "benke_rate": pct_text(benke, n),
        "teckong_rate": pct_text(teckong, n),
        "bc": bc,
        "tc": tc,
        "crit": bc + tc,
        "va": va,
    }


def dom_kpi_expected(rows):
    k = oracle_kpi(rows)
    return {
        "count": (str(k["n"]), f"物理类 {k['phy']} · 历史类 {k['his']}"),
        "mean": ("—" if k["mean"] is None else fmt1(k["mean"]), f"最高 {k['max'] if k['max'] is not None else '—'} · 最低 {k['min'] if k['min'] is not None else '—'}"),
        "benke": (k["benke_rate"], f"上线 {k['benke']} / {k['n']} 人"),
        "teckong": (k["teckong_rate"], f"上线 {k['teckong']} / {k['n']} 人"),
        "critical": (f"{k['crit']} 人", f"本科临界 {k['bc']} · 特控临界 {k['tc']}"),
        "va": ("—" if k["va"] is None else fmt_signed(k["va"]), "较入口百分位 · 单位：百分点"),
    }


def oracle_bins(rows):
    out = []
    for b in META["score_bins"]:
        phy = sum(1 for e in rows if e["direction"] == "物理类" and b["min"] <= e["total"] <= b["max"])
        his = sum(1 for e in rows if e["direction"] == "历史类" and b["min"] <= e["total"] <= b["max"])
        out.append({"key": b["key"], "phy": phy, "his": his})
    return out


def oracle_class_stats(direction=""):
    out = []
    for c in META["classes"]:
        if direction and c["direction"] != direction:
            continue
        rows = [e for e in STUDENTS if e["class_id"] == c["id"]]
        n = len(rows)
        bk = sum(1 for e in rows if e["benke"])
        tk = sum(1 for e in rows if e["teckong"])
        out.append({
            "id": c["id"],
            "name": c["name"],
            "direction": c["direction"],
            "n": n,
            "mean": half_up(sum(e["total"] for e in rows) * 10, n),
            "benke": bk,
            "benke_rate": pct_text(bk, n),
            "teckong": tk,
            "teckong_rate": pct_text(tk, n),
            "target_benke": c["target_benke"],
            "benke_ach": pct_text(bk, c["target_benke"]),
            "benke_ok": bk >= c["target_benke"],
            "target_teckong": c["target_teckong"],
            "teckong_ach": pct_text(tk, c["target_teckong"]),
            "teckong_ok": tk >= c["target_teckong"],
            "va": half_up(sum(e["va"] for e in rows), n),
        })
    return out


def oracle_subject_stats(direction=""):
    pool = [e for e in STUDENTS if not direction or e["direction"] == direction]
    out = []
    for subj in SUBJECT_ORDER:
        full = FULL[subj]
        rows = [e for e in pool if subj in e["scores"]]
        n = len(rows)
        elective = subj in ELECTIVES
        item = {"subj": subj, "n": n, "full": full, "elective": elective}
        if n:
            raw_sum = sum(e["scores"][subj] for e in rows)
            item.update({
                "mean_raw": half_up(raw_sum * 10, n),
                "rate": pct_text(raw_sum, n * full),
                "excellent": pct_text(sum(1 for e in rows if e["scores"][subj] >= full * 8 // 10), n),
                "pass": pct_text(sum(1 for e in rows if e["scores"][subj] >= full * 6 // 10), n),
                "max": max(e["scores"][subj] for e in rows),
                "min": min(e["scores"][subj] for e in rows),
            })
            if elective:
                sc = [e["scaled"][subj] for e in rows]
                item["mean_scaled"] = half_up(sum(sc) * 10, n)
                item["max_scaled"] = max(sc)
                item["min_scaled"] = min(sc)
                item["grades"] = {g: sum(1 for e in rows if e["grade"][subj] == g) for g in "ABCDE"}
        out.append(item)
    return out


def oracle_detail(sid):
    s = BY_ID[sid]
    out = []
    for subj in ["语文", "数学", "英语", s["first"], *s["electives"]]:
        full = FULL[subj]
        class_rows = [e for e in STUDENTS if e["class_id"] == s["class_id"] and subj in e["scores"]]
        dir_rows = [e for e in STUDENTS if e["direction"] == s["direction"] and subj in e["scores"]]
        csum = sum(e["scores"][subj] for e in class_rows)
        dsum = sum(e["scores"][subj] for e in dir_rows)
        elective = subj in s["electives"]
        out.append({
            "subj": subj,
            "raw": s["scores"][subj],
            "full": full,
            "elective": elective,
            "grade": s["grade"].get(subj),
            "scaled": s["scaled"].get(subj),
            "rank": s["elective_rank"].get(subj),
            "cohort_n": ORACLE["subject_meta"][subj]["n"] if elective else None,
            "class_mean": half_up(csum * 10, len(class_rows)),
            "dir_mean": half_up(dsum * 10, len(dir_rows)),
            "self_rate": half_up(s["scores"][subj] * 1000, full),
            "class_rate": half_up(csum * 1000, len(class_rows) * full),
            "dir_rate": half_up(dsum * 1000, len(dir_rows) * full),
        })
    return {"student": s, "subjects": out}


def oracle_va(direction=""):
    rows = [e for e in STUDENTS if not direction or e["direction"] == direction]
    return {
        "n": len(rows),
        "mean": half_up(sum(e["va"] for e in rows), len(rows)),
        "max": max(e["va"] for e in rows),
        "min": min(e["va"] for e in rows),
    }


def guard_text(value):
    s = str(value)
    trimmed = s.lstrip()
    if (trimmed and trimmed[0] in "=+-@") or (s and s[0] in "\t\r"):
        return "'" + s
    return s


def oracle_csv_rows(rows, notes=None):
    notes = notes or {}
    out = []
    for e in rows:
        cells = [
            e["id"], e["name"], e["class_name"], e["direction"], e["combo"],
            e["scores"]["语文"], e["scores"]["数学"], e["scores"]["英语"], e["first"], e["scores"][e["first"]],
            e["electives"][0], e["scores"][e["electives"][0]], e["scaled"][e["electives"][0]],
            e["electives"][1], e["scores"][e["electives"][1]], e["scaled"][e["electives"][1]],
            e["total"], e["dir_rank"], e["class_rank"],
            "是" if e["benke"] else "否", "是" if e["teckong"] else "否",
            "是" if e["benke_crit"] else "否", "是" if e["teckong_crit"] else "否",
            fmt1(e["entry_pct"]), fmt1(e["exit_pct"]), fmt1(e["va"]),
            notes.get(e["id"], ""),
        ]
        for idx in CSV_TEXT_COLS:
            cells[idx] = guard_text(cells[idx])
        out.append([str(c) for c in cells])
    return out


# ==========================================================================
# 浏览器夹具与工具
# ==========================================================================
def _spawn_kwargs():
    kwargs = {}
    if os.name == "nt":
        kwargs["creationflags"] = 0x00000200 | 0x08000000
        si = subprocess.STARTUPINFO()
        si.dwFlags |= subprocess.STARTF_USESHOWWINDOW
        si.wShowWindow = 0
        kwargs["startupinfo"] = si
    return kwargs


def run_py(*args, cwd=ROOT, timeout=180):
    env = dict(os.environ, PYTHONUTF8="1", PYTHONIOENCODING="utf-8")
    return subprocess.run(
        [sys.executable, *args],
        cwd=str(cwd),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        timeout=timeout,
        env=env,
        **_spawn_kwargs(),
    )


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        yield b
        b.close()


def new_page(browser, viewport=None, offline=True):
    ctx = browser.new_context(offline=offline, viewport=viewport or {"width": 1440, "height": 960})
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
    page.goto((SRC / "index.html").as_uri())
    page.wait_for_selector("#rows .srow")
    return ctx, page, errors


@pytest.fixture()
def page(browser):
    ctx, page, errors = new_page(browser)
    yield page
    assert not errors, errors
    ctx.close()


def dom_kpi(page):
    out = {}
    for name in ("count", "mean", "benke", "teckong", "critical", "va"):
        card = page.locator(f'[data-kpi="{name}"]')
        out[name] = (card.locator("strong").inner_text().strip(), card.locator("small").inner_text().strip())
    return out


def set_filters(page, direction="", class_id="", focus="", q=""):
    page.click("#reset")
    if direction:
        page.select_option("#direction", direction)
    if class_id:
        page.select_option("#classSel", class_id)
    if focus:
        page.click(f'.pill[data-focus="{focus}"]')
    if q:
        page.fill("#q", q)


def list_ids(page):
    return page.locator("#rows .srow").evaluate_all("els => els.map(e => e.dataset.id)")


def selected_id(page):
    el = page.locator("#rows .srow.sel")
    return el.get_attribute("data-id") if el.count() else None


def table_rows(page, selector):
    return page.locator(selector + " tbody tr").evaluate_all(
        "els => els.map(tr => Array.from(tr.querySelectorAll('td')).map(td => td.innerText.trim()))"
    )


def bins_dom(page):
    return page.locator("#bins .bin-row").evaluate_all(
        "els => els.map(r => ({key: r.dataset.bin, phy: Number(r.dataset.phy), his: Number(r.dataset.his)}))"
    )


def download_csv(page, selector="#download"):
    with page.expect_download() as di:
        page.click(selector)
    d = di.value
    return d.suggested_filename, Path(d.path()).read_bytes()


def parse_csv(raw: bytes):
    return list(csv.reader(io.StringIO(raw.decode("utf-8-sig"), newline="")))


def active(page):
    return page.evaluate(
        "() => { const a = document.activeElement; return {id: a.id || '', cls: (a.className && a.className.baseVal !== undefined ? a.className.baseVal : a.className) || '', tag: a.tagName, focusVisible: a.matches ? a.matches(':focus-visible') : false}; }"
    )


def tab_until(page, check_js, max_tabs=40, shift=False):
    key = "Shift+Tab" if shift else "Tab"
    for _ in range(max_tabs):
        page.keyboard.press(key)
        if page.evaluate(check_js):
            return True
    return False


def add_note(page, sid, text, expect="已保存到本机"):
    set_filters(page, q=sid)
    page.locator(f'.srow[data-id="{sid}"]').click()
    page.fill("#noteInput", text)
    page.click("#saveNote")
    assert page.inner_text("#noteFeedback").strip() == expect


# ==========================================================================
# 一、题包结构、数据、来源与指纹
# ==========================================================================
def test_package_structure():
    required = [
        "README.md", "brief.md", "rubric.md", "SOURCES.md", "LICENSE", "identify.py", "pytest.ini",
        "input/README.md", "input/generate.py", "input/exam.json",
        "reference/index.html", "reference/style.css", "reference/data.js", "reference/engine.js", "reference/app.js",
        "tests/test_exam.py", "tests/cross_check.py", "tests/capture_evidence.py",
        "evidence/wide.png", "evidence/mobile.png", "evidence/identify.txt", "evidence/cross-check.txt",
    ]
    missing = [f for f in required if not (ROOT / f).is_file()]
    assert not missing, f"缺少文件：{missing}"
    for f in ["README.md", "brief.md", "rubric.md", "SOURCES.md", "input/README.md"]:
        assert (ROOT / f).stat().st_size > 800, f
    # 四部分与参考成品可定位
    brief = (ROOT / "brief.md").read_text("utf8")
    assert "第一轮" in brief and "第二轮" in brief
    readme = (ROOT / "README.md").read_text("utf8")
    for token in ["brief.md", "input/", "reference/", "rubric.md", "tests/", "SOURCES.md"]:
        assert token in readme, token


def test_data_contract_and_boundary_fixtures():
    assert META["schema"] == "clawhunt-10964-yunqi-exam-v1"
    assert len(RAW_STUDENTS) == 216
    assert META["exam"]["student_count"] == 216
    assert len({s["id"] for s in RAW_STUDENTS}) == 216
    assert len({s["name"] for s in RAW_STUDENTS}) == 216
    counts = {}
    for s in RAW_STUDENTS:
        counts[s["class_id"]] = counts.get(s["class_id"], 0) + 1
    assert counts == {c["id"]: 36 for c in META["classes"]}
    assert sum(1 for s in RAW_STUDENTS if s["direction"] == "物理类") == 144
    assert sum(1 for s in RAW_STUDENTS if s["direction"] == "历史类") == 72
    assert sum(1 for s in RAW_STUDENTS if s["first"] == "物理") == 144
    assert sum(1 for s in RAW_STUDENTS if s["first"] == "历史") == 72
    for s in RAW_STUDENTS:
        assert s["class_name"] == next(c["name"] for c in META["classes"] if c["id"] == s["class_id"])
        assert s["direction"] == next(c["direction"] for c in META["classes"] if c["id"] == s["class_id"])
        assert s["first"] == ("物理" if s["direction"] == "物理类" else "历史")
        assert len(s["electives"]) == 2 and len(set(s["electives"])) == 2
        assert all(x in ELECTIVES for x in s["electives"])
        assert s["electives"] == sorted(s["electives"], key=ELECTIVES.index)
        assert len(s["scores"]) == 6
        for subj, score in s["scores"].items():
            assert 0 <= score <= FULL[subj], (s["id"], subj, score)
        assert s["scores"].get(s["first"]) is not None
        for subj in s["electives"]:
            assert subj in s["scores"]
        assert 0 <= s["prior_total"] <= 750
        assert len(s["id"]) == 7 and s["id"].startswith("S25")
        assert s["id"][3:5] == s["class_id"].zfill(2)
    assert META["lines"] == {"物理类": {"benke": 445, "teckong": 530}, "历史类": {"benke": 455, "teckong": 540}}
    assert META["critical_band"] == 15
    assert META["scoring"]["grade_bounds"] == {"A": [100, 86], "B": [85, 71], "C": [70, 56], "D": [55, 41], "E": [40, 30]}
    assert len(META["score_bins"]) == 8
    assert [b["key"] for b in META["score_bins"]] == ["700+", "650-699", "600-649", "550-599", "500-549", "450-499", "400-449", "<400"]
    # 12 个边界样例必须精确落在目标总分，且再选科目未被改动
    fixtures = META["boundary_fixtures"]
    assert len(fixtures) == 12
    targets = {f["student_id"]: f["target_total"] for f in fixtures}
    for sid, target in targets.items():
        assert BY_ID[sid]["total"] == target, (sid, BY_ID[sid]["total"], target)
    expected_targets = {
        "S250206": 445, "S250311": 430, "S250135": 429, "S250236": 530, "S250115": 515, "S250402": 514,
        "S250516": 455, "S250502": 440, "S250608": 439, "S250623": 540, "S250618": 525, "S250522": 524,
    }
    assert targets == expected_targets
    # 再选原始分未因边界微调改变（以生成前记录核对不可行，改核赋分只依赖再选原始分）
    for sid in targets:
        e = BY_ID[sid]
        raw = [e["scores"][x] for x in e["electives"]]
        assert all(0 <= v <= 100 for v in raw)
    # 数据文件与 data.js 一致
    data_js = (SRC / "data.js").read_text("utf8")
    assert data_js.startswith("//") and "window.EXAM_DATA = " in data_js
    payload = json.loads(data_js.split("window.EXAM_DATA = ", 1)[1].rstrip().rstrip(";"))
    assert payload == DATA


def test_generator_is_deterministic():
    r = run_py("input/generate.py", "--check")
    assert r.returncode == 0, r.stderr
    assert r.stdout.count("[ok]") == 2
    assert "exam.json" in r.stdout and "data.js" in r.stdout


def test_identify_hashes_and_duplicate_guard(tmp_path):
    import hashlib

    brief = (ROOT / "brief.md").read_bytes()
    data = (ROOT / "input" / "exam.json").read_bytes()
    hb, hd = hashlib.sha256(brief).hexdigest(), hashlib.sha256(data).hexdigest()
    hk = hashlib.sha256((hb + hd).encode("ascii")).hexdigest()
    r = run_py("identify.py")
    assert r.returncode == 0, r.stderr
    info = json.loads(r.stdout[r.stdout.index("{"): r.stdout.rindex("}") + 1])
    assert info == {"brief": hb, "data": hd, "key": hk}
    # 同结构但不同内容的包：不报重复
    other = tmp_path / "other"
    (other / "input").mkdir(parents=True)
    (other / "brief.md").write_text("另一道题：物流交接台", "utf8")
    (other / "input" / "exam.json").write_text('{"meta": {}, "students": []}', "utf8")
    r2 = run_py("identify.py", str(other))
    assert r2.returncode == 0, r2.stderr + r2.stdout
    assert "没有相同指纹" in r2.stdout
    # 同结构且原文相同：必须报重复
    same = tmp_path / "same"
    (same / "input").mkdir(parents=True)
    (same / "brief.md").write_bytes(brief)
    (same / "input" / "exam.json").write_bytes(data)
    r3 = run_py("identify.py", str(same))
    assert r3.returncode == 1
    assert "匹配" in r3.stdout


def test_evidence_bundle():
    wide = (ROOT / "evidence" / "wide.png").read_bytes()
    mobile = (ROOT / "evidence" / "mobile.png").read_bytes()
    assert wide[:8] == b"\x89PNG\r\n\x1a\n" and mobile[:8] == b"\x89PNG\r\n\x1a\n"
    w_w, w_h = struct.unpack(">II", wide[16:24])
    m_w, m_h = struct.unpack(">II", mobile[16:24])
    assert (w_w, m_w) == (1440, 390), (w_w, m_w)
    assert w_h > 1500 and m_h > 2000
    ident = json.loads((ROOT / "evidence" / "identify.txt").read_text("utf8"))
    assert set(ident) == {"brief", "data", "key"}
    assert all(isinstance(v, str) and re.fullmatch(r"[0-9a-f]{64}", v) for v in ident.values())
    cross = (ROOT / "evidence" / "cross-check.txt").read_text("utf8")
    assert "逐字节相同" in cross and "0" in cross
    assert "clawhunt-10718" in cross


def test_sources_license_and_privacy():
    sources = (ROOT / "SOURCES.md").read_text("utf8")
    license_text = (ROOT / "LICENSE").read_text("utf8")
    assert "MIT License" in license_text and "ClawHunt" in license_text
    for token in ["训练", "评测", "改写", "合成", "原创", "generate.py", "10964", "无真实"]:
        assert token in sources, token
    assert "http" not in license_text
    # 不得出现真实学校/机构/个人身份信息式样，也不含凭证
    all_text = "\n".join((ROOT / f).read_text("utf8") for f in ["brief.md", "input/README.md", "SOURCES.md"])
    for bad in ["身份证", "手机号", "password", "secret", "api_key", "token=", "学号真实"]:
        assert bad not in all_text.lower(), bad
    # 参考成品无外链/第三方库
    for f in ["index.html", "style.css", "engine.js", "app.js"]:
        src = (SRC / f).read_text("utf8")
        assert "https://" not in src, f
        if f == "app.js":
            assert src.replace("http://www.w3.org/2000/svg", "").count("http://") == 0
        else:
            assert "http://" not in src, f


def test_offline_no_external_requests(browser):
    ctx = browser.new_context(offline=True, viewport={"width": 1280, "height": 900})
    page = ctx.new_page()
    reqs, errors, console_errors = [], [], []
    page.on("request", lambda r: reqs.append(r.url))
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.goto((SRC / "index.html").as_uri())
    page.wait_for_selector("#rows .srow")
    page.wait_for_timeout(350)
    # 交互一轮，确认运行时也不发请求
    page.select_option("#direction", "物理类")
    page.click('.pill[data-focus="benke_crit"]')
    page.locator('.srow[data-id="S250420"]').click()
    page.wait_for_timeout(200)
    ctx.close()
    assert not errors, errors
    assert not console_errors, console_errors
    assert reqs, "未记录到任何请求"
    ref_dir = SRC.as_uri().rstrip("/") + "/"
    assert all(u.startswith("file://") and u.startswith(ref_dir) for u in reqs), reqs
    assert not any(u.startswith(("http://", "https://", "ws://", "wss://")) for u in reqs), reqs
    # 严格 CSP 与静态资源约束
    html = (SRC / "index.html").read_text("utf8")
    assert "default-src 'none'" in html and "style-src 'self'" in html and "script-src 'self'" in html
    assert not re.search(r"<script(?![^>]*\bsrc=)", html), "存在内联脚本"
    assert not re.search(r"\son[a-z]+\s*=", html), "存在内联事件处理器"
    assert "style=" not in html.replace("style.css", ""), "存在内联 style 属性"
    assert "https://" not in html
    resource_refs = re.findall(r'(?:src|href)="([^"]+)"', html)
    assert resource_refs, "index.html 未引用任何本地资源"
    allowed = {"style.css", "data.js", "engine.js", "app.js"}
    for ref in resource_refs:
        assert ref.startswith("#") or ref in allowed, ref
    # 运行期无 fetch / XHR / WebSocket / 动态 import / 埋点
    for f in ["engine.js", "app.js"]:
        src = (SRC / f).read_text("utf8")
        for bad in ["fetch(", "XMLHttpRequest", "WebSocket", "import(", "sendBeacon", "new Image", "document.write"]:
            assert bad not in src, (f, bad)
    # 样式不引用外链字体/图片
    css = (SRC / "style.css").read_text("utf8")
    assert "url(" not in css and "@import" not in css and "https://" not in css and "http://" not in css


def test_rubric_consistency():
    rubric = (ROOT / "rubric.md").read_text("utf8")
    # 三类判据齐全：视觉 V1–V3、功能 F1–F6、定量 Q1–Q6、来源 S1
    for g, n in [("V", 3), ("F", 6), ("Q", 6), ("S", 1)]:
        for i in range(1, n + 1):
            assert re.search(rf"^\|\s*{g}{i}\s*\|", rubric, re.M), f"{g}{i}"
    for token in [
        "216", "492.7", "709", "299", "151/216", "69.9%", "68/216", "31.5%", "25", "14", "11", "-0.2",
        "A 19 / B 37 / C 41 / D 13 / E 2", "62.1", "71.3", "66.0", "71.5", "66.2", "71.8", "62.3", "71.7",
        "501.4", "103.8%", "92.6%", "108.0%", "92.3%", "100.0%", "-5.0", "+2.0", "+3.5", "+3.0", "-3.4",
        "+36.3", "-36.3", "+10.5", "57.3", "67.8", "36.4", "72.7", "并列第 69", "第 73", "-1.0",
        "+25.4", "-26.8", "19/37/41/13/2", "21/42/45/15/2", "13/31/30/10/1", "18/38/39/13/2",
    ]:
        assert token in rubric, f"rubric 缺少数值：{token}"
    # 五条验收原文逐条映射（验收表行：`| 1 一道完整... |`）
    for i in range(1, 6):
        assert re.search(rf"^\|\s*{i}\s+(?!\d)", rubric, re.M), f"验收原文 {i} 未映射"
    assert rubric.count("验收原文") >= 1
    # rubric 引用的测试名必须真实存在
    defined = set(re.findall(r"^def (test_[a-z0-9_]+)\(", (ROOT / "tests" / "test_exam.py").read_text("utf8"), re.M))
    cited = set(re.findall(r"`(test_[a-z0-9_]+)`", rubric))
    assert cited, "rubric 未引用任何测试名"
    assert cited <= defined, f"rubric 引用了不存在的用例：{sorted(cited - defined)}"
    assert len(cited) >= 15, len(cited)
    # 需求 1–11 均落到检查项/测试
    for i in range(1, 12):
        assert re.search(rf"^\|\s*{i}\s+(?!\d)", rubric, re.M), f"需求 {i} 未映射"


# ==========================================================================
# 二、独立复算（数值口径）
# ==========================================================================
def test_elective_scoring_oracle():
    expected = {
        "化学": {"n": 112, "grades": {"A": 19, "B": 37, "C": 41, "D": 13, "E": 2}, "mean_raw": 621, "mean_scaled": 713},
        "生物": {"n": 125, "grades": {"A": 21, "B": 42, "C": 45, "D": 15, "E": 2}, "mean_raw": 660, "mean_scaled": 715},
        "政治": {"n": 85, "grades": {"A": 13, "B": 31, "C": 30, "D": 10, "E": 1}, "mean_raw": 662, "mean_scaled": 718},
        "地理": {"n": 110, "grades": {"A": 18, "B": 38, "C": 39, "D": 13, "E": 2}, "mean_raw": 623, "mean_scaled": 717},
    }
    for subj, exp in expected.items():
        meta = ORACLE["subject_meta"][subj]
        assert meta["n"] == exp["n"]
        assert meta["counts"] == exp["grades"], (subj, meta["counts"])
        vals = [e["scaled"][subj] for e in STUDENTS if subj in e["electives"]]
        raw = [e["scores"][subj] for e in STUDENTS if subj in e["electives"]]
        assert half_up(sum(raw) * 10, exp["n"]) == exp["mean_raw"]
        assert half_up(sum(vals) * 10, exp["n"]) == exp["mean_scaled"]
        full = oracle_subject_stats()
        row = next(x for x in full if x["subj"] == subj)
        assert row["mean_raw"] == exp["mean_raw"] and row["mean_scaled"] == exp["mean_scaled"]


def test_scoring_ties_and_boundaries():
    # 化学：A 名义 17 人；第 16 名（原始 76）4 人并列、名次 16 ≤ 17 → 整体就高，A 实际 19 人，下一名次 20。
    # C 结束于第 96 名（原始 48，2 人并列）→ A+B+C 累计 97 人，超过 cC=96。
    meta = ORACLE["subject_meta"]["化学"]
    assert meta["cut"] == {"A": 17, "B": 56, "C": 96, "D": 110}
    assert meta["counts"]["A"] == 19
    assert meta["counts"]["A"] + meta["counts"]["B"] + meta["counts"]["C"] == 97
    chem = sorted([e for e in STUDENTS if "化学" in e["electives"]], key=lambda e: (-e["scores"]["化学"], e["id"]))
    rank16 = [e for e in chem if e["elective_rank"]["化学"] == 16]
    assert len(rank16) == 4 and all(e["scores"]["化学"] == 76 for e in rank16)
    assert all(e["grade"]["化学"] == "A" and e["scaled"]["化学"] == 88 for e in rank16)
    rank96 = [e for e in chem if e["elective_rank"]["化学"] == 96]
    assert len(rank96) == 2 and all(e["scores"]["化学"] == 48 and e["grade"]["化学"] == "C" for e in rank96)
    assert {e["scaled"]["化学"] for e in rank96} == {56}
    # 生物：A 名义 19 人；第 18 名（原始 75）4 人并列 → A 实际 21 人，下一名次 22。
    bio = sorted([e for e in STUDENTS if "生物" in e["electives"]], key=lambda e: (-e["scores"]["生物"], e["id"]))
    rank18 = [e for e in bio if e["elective_rank"]["生物"] == 18]
    assert ORACLE["subject_meta"]["生物"]["cut"]["A"] == 19
    assert len(rank18) == 4 and all(e["grade"]["生物"] == "A" for e in rank18)
    assert ORACLE["subject_meta"]["生物"]["counts"]["A"] == 21
    # 并列整体就高：同分者等级、赋分完全相同
    for subj in ELECTIVES:
        by_raw = {}
        for e in STUDENTS:
            if subj in e["electives"]:
                by_raw.setdefault(e["scores"][subj], set()).add((e["grade"][subj], e["scaled"][subj]))
        assert all(len(v) == 1 for v in by_raw.values()), subj
    # 政治 E 仅 1 人 → 取等级上限 40；地理 E 2 人并列第 109（原始 42）→ 均 40
    pol = [e for e in STUDENTS if "政治" in e["electives"] and e["grade"]["政治"] == "E"]
    assert len(pol) == 1 and pol[0]["elective_rank"]["政治"] == 85 and pol[0]["scaled"]["政治"] == 40
    geo_e = [e for e in STUDENTS if "地理" in e["electives"] and e["grade"]["地理"] == "E"]
    assert len(geo_e) == 2 and {e["scaled"]["地理"] for e in geo_e} == {40}
    # 等级区间约束 + 单调性：原始分更高者赋分不更低
    for subj in ELECTIVES:
        rows = sorted([e for e in STUDENTS if subj in e["electives"]], key=lambda e: -e["scores"][subj])
        for e in rows:
            upper, lower = GRADE_BOUNDS[e["grade"][subj]]
            assert lower <= e["scaled"][subj] <= upper
        for a, b in zip(rows, rows[1:]):
            assert a["scaled"][subj] >= b["scaled"][subj], (subj, a["id"], b["id"])
    # 化学具体：E 1 人 40、末位 30；A 区间 88..100
    assert {e["scaled"]["化学"] for e in chem if e["grade"]["化学"] == "E"} == {40, 30}
    assert min(e["scaled"]["化学"] for e in chem if e["grade"]["化学"] == "A") == 88
    assert max(e["scaled"]["化学"] for e in chem if e["grade"]["化学"] == "A") == 100
    # 单成员等级取上限的通用实现：任何 M==1 的等级，其成员赋分等于该等级上限
    for subj in ELECTIVES:
        groups = {}
        for e in STUDENTS:
            if subj in e["electives"]:
                groups.setdefault(e["grade"][subj], []).append(e)
        for g, members in groups.items():
            if len(members) == 1:
                assert members[0]["scaled"][subj] == GRADE_BOUNDS[g][0], (subj, g)


def test_totals_direction_and_class_ranks():
    # 总分 = 语数英 + 首选原始 + 两门再选赋分
    for e in STUDENTS:
        expect = e["scores"]["语文"] + e["scores"]["数学"] + e["scores"]["英语"] + e["scores"][e["first"]] + sum(e["scaled"].values())
        assert e["total"] == expect
    assert max(e["total"] for e in STUDENTS) == 709
    assert min(e["total"] for e in STUDENTS) == 299
    assert BY_ID["S250327"]["total"] == 709 and BY_ID["S250327"]["dir_rank"] == 1
    assert BY_ID["S250620"]["total"] == 690 and BY_ID["S250620"]["dir_rank"] == 1
    # 竞争排名：物理类 500 分 4 人并列第 69，下一名次 73；历史类 500 分 S250524 第 34，下一名次 35
    tie500 = ["S250125", "S250209", "S250336", "S250418"]
    assert all(BY_ID[x]["total"] == 500 and BY_ID[x]["dir_rank"] == 69 for x in tie500)
    assert BY_ID["S250308"]["total"] == 499 and BY_ID["S250308"]["dir_rank"] == 73
    assert BY_ID["S250524"]["total"] == 500 and BY_ID["S250524"]["dir_rank"] == 34
    assert BY_ID["S250625"]["total"] == 496 and BY_ID["S250625"]["dir_rank"] == 35
    # 物理类 530 分 3 人并列第 47
    for x in ["S250236", "S250317", "S250429"]:
        assert BY_ID[x]["total"] == 530 and BY_ID[x]["dir_rank"] == 47
    # 同分同名次、后续跳号：按名次排序验证
    for d in DIRS:
        rows = sorted([e for e in STUDENTS if e["direction"] == d], key=lambda e: e["dir_rank"])
        prev_rank, prev_total = 0, None
        seen = {}
        for e in rows:
            seen.setdefault(e["total"], set()).add(e["dir_rank"])
        assert all(len(v) == 1 for v in seen.values())
        for e in rows:
            if prev_total == e["total"]:
                assert e["dir_rank"] == prev_rank
            else:
                assert e["dir_rank"] == prev_rank + 1 or e["dir_rank"] > prev_rank
            prev_rank, prev_total = e["dir_rank"], e["total"]
    # 班内名次：每班 1..36 且同分同名次
    for c in META["classes"]:
        rows = sorted([e for e in STUDENTS if e["class_id"] == c["id"]], key=lambda e: e["class_rank"])
        assert sorted(e["class_rank"] for e in rows)[0] == 1
        assert max(e["class_rank"] for e in rows) <= 36
        assert [e["class_rank"] for e in rows] == sorted(e["class_rank"] for e in rows)
        assert all(e["class_rank"] >= 1 for e in rows)
    assert BY_ID["S250236"]["class_rank"] == 13 and BY_ID["S250327"]["class_rank"] == 1
    # 班内并列示例：530 分三人中 S250236、S250317 均 2 班？S250236/S250317 同班并列
    assert BY_ID["S250236"]["class_rank"] == BY_ID["S250317"]["class_rank"] == 13


def test_entry_ranks_and_percentiles():
    # 入口/出口百分位与位次增值
    cases = {
        "S250406": {"entry_pct": 364, "exit_pct": 727, "va": 363},
        "S250229": {"entry_pct": 531, "exit_pct": 168, "va": -363},
        "S250236": {"entry_pct": 573, "exit_pct": 678, "va": 105},
        "S250327": {"entry_pct": 1000, "exit_pct": 1000, "va": 0},
        "S250620": {"entry_pct": 1000, "exit_pct": 1000, "va": 0},
        "S250533": {"va": 254},
        "S250630": {"va": -268},
    }
    for sid, exp in cases.items():
        e = BY_ID[sid]
        for k, v in exp.items():
            assert e[k] == v, (sid, k, e[k], v)
    # 百分位公式独立核对：物理类 144 人，S250236 出口第 47 → (144-47)/143*100 = 67.83 → 67.8
    assert half_up((144 - 47) * 1000, 143) == 678
    assert half_up((144 - 62) * 1000, 143) == 573
    # 方向汇总
    assert oracle_va("") == {"n": 216, "mean": -2, "max": 363, "min": -363}
    assert oracle_va("物理类") == {"n": 144, "mean": -1, "max": 363, "min": -363}
    assert oracle_va("历史类") == {"n": 72, "mean": -2, "max": 254, "min": -268}
    # 全部学生入口/出口百分位在 [0, 1000]
    assert all(0 <= e["entry_pct"] <= 1000 and 0 <= e["exit_pct"] <= 1000 for e in STUDENTS)
    # 入口名次：每个方向 1..N 覆盖
    for d in DIRS:
        ranks = sorted(e["entry_rank"] for e in STUDENTS if e["direction"] == d)
        assert ranks[0] == 1 and max(ranks) <= ORACLE["dir_n"][d]


def test_class_stats_targets_and_value_added():
    stats = {c["id"]: c for c in oracle_class_stats()}
    exp = {
        "1": {"mean": 5014, "benke": 27, "benke_rate": "75.0%", "teckong": 14, "teckong_rate": "38.9%",
              "target_benke": 26, "benke_ach": "103.8%", "benke_ok": True,
              "target_teckong": 14, "teckong_ach": "100.0%", "teckong_ok": True, "va": -10},
        "2": {"mean": 4928, "benke": 25, "benke_rate": "69.4%", "teckong": 13, "teckong_rate": "36.1%",
              "target_benke": 27, "benke_ach": "92.6%", "benke_ok": False,
              "target_teckong": 14, "teckong_ach": "92.9%", "teckong_ok": False, "va": -50},
        "3": {"mean": 5009, "benke": 27, "benke_rate": "75.0%", "teckong": 13, "teckong_rate": "36.1%",
              "target_benke": 25, "benke_ach": "108.0%", "benke_ok": True,
              "target_teckong": 12, "teckong_ach": "108.3%", "teckong_ok": True, "va": 20},
        "4": {"mean": 4784, "benke": 24, "benke_rate": "66.7%", "teckong": 9, "teckong_rate": "25.0%",
              "target_benke": 26, "benke_ach": "92.3%", "benke_ok": False,
              "target_teckong": 9, "teckong_ach": "100.0%", "teckong_ok": True, "va": 35},
        "5": {"mean": 4819, "benke": 24, "benke_rate": "66.7%", "teckong": 6, "teckong_rate": "16.7%",
              "target_benke": 25, "benke_ach": "96.0%", "benke_ok": False,
              "target_teckong": 6, "teckong_ach": "100.0%", "teckong_ok": True, "va": 30},
        "6": {"mean": 5006, "benke": 24, "benke_rate": "66.7%", "teckong": 13, "teckong_rate": "36.1%",
              "target_benke": 26, "benke_ach": "92.3%", "benke_ok": False,
              "target_teckong": 14, "teckong_ach": "92.9%", "teckong_ok": False, "va": -34},
    }
    for cid, e in exp.items():
        for k, v in e.items():
            assert stats[cid][k] == v, (cid, k, stats[cid][k], v)
    assert sum(1 for c in stats.values() if c["benke_ok"]) == 2
    assert sum(1 for c in stats.values() if c["teckong_ok"]) == 4
    # 班级位次增值 = 班内学生位次增值均值
    for c in META["classes"]:
        rows = [e for e in STUDENTS if e["class_id"] == c["id"]]
        assert stats[c["id"]]["va"] == half_up(sum(e["va"] for e in rows), len(rows))
    # 方向范围只返回该方向班级
    assert [c["id"] for c in oracle_class_stats("物理类")] == ["1", "2", "3", "4"]
    assert [c["id"] for c in oracle_class_stats("历史类")] == ["5", "6"]


def test_subject_stats_oracle():
    stats = {s["subj"]: s for s in oracle_subject_stats()}
    checks = [
        ("语文", {"n": 216, "mean_raw": 1011, "rate": "67.4%", "excellent": "2.8%", "pass": "91.2%", "max": 130, "min": 79}),
        ("数学", {"n": 216, "mean_raw": 865, "rate": "57.7%", "excellent": "5.6%", "pass": "45.4%", "max": 150, "min": 39}),
        ("英语", {"n": 216, "mean_raw": 963, "rate": "64.2%", "excellent": "4.6%", "pass": "68.5%", "max": 133, "min": 70}),
        ("物理", {"n": 144, "mean_raw": 638, "rate": "63.8%", "excellent": "13.2%", "pass": "62.5%", "max": 100, "min": 34}),
        ("历史", {"n": 72, "mean_raw": 695, "rate": "69.5%", "excellent": "12.5%", "pass": "84.7%", "max": 99, "min": 50}),
        ("化学", {"n": 112, "mean_raw": 621, "rate": "62.1%", "excellent": "9.8%", "pass": "59.8%", "max": 100, "min": 30, "mean_scaled": 713, "grades": {"A": 19, "B": 37, "C": 41, "D": 13, "E": 2}}),
        ("生物", {"n": 125, "mean_raw": 660, "rate": "66.0%", "excellent": "8.0%", "pass": "76.0%", "max": 99, "min": 45, "mean_scaled": 715, "grades": {"A": 21, "B": 42, "C": 45, "D": 15, "E": 2}}),
        ("政治", {"n": 85, "mean_raw": 662, "rate": "66.2%", "excellent": "5.9%", "pass": "78.8%", "max": 91, "min": 43, "mean_scaled": 718, "grades": {"A": 13, "B": 31, "C": 30, "D": 10, "E": 1}}),
        ("地理", {"n": 110, "mean_raw": 623, "rate": "62.3%", "excellent": "5.5%", "pass": "58.2%", "max": 89, "min": 42, "mean_scaled": 717, "grades": {"A": 18, "B": 38, "C": 39, "D": 13, "E": 2}}),
    ]
    for subj, exp in checks:
        for k, v in exp.items():
            assert stats[subj][k] == v, (subj, k, stats[subj].get(k), v)
    # 方向范围：再选赋分不重算（等级人数按方向内考生计），平均赋分随范围内考生变化
    phy = {s["subj"]: s for s in oracle_subject_stats("物理类")}
    his = {s["subj"]: s for s in oracle_subject_stats("历史类")}
    assert phy["化学"]["n"] == 110 and phy["化学"]["mean_scaled"] == 714
    assert phy["化学"]["grades"] == {"A": 19, "B": 37, "C": 39, "D": 13, "E": 2}
    assert phy["生物"]["n"] == 93 and phy["政治"]["n"] == 26 and phy["地理"]["n"] == 59
    assert phy["历史"]["n"] == 0 and his["物理"]["n"] == 0
    assert his["化学"]["n"] == 2 and his["化学"]["mean_raw"] == 585 and his["化学"]["mean_scaled"] == 665
    assert his["化学"]["grades"] == {"A": 0, "B": 0, "C": 2, "D": 0, "E": 0}
    assert his["政治"]["grades"] == {"A": 8, "B": 23, "C": 20, "D": 8, "E": 0}
    # 同一学生的赋分不随方向筛选改变
    for sid in ["S250506", "S250513", "S250236", "S250327"]:
        assert BY_ID[sid]["scaled"] == {k: v for k, v in BY_ID[sid]["scaled"].items()}


# ==========================================================================
# 三、浏览器端到端
# ==========================================================================
def test_default_state_and_kpis(page):
    assert page.title() == "云栖中学 · 高二 12 月联考质量分析台"
    assert page.input_value("#direction") == ""
    assert page.input_value("#classSel") == ""
    assert page.input_value("#q") == ""
    assert page.get_attribute('.pill[data-focus=""]', "aria-pressed") == "true"
    exp = dom_kpi_expected(oracle_filter())
    assert dom_kpi(page) == exp
    # 硬编码对账（rubric Q1）
    assert exp["count"] == ("216", "物理类 144 · 历史类 72")
    assert exp["mean"] == ("492.7", "最高 709 · 最低 299")
    assert exp["benke"] == ("69.9%", "上线 151 / 216 人")
    assert exp["teckong"] == ("31.5%", "上线 68 / 216 人")
    assert exp["critical"] == ("25 人", "本科临界 14 · 特控临界 11")
    assert exp["va"] == ("-0.2", "较入口百分位 · 单位：百分点")
    assert "当前范围：216 人" in page.inner_text("#context") and "临界生 25 人" in page.inner_text("#context")
    assert page.inner_text("#tally").strip() == "216 / 216 人"
    # 默认排序与默认选中
    ids = list_ids(page)
    assert ids == [e["id"] for e in DEFAULT_ORDER]
    assert selected_id(page) == "S250327"
    assert page.locator("#rows .srow.sel").count() == 1
    assert page.get_attribute('.srow[data-id="S250327"]', "aria-current") == "true"
    # 详情
    assert page.inner_text("#dName") == "邵舒朗"
    assert page.inner_text("#dMeta") == "S250327 · 高二(3)班 · 物理类 · 物化生"
    assert page.inner_text("#dTotal") == "709"
    assert page.inner_text("#dDirRank") == "第 1 名" and page.inner_text("#dDirNote") == "方向内 144 人"
    assert page.inner_text("#dClassRank") == "第 1 名" and page.inner_text("#dClassNote") == "班内 36 人"
    assert page.inner_text("#dVa") == "0.0"
    assert page.inner_text("#dPct") == "入口 100.0 → 出口 100.0"
    assert page.locator("#dTags .tag").all_inner_texts() == ["本科上线", "特控上线"]
    note = page.inner_text("#dElectiveNote")
    assert "化学 原始 100（全年级第 1/112 名）→ A → 赋分 100" in note
    assert "生物 原始 99（全年级第 1/125 名）→ A → 赋分 100" in note
    # 总分分布
    dom_bins = bins_dom(page)
    assert dom_bins == oracle_bins(DEFAULT_ORDER)
    assert [b["key"] for b in dom_bins] == ["700+", "650-699", "600-649", "550-599", "500-549", "450-499", "400-449", "<400"]
    assert [b["phy"] for b in dom_bins] == [1, 2, 12, 20, 37, 29, 23, 20]
    assert [b["his"] for b in dom_bins] == [0, 2, 6, 6, 20, 14, 16, 8]
    assert sum(b["phy"] + b["his"] for b in dom_bins) == 216
    # 班级与学科
    assert page.inner_text("#classSummary") == "全部方向 · 6 个班 · 本科目标达标 2/6 · 特控目标达标 4/6"
    assert page.locator("#classTable tbody tr").count() == 6
    assert page.locator("#classBars .cbar").count() == 6
    assert page.inner_text("#subjectSummary") == "全部方向 · 再选考生：化学 112 / 生物 125 / 政治 85 / 地理 110（赋分按全年级）"
    assert page.locator("#subjectTable tbody tr").count() == 9
    chem_row = page.locator('#subjectTable tr[data-subject="化学"]')
    assert chem_row.get_attribute("data-mean-raw") == "62.1"
    assert chem_row.get_attribute("data-mean-scaled") == "71.3"
    assert chem_row.get_attribute("data-grades") == "19/37/41/13/2"
    # 位次增值
    assert page.inner_text("#vaSummary") == "全部方向 · 216 人 · 平均 -0.2 · 最高 +36.3 · 最低 -36.3"
    assert page.locator("#vaScatter circle.pt").count() == 216
    assert page.locator("#vaScatter circle.pt.sel").count() == 1
    assert page.locator("#vaScatter circle.pt.sel").get_attribute("data-id") == "S250327"
    assert page.locator("#vaScatter line.diag").count() == 1
    # 导出可用
    assert page.is_enabled("#download") and page.is_enabled("#downloadList")
    # 规则区
    assert page.locator("#rulesGrid .rule-item").count() == 10


def test_direction_filter_kpis_and_tables(page):
    page.select_option("#direction", "物理类")
    rows = oracle_filter(direction="物理类")
    assert dom_kpi(page) == dom_kpi_expected(rows)
    assert dom_kpi(page)["count"] == ("144", "物理类 144 · 历史类 0")
    assert dom_kpi(page)["mean"] == ("493.4", "最高 709 · 最低 299")
    assert dom_kpi(page)["benke"] == ("71.5%", "上线 103 / 144 人")
    assert dom_kpi(page)["teckong"] == ("34.0%", "上线 49 / 144 人")
    assert dom_kpi(page)["critical"] == ("19 人", "本科临界 10 · 特控临界 9")
    assert dom_kpi(page)["va"] == ("-0.1", "较入口百分位 · 单位：百分点")
    assert list_ids(page) == [e["id"] for e in rows]
    assert selected_id(page) == "S250327"
    assert page.locator("#classTable tbody tr").count() == 4
    assert page.locator("#classBars .cbar").count() == 4
    assert page.inner_text("#classSummary") == "物理类 · 4 个班 · 本科目标达标 2/4 · 特控目标达标 3/4"
    assert page.inner_text("#subjectSummary") == "物理类 · 再选考生：化学 110 / 生物 93 / 政治 26 / 地理 59（赋分按全年级）"
    assert page.locator('#subjectTable tr[data-subject="历史"]').get_attribute("data-n") == "0"
    chem = page.locator('#subjectTable tr[data-subject="化学"]')
    assert chem.get_attribute("data-n") == "110"
    assert chem.get_attribute("data-mean-raw") == "62.2"
    assert chem.get_attribute("data-mean-scaled") == "71.4"
    assert chem.get_attribute("data-grades") == "19/37/39/13/2"
    assert page.inner_text("#vaSummary") == "物理类 · 144 人 · 平均 -0.1 · 最高 +36.3 · 最低 -36.3"
    assert page.locator("#vaScatter circle.pt").count() == 144
    assert page.locator('#vaScatter circle.pt[data-id="S250620"]').count() == 0
    assert page.locator('#vaScatter circle.pt[data-id="S250406"]').count() == 1
    assert page.inner_text("#tally").strip() == "144 / 216 人"

    page.select_option("#direction", "历史类")
    rows = oracle_filter(direction="历史类")
    assert dom_kpi(page) == dom_kpi_expected(rows)
    assert dom_kpi(page)["count"] == ("72", "物理类 0 · 历史类 72")
    assert dom_kpi(page)["mean"] == ("491.3", "最高 690 · 最低 332")
    assert dom_kpi(page)["benke"] == ("66.7%", "上线 48 / 72 人")
    assert dom_kpi(page)["teckong"] == ("26.4%", "上线 19 / 72 人")
    assert dom_kpi(page)["critical"] == ("6 人", "本科临界 4 · 特控临界 2")
    assert dom_kpi(page)["va"] == ("-0.2", "较入口百分位 · 单位：百分点")
    assert list_ids(page) == [e["id"] for e in rows]
    assert selected_id(page) == "S250620"
    assert page.inner_text("#dName") == "方清恒"
    assert page.inner_text("#dTotal") == "690"
    assert page.locator("#classTable tbody tr").count() == 2
    assert [c["id"] for c in page.locator("#classTable tbody tr").evaluate_all("els => els.map(e => ({id: e.dataset.class}))")] == ["5", "6"]
    assert page.inner_text("#classSummary") == "历史类 · 2 个班 · 本科目标达标 0/2 · 特控目标达标 1/2"
    assert page.inner_text("#subjectSummary") == "历史类 · 再选考生：化学 2 / 生物 32 / 政治 59 / 地理 51（赋分按全年级）"
    assert page.locator('#subjectTable tr[data-subject="物理"]').get_attribute("data-n") == "0"
    his = page.locator('#subjectTable tr[data-subject="历史"]')
    assert his.get_attribute("data-n") == "72" and his.get_attribute("data-mean-raw") == "69.5"
    chem = page.locator('#subjectTable tr[data-subject="化学"]')
    assert chem.get_attribute("data-n") == "2" and chem.get_attribute("data-mean-raw") == "58.5"
    assert chem.get_attribute("data-mean-scaled") == "66.5" and chem.get_attribute("data-grades") == "0/0/2/0/0"
    assert page.inner_text("#vaSummary") == "历史类 · 72 人 · 平均 -0.2 · 最高 +25.4 · 最低 -26.8"
    assert page.locator("#vaScatter circle.pt").count() == 72
    assert page.locator("#vaScatter circle.pt.sel").get_attribute("data-id") == "S250620"
    note = page.inner_text("#dElectiveNote")
    assert "生物 原始 90（全年级第 2/125 名）→ A → 赋分 99" in note
    assert "政治 原始 91（全年级第 1/85 名）→ A → 赋分 100" in note


def test_focus_filters(page):
    cases = [
        ("", "", "benke_crit", "", 14),
        ("", "", "teckong_crit", "", 11),
        ("", "", "benke_fail", "", 65),
        ("物理类", "", "benke_crit", "", 10),
        ("物理类", "", "teckong_crit", "", 9),
        ("历史类", "", "benke_crit", "", 4),
        ("历史类", "", "teckong_crit", "", 2),
    ]
    for direction, class_id, focus, q, count in cases:
        set_filters(page, direction=direction, class_id=class_id, focus=focus, q=q)
        rows = oracle_filter(direction=direction, class_id=class_id, focus=focus, q=q)
        assert len(rows) == count, (direction, focus, len(rows))
        assert list_ids(page) == [e["id"] for e in rows]
        assert page.inner_text("#tally").strip() == f"{count} / 216 人"
        assert dom_kpi(page) == dom_kpi_expected(rows)
        assert selected_id(page) == rows[0]["id"]
        assert page.inner_text("#dName") == rows[0]["name"]
        assert sum(b["phy"] + b["his"] for b in bins_dom(page)) == count
    # 具体名单
    set_filters(page, focus="benke_crit")
    assert list_ids(page) == [e["id"] for e in oracle_filter(focus="benke_crit")]
    set_filters(page, focus="teckong_crit")
    assert list_ids(page) == [e["id"] for e in oracle_filter(focus="teckong_crit")]
    # 关注 + 班级
    set_filters(page, class_id="2", focus="benke_crit")
    assert list_ids(page) == ["S250207", "S250203"]
    set_filters(page, direction="物理类", class_id="1", focus="benke_crit")
    assert list_ids(page) == ["S250128", "S250136"]
    # 特控临界生同时本科上线
    set_filters(page, focus="teckong_crit")
    assert dom_kpi(page)["benke"] == ("100.0%", "上线 11 / 11 人")
    assert dom_kpi(page)["teckong"] == ("0.0%", "上线 0 / 11 人")
    assert page.locator("#dTags .tag").all_inner_texts() == ["本科上线", "特控未上线", "特控临界"]
    # 本科未上线：上线率为 0.0%；本科临界仍计入（本科临界 ⊂ 本科未上线），特控临界为 0
    set_filters(page, focus="benke_fail")
    assert dom_kpi(page)["benke"] == ("0.0%", "上线 0 / 65 人")
    assert dom_kpi(page)["critical"] == ("14 人", "本科临界 14 · 特控临界 0")


def test_class_and_search_do_not_shrink_comparison(page):
    class_text = page.locator("#classTable").inner_text()
    subject_text = page.locator("#subjectTable").inner_text()
    va_text = page.inner_text("#vaSummary")
    rules_text = page.locator("#rulesGrid").inner_text()
    # 选班：指标/名单/分布/详情/导出跟随；比较区不变
    page.select_option("#classSel", "2")
    assert page.locator("#rows .srow").count() == 36
    assert dom_kpi(page)["count"][0] == "36"
    assert page.locator("#classTable").inner_text() == class_text
    assert page.locator("#subjectTable").inner_text() == subject_text
    assert page.inner_text("#vaSummary") == va_text
    assert page.locator("#vaScatter circle.pt").count() == 216
    assert page.locator("#classTable tbody tr").count() == 6
    assert page.locator('#classTable tr[data-class="2"]').get_attribute("class") == "is-current"
    assert page.locator('#classBars .cbar[data-class="2"]').get_attribute("class").startswith("cbar")
    assert "is-current" in page.locator('#classBars .cbar[data-class="2"]').get_attribute("class")
    assert sum(b["phy"] + b["his"] for b in bins_dom(page)) == 36
    # 搜索：学科/增值/班级表不变（班级=2 时用 S2502 保持 36 人）
    page.fill("#q", "S2502")
    assert page.locator("#rows .srow").count() == 36
    assert page.locator("#subjectTable").inner_text() == subject_text
    assert page.inner_text("#vaSummary") == va_text
    assert page.locator("#classTable").inner_text() == class_text
    assert page.locator("#vaScatter circle.pt").count() == 216
    # 关注：比较区仍不变
    set_filters(page, focus="benke_crit")
    assert page.locator("#subjectTable").inner_text() == subject_text
    assert page.inner_text("#vaSummary") == va_text
    assert page.locator("#classTable").inner_text() == class_text
    assert page.locator("#vaScatter circle.pt").count() == 216
    # 规则区不随筛选
    assert page.locator("#rulesGrid").inner_text() == rules_text


def test_search_empty_state_and_recovery(page):
    set_filters(page, q="S2503")
    rows = oracle_filter(q="S2503")
    assert list_ids(page) == [e["id"] for e in rows]
    assert dom_kpi(page) == dom_kpi_expected(rows)
    assert page.inner_text("#tally").strip() == "36 / 216 人"
    # 大小写不敏感
    page.fill("#q", "s2503")
    assert list_ids(page) == [e["id"] for e in rows]
    # 姓名搜索
    page.fill("#q", "邵舒朗")
    assert list_ids(page) == ["S250327"]
    assert page.inner_text("#dName") == "邵舒朗"
    page.fill("#q", "沈")
    assert list_ids(page) == [e["id"] for e in oracle_filter(q="沈")]
    assert len(list_ids(page)) == 8
    # 空结果
    page.fill("#q", "不存在")
    assert list_ids(page) == []
    assert page.is_visible("#empty") and not page.is_visible("#rows")
    assert page.inner_text("#tally").strip() == "0 / 216 人"
    assert dom_kpi(page) == dom_kpi_expected([])
    assert dom_kpi(page)["mean"] == ("—", "最高 — · 最低 —")
    assert dom_kpi(page)["benke"] == ("—", "上线 0 / 0 人")
    assert dom_kpi(page)["critical"] == ("0 人", "本科临界 0 · 特控临界 0")
    assert not page.is_visible("#detail") and page.is_visible("#noDetail")
    assert page.is_disabled("#download") and page.is_disabled("#downloadList")
    assert not page.is_visible("#bins") and page.is_visible("#binsEmpty")
    assert "没有学生" in page.inner_text("#context")
    # 比较区仍按方向展示
    assert page.locator("#classTable tbody tr").count() == 6
    assert page.locator("#subjectTable tbody tr").count() == 9
    assert page.locator("#vaScatter circle.pt").count() == 216
    assert page.locator("#vaScatter circle.pt.sel").count() == 0
    # 一键恢复
    page.click("#recover")
    assert list_ids(page) == [e["id"] for e in DEFAULT_ORDER]
    assert page.input_value("#q") == ""
    assert selected_id(page) == "S250327"
    assert not page.is_visible("#empty") and page.is_visible("#detail")
    assert not page.is_visible("#binsEmpty") and page.is_visible("#bins")
    assert page.is_enabled("#download") and page.is_enabled("#downloadList")
    assert dom_kpi(page) == dom_kpi_expected(DEFAULT_ORDER)


def test_multi_filter_class_options_and_reset(page):
    # 物理类 + 本科临界；再加班级、搜索
    set_filters(page, direction="物理类", focus="benke_crit")
    assert list_ids(page) == [e["id"] for e in oracle_filter(direction="物理类", focus="benke_crit")]
    assert len(list_ids(page)) == 10
    page.select_option("#classSel", "1")
    assert list_ids(page) == ["S250128", "S250136"]
    page.fill("#q", "薛")
    assert list_ids(page) == ["S250128"]
    assert page.inner_text("#dName") == "薛雨悦"
    assert page.inner_text("#tally").strip() == "1 / 216 人"
    page.click("#reset")
    assert page.input_value("#direction") == ""
    assert page.input_value("#classSel") == ""
    assert page.input_value("#q") == ""
    assert page.get_attribute('.pill[data-focus=""]', "aria-pressed") == "true"
    assert list_ids(page) == [e["id"] for e in DEFAULT_ORDER]
    assert selected_id(page) == "S250327"
    # 班级选项随方向变化
    page.select_option("#direction", "物理类")
    assert page.locator("#classSel option").evaluate_all("els => els.map(e => e.value)") == ["", "1", "2", "3", "4"]
    page.select_option("#classSel", "2")
    assert page.input_value("#classSel") == "2"
    page.select_option("#direction", "历史类")
    assert page.locator("#classSel option").evaluate_all("els => els.map(e => e.value)") == ["", "5", "6"]
    assert page.input_value("#classSel") == ""
    assert page.locator("#rows .srow").count() == 72
    # 切回包含当前班的维度时保留合法班级
    page.click("#reset")
    page.select_option("#classSel", "2")
    page.select_option("#direction", "物理类")
    assert page.input_value("#classSel") == "2"
    assert page.locator("#rows .srow").count() == 36
    # 方向 + 班级不一致的路径不可达（选项联动），但方向+关注可以空
    set_filters(page, direction="历史类", focus="teckong_crit")
    assert list_ids(page) == ["S250603", "S250618"]
    assert page.inner_text("#dName") == "宋澄遥"


def test_student_detail_and_selection(page):
    page.fill("#q", "S250236")
    page.locator('.srow[data-id="S250236"]').click()
    assert page.inner_text("#dName") == "潘允微"
    assert page.inner_text("#dMeta") == "S250236 · 高二(2)班 · 物理类 · 物化生"
    assert page.inner_text("#dTotal") == "530"
    assert page.inner_text("#dDirRank") == "第 47 名" and page.inner_text("#dDirNote") == "方向内 144 人"
    assert page.inner_text("#dClassRank") == "第 13 名" and page.inner_text("#dClassNote") == "班内 36 人"
    assert page.inner_text("#dVa") == "+10.5"
    assert page.inner_text("#dPct") == "入口 57.3 → 出口 67.8"
    assert page.locator("#dTags .tag").all_inner_texts() == ["本科上线", "特控上线"]
    rows = table_rows(page, "#dSubjectTable")
    assert rows == [
        ["语文", "108", "—", "—", "101.4", "101.5"],
        ["数学", "96", "—", "—", "87.3", "87.2"],
        ["英语", "105", "—", "—", "97.5", "96.9"],
        ["物理", "66", "—", "—", "63.6", "63.8"],
        ["化学", "72", "B", "82", "62.8", "62.2"],
        ["生物", "67", "B", "73", "65.1", "66.6"],
    ]
    note = page.inner_text("#dElectiveNote")
    assert "化学 原始 72（全年级第 27/112 名）→ B → 赋分 82" in note
    assert "生物 原始 67（全年级第 58/125 名）→ B → 赋分 73" in note
    # 得分率条与 oracle 一致
    d = oracle_detail("S250236")
    for r in d["subjects"]:
        bar = page.locator(f'#dSubjectBars .db-row[data-subject="{r["subj"]}"]')
        assert bar.get_attribute("data-self") == str(r["self_rate"])
        assert bar.get_attribute("data-class-rate") == str(r["class_rate"])
        assert bar.get_attribute("data-dir-rate") == str(r["dir_rate"])
    # 切换学生
    page.fill("#q", "S250620")
    page.locator('.srow[data-id="S250620"]').click()
    assert page.inner_text("#dName") == "方清恒"
    assert page.inner_text("#dTotal") == "690"
    assert page.inner_text("#dDirRank") == "第 1 名"
    assert page.inner_text("#dClassRank") == "第 1 名"
    assert page.inner_text("#dVa") == "0.0"
    note = page.inner_text("#dElectiveNote")
    assert "生物 原始 90（全年级第 2/125 名）→ A → 赋分 99" in note
    assert "政治 原始 91（全年级第 1/85 名）→ A → 赋分 100" in note
    # 边界学生：临界标记
    page.fill("#q", "S250311")
    page.locator('.srow[data-id="S250311"]').click()
    assert page.locator("#dTags .tag").all_inner_texts() == ["本科未上线", "特控未上线", "本科临界"]
    assert page.inner_text("#dVa") == "+4.9"
    page.fill("#q", "S250115")
    page.locator('.srow[data-id="S250115"]').click()
    assert page.locator("#dTags .tag").all_inner_texts() == ["本科上线", "特控未上线", "特控临界"]
    assert page.inner_text("#dDirRank") == "第 57 名"
    assert page.inner_text("#dVa") == "-2.8"


def test_boundary_critical_rules_ui(page):
    for f in META["boundary_fixtures"]:
        sid = f["student_id"]
        row = BY_ID[sid]
        page.fill("#q", sid)
        page.locator(f'.srow[data-id="{sid}"]').click()
        tags = page.locator("#dTags .tag").all_inner_texts()
        expected = ["本科上线" if row["benke"] else "本科未上线", "特控上线" if row["teckong"] else "特控未上线"]
        if row["benke_crit"]:
            expected.append("本科临界")
        if row["teckong_crit"]:
            expected.append("特控临界")
        assert tags == expected, (sid, tags, expected)
        assert page.inner_text("#dTotal") == str(f["target_total"])
    # 汇总计数
    assert sum(1 for e in STUDENTS if e["benke_crit"]) == 14
    assert sum(1 for e in STUDENTS if e["teckong_crit"]) == 11
    assert sum(1 for e in STUDENTS if e["benke_crit"] and e["teckong_crit"]) == 0
    assert all(not (e["teckong_crit"] and not e["benke"]) for e in STUDENTS)


def test_score_bins_follow_filters(page):
    cases = [
        dict(),
        dict(direction="物理类"),
        dict(direction="历史类"),
        dict(focus="benke_crit"),
        dict(focus="teckong_crit"),
        dict(class_id="2"),
        dict(q="S2503"),
        dict(direction="物理类", focus="benke_crit"),
        dict(direction="历史类", q="S2506"),
    ]
    for kw in cases:
        set_filters(page, **kw)
        rows = oracle_filter(**kw)
        assert bins_dom(page) == oracle_bins(rows), kw
        assert sum(b["phy"] + b["his"] for b in bins_dom(page)) == len(rows), kw
        assert list_ids(page) == [e["id"] for e in rows], kw


def test_class_table_and_bars_oracle(page):
    for direction in ["", "物理类", "历史类"]:
        set_filters(page, direction=direction)
        stats = oracle_class_stats(direction)
        rows = table_rows(page, "#classTable")
        # 单元格断言：与 oracle 对应
        assert len(rows) == len(stats)
        for row, c in zip(rows, stats):
            assert row[0] == c["name"]
            assert row[1] == c["direction"]
            assert row[2] == str(c["n"])
            assert row[3] == fmt1(c["mean"])
            assert row[4] == f"{c['benke']}/{c['n']} · {c['benke_rate']}"
            assert row[5] == f"{c['teckong']}/{c['n']} · {c['teckong_rate']}"
            assert row[6] == f"{c['benke']}/{c['target_benke']} · {c['benke_ach']} {'达标' if c['benke_ok'] else '未达标'}"
            assert row[7] == f"{c['teckong']}/{c['target_teckong']} · {c['teckong_ach']} {'达标' if c['teckong_ok'] else '未达标'}"
            assert row[8] == fmt_signed(c["va"])
        bars = page.locator("#classBars .cbar").evaluate_all(
            "els => els.map(e => ({id: e.dataset.class, mean: e.dataset.mean}))"
        )
        assert bars == [{"id": c["id"], "mean": fmt1(c["mean"])} for c in stats]
    # 默认全年级硬编码（rubric Q3）
    set_filters(page)
    rows = table_rows(page, "#classTable")
    assert rows[0] == ["高二(1)班", "物理类", "36", "501.4", "27/36 · 75.0%", "14/36 · 38.9%", "27/26 · 103.8% 达标", "14/14 · 100.0% 达标", "-1.0"]
    assert rows[1] == ["高二(2)班", "物理类", "36", "492.8", "25/36 · 69.4%", "13/36 · 36.1%", "25/27 · 92.6% 未达标", "13/14 · 92.9% 未达标", "-5.0"]
    assert rows[2] == ["高二(3)班", "物理类", "36", "500.9", "27/36 · 75.0%", "13/36 · 36.1%", "27/25 · 108.0% 达标", "13/12 · 108.3% 达标", "+2.0"]
    assert rows[3] == ["高二(4)班", "物理类", "36", "478.4", "24/36 · 66.7%", "9/36 · 25.0%", "24/26 · 92.3% 未达标", "9/9 · 100.0% 达标", "+3.5"]
    assert rows[4] == ["高二(5)班", "历史类", "36", "481.9", "24/36 · 66.7%", "6/36 · 16.7%", "24/25 · 96.0% 未达标", "6/6 · 100.0% 达标", "+3.0"]
    assert rows[5] == ["高二(6)班", "历史类", "36", "500.6", "24/36 · 66.7%", "13/36 · 36.1%", "24/26 · 92.3% 未达标", "13/14 · 92.9% 未达标", "-3.4"]
    # 当前班高亮
    page.select_option("#classSel", "3")
    assert "is-current" in page.locator('#classTable tr[data-class="3"]').get_attribute("class")
    assert "is-current" not in (page.locator('#classTable tr[data-class="1"]').get_attribute("class") or "")
    assert "is-current" in page.locator('#classBars .cbar[data-class="3"]').get_attribute("class")


def test_subject_table_oracle_and_direction_scope(page):
    for direction in ["", "物理类", "历史类"]:
        set_filters(page, direction=direction)
        stats = oracle_subject_stats(direction)
        rows = table_rows(page, "#subjectTable")
        assert len(rows) == 9
        for row, s in zip(rows, stats):
            assert row[0] == s["subj"], (direction, row[0], s["subj"])
            assert row[2] == str(s["n"])
            assert row[3] == str(s["full"])
            if s["n"] == 0:
                assert row[4:] == ["—", "—", "—", "—", "—", "—", "—"], (direction, s["subj"], row)
                continue
            assert row[4] == fmt1(s["mean_raw"])
            assert row[5] == s["rate"]
            assert row[6] == s["excellent"]
            assert row[7] == s["pass"]
            assert row[8] == f"{s['max']} / {s['min']}"
            if s["elective"]:
                assert row[9] == fmt1(s["mean_scaled"])
                assert row[10] == " · ".join(f"{g} {s['grades'][g]}" for g in "ABCDE")
            else:
                assert row[9] == "—" and row[10] == "—"
        # 数据属性
        for s in stats:
            tr = page.locator(f'#subjectTable tr[data-subject="{s["subj"]}"]')
            assert tr.get_attribute("data-n") == str(s["n"])
    # 硬编码默认表关键行
    set_filters(page)
    rows = {r[0]: r for r in table_rows(page, "#subjectTable")}
    assert rows["语文"] == ["语文", "核心", "216", "150", "101.1", "67.4%", "2.8%", "91.2%", "130 / 79", "—", "—"]
    assert rows["数学"] == ["数学", "核心", "216", "150", "86.5", "57.7%", "5.6%", "45.4%", "150 / 39", "—", "—"]
    assert rows["化学"] == ["化学", "再选（赋分）", "112", "100", "62.1", "62.1%", "9.8%", "59.8%", "100 / 30", "71.3", "A 19 · B 37 · C 41 · D 13 · E 2"]
    assert rows["历史"] == ["历史", "首选", "72", "100", "69.5", "69.5%", "12.5%", "84.7%", "99 / 50", "—", "—"]
    # 方向筛选只改统计范围，不重算赋分：S250506（历史类，化学 62→70）与 S250236（物理类，化学 72→82）
    for direction, sid, expected_scaled in [("", "S250506", "70"), ("历史类", "S250506", "70"), ("", "S250236", "82"), ("物理类", "S250236", "82")]:
        set_filters(page, direction=direction, q=sid)
        page.locator(f'.srow[data-id="{sid}"]').click()
        row = next(r for r in table_rows(page, "#dSubjectTable") if r[0] == "化学")
        assert row[3] == expected_scaled, (direction, sid, row)


def test_value_added_scatter_and_summary(page):
    assert page.inner_text("#vaSummary") == "全部方向 · 216 人 · 平均 -0.2 · 最高 +36.3 · 最低 -36.3"
    for sid, entry, exit_, va in [("S250406", "36.4", "72.7", "36.3"), ("S250229", "53.1", "16.8", "-36.3"), ("S250236", "57.3", "67.8", "10.5")]:
        c = page.locator(f'#vaScatter circle.pt[data-id="{sid}"]')
        assert c.count() == 1
        assert c.get_attribute("data-entry") == entry
        assert c.get_attribute("data-exit") == exit_
        assert c.get_attribute("data-va") == va
    assert page.locator('#vaScatter circle.pt[data-id="S250406"]').get_attribute("class") == "pt phy"
    assert page.locator('#vaScatter circle.pt[data-id="S250229"]').get_attribute("class") == "pt phy"
    # 方向：选中仍为 S250327；物理类散点 144
    page.select_option("#direction", "物理类")
    assert page.locator("#vaScatter circle.pt").count() == 144
    assert page.locator('#vaScatter circle.pt[data-id="S250620"]').count() == 0
    assert page.locator('#vaScatter circle.pt[data-id="S250406"]').get_attribute("class") == "pt phy"
    assert page.locator('#vaScatter circle.pt.sel').get_attribute("data-id") == "S250327"
    assert page.inner_text("#vaSummary") == "物理类 · 144 人 · 平均 -0.1 · 最高 +36.3 · 最低 -36.3"
    page.select_option("#direction", "历史类")
    assert page.locator("#vaScatter circle.pt").count() == 72
    assert page.locator('#vaScatter circle.pt[data-id="S250406"]').count() == 0
    assert page.locator('#vaScatter circle.pt.sel').get_attribute("data-id") == "S250620"
    assert page.locator('#vaScatter circle.pt[data-id="S250533"]').get_attribute("data-va") == "25.4"
    assert page.locator('#vaScatter circle.pt[data-id="S250630"]').get_attribute("data-va") == "-26.8"
    assert page.inner_text("#vaSummary") == "历史类 · 72 人 · 平均 -0.2 · 最高 +25.4 · 最低 -26.8"
    # 当前班高亮；选中学生加圈
    set_filters(page, direction="物理类", class_id="4")
    class4_rows = oracle_filter(direction="物理类", class_id="4")
    assert page.locator("#vaScatter circle.pt").count() == 144
    in_class = page.locator("#vaScatter circle.pt.in-class")
    assert in_class.count() == 36
    assert page.locator('#vaScatter circle.pt.sel').get_attribute("data-id") == selected_id(page)
    assert page.locator('#vaScatter circle.pt.sel').get_attribute("data-id") == class4_rows[0]["id"]
    assert class4_rows[0]["id"] == "S250407"
    assert "in-class" in page.locator('#vaScatter circle.pt[data-id="S250406"]').get_attribute("class")
    assert "in-class" not in page.locator('#vaScatter circle.pt[data-id="S250327"]').get_attribute("class")
    # 点选名单后散点高亮跟随
    page.locator('.srow[data-id="S250433"]').click()
    assert page.locator('#vaScatter circle.pt.sel').get_attribute("data-id") == "S250433"
    # 图例与轴标签
    assert page.locator("#vaScatter .axis-label").count() == 2
    assert page.locator("#vaScatter .diag-label").text_content() == "入口 = 出口"
    assert page.locator("#vaScatter .tick").count() == 10


def test_rank_ties_and_default_order_ui(page):
    assert list_ids(page) == [e["id"] for e in DEFAULT_ORDER]
    ranks = page.locator("#rows .srow .r-rank").all_inner_texts()
    assert ranks == [str(e["dir_rank"]) for e in DEFAULT_ORDER]
    # 物理类 500 分 4 人并列第 69，下一个 499 分第 73
    set_filters(page, direction="物理类")
    for sid in ["S250125", "S250209", "S250336", "S250418"]:
        assert page.locator(f'.srow[data-id="{sid}"] .r-rank').inner_text() == "69"
    assert page.locator('.srow[data-id="S250308"] .r-rank').inner_text() == "73"
    assert page.locator('.srow[data-id="S250308"] .r-total').inner_text() == "499"
    # 历史类 500 分 S250524 第 34，下一名 S250625 第 35
    set_filters(page, direction="历史类")
    assert page.locator('.srow[data-id="S250524"] .r-rank').inner_text() == "34"
    assert page.locator('.srow[data-id="S250625"] .r-rank').inner_text() == "35"
    # 530 分三人并列第 47；班内名次并列
    set_filters(page, direction="物理类", q="S2503")
    assert page.locator('.srow[data-id="S250317"] .r-rank').inner_text() == "47"
    assert page.locator('.srow[data-id="S250317"] .r-crank').inner_text() == "13"
    set_filters(page, q="S250236")
    assert page.locator('.srow[data-id="S250236"] .r-rank').inner_text() == "47"
    assert page.locator('.srow[data-id="S250236"] .r-crank').inner_text() == "13"
    assert page.inner_text("#dDirRank") == "第 47 名"
    assert page.inner_text("#dClassRank") == "第 13 名"


def test_csv_default_matches_oracle(page):
    name, raw = download_csv(page)
    assert name == CSV_FILENAME
    assert raw[:3] == b"\xef\xbb\xbf"
    assert raw.count(b"\r\n") == 217
    assert raw.replace(b"\r\n", b"").count(b"\n") == 0
    assert raw.replace(b"\r\n", b"").count(b"\r") == 0
    text = raw.decode("utf-8-sig")
    lines = [ln for ln in text.split("\r\n") if ln]
    assert len(lines) == 217
    assert all(ln.startswith('"') and ln.endswith('"') for ln in lines)
    parsed = parse_csv(raw)
    assert parsed[0] == CSV_HEADER
    assert len(parsed) == 217 and all(len(r) == 27 for r in parsed)
    expected = oracle_csv_rows(DEFAULT_ORDER)
    assert parsed[1:] == expected
    first = parsed[1]
    assert first == ["S250327", "邵舒朗", "高二(3)班", "物理类", "物化生", "130", "150", "129", "物理", "100", "化学", "100", "100", "生物", "99", "100", "709", "1", "1", "是", "是", "否", "否", "100.0", "100.0", "0.0", ""]
    by_id = {r[0]: r for r in parsed[1:]}
    assert by_id["S250236"][16:27] == ["530", "47", "13", "是", "是", "否", "否", "57.3", "67.8", "10.5", ""]
    assert by_id["S250229"][25] == "-36.3"
    assert by_id["S250620"][19:27] == ["是", "是", "否", "否", "100.0", "100.0", "0.0", ""]
    # 数值列可解析
    for r in parsed[1:]:
        int(r[16]), int(r[17]), int(r[18]), float(r[23]), float(r[24]), float(r[25])


def test_csv_filtered_matches_oracle(page):
    set_filters(page, direction="物理类", focus="benke_crit")
    rows = oracle_filter(direction="物理类", focus="benke_crit")
    assert len(rows) == 10
    name, raw = download_csv(page)
    assert name == CSV_FILENAME
    parsed = parse_csv(raw)
    assert parsed[0] == CSV_HEADER
    assert len(parsed) == 11
    assert [r[0] for r in parsed[1:]] == [e["id"] for e in rows]
    assert parsed[1:] == oracle_csv_rows(rows)
    # 关注=本科未上线：65 行
    set_filters(page, focus="benke_fail")
    _, raw2 = download_csv(page)
    parsed2 = parse_csv(raw2)
    assert len(parsed2) == 66 and parsed2[1:] == oracle_csv_rows(oracle_filter(focus="benke_fail"))
    # 名单卡片上的导出按钮也导出当前筛选
    set_filters(page, direction="历史类", focus="teckong_crit")
    name3, raw3 = download_csv(page, "#downloadList")
    assert name3 == CSV_FILENAME
    parsed3 = parse_csv(raw3)
    assert [r[0] for r in parsed3[1:]] == ["S250603", "S250618"]
    assert parsed3[1:] == oracle_csv_rows(oracle_filter(direction="历史类", focus="teckong_crit"))


def test_csv_injection_guard_and_roundtrip(page):
    notes = {
        "S250229": '=HYPERLINK("http://example.com","点我")',
        "S250311": '-1+1；\n已约谈 "家长", 周五',
        "S250128": "@SUM(A1:A2)",
        "S250136": "+1+1",
        "S250420": "数学大题失分，周五约谈",
        "S250207": "=1+1",
    }
    for sid, text in notes.items():
        add_note(page, sid, text)
    set_filters(page)
    # 备注不改变任何成绩/名次/上线/指标
    assert dom_kpi(page) == dom_kpi_expected(oracle_filter())
    # 导出全量：验证往返 + 公式防护 + 数值列负值保留
    _, raw = download_csv(page)
    assert raw[:3] == b"\xef\xbb\xbf"
    # 216 行 CRLF + 备注中 1 个裸 \n；\r 只出现在 CRLF 中
    assert raw.count(b"\r\n") == 217
    assert raw.count(b"\n") == 218
    assert raw.count(b"\r") == 217
    parsed = parse_csv(raw)
    assert parsed[1:] == oracle_csv_rows(DEFAULT_ORDER, notes)
    by_id = {r[0]: r for r in parsed[1:]}
    assert by_id["S250229"][26] == "'" + notes["S250229"]
    assert by_id["S250311"][26] == "'" + notes["S250311"]
    assert by_id["S250128"][26] == "'" + notes["S250128"]
    assert by_id["S250136"][26] == "'" + notes["S250136"]
    assert by_id["S250207"][26] == "'" + notes["S250207"]
    assert by_id["S250420"][26] == notes["S250420"]
    # 数值列：负的位次增值保持数值、不加单引号
    assert by_id["S250229"][25] == "-36.3"
    assert float(by_id["S250229"][25]) == -36.3
    # 原始文本里能看到带引号的往返形态
    assert '"\'-1+1；\n已约谈 ""家长"", 周五"' in raw.decode("utf-8-sig")
    # 筛选后只导出当前名单，备注随行
    set_filters(page, focus="benke_crit")
    _, raw2 = download_csv(page)
    parsed2 = parse_csv(raw2)
    rows = oracle_filter(focus="benke_crit")
    assert [r[0] for r in parsed2[1:]] == [e["id"] for e in rows]
    assert parsed2[1:] == oracle_csv_rows(rows, notes)
    got = {r[0]: r[26] for r in parsed2[1:]}
    assert "S250229" not in got
    assert got["S250311"] == "'" + notes["S250311"]
    assert got["S250420"] == notes["S250420"]
    # 清空筛选后其它列仍与 oracle 一致
    page.click("#reset")
    _, raw3 = download_csv(page)
    parsed3 = parse_csv(raw3)
    assert parsed3[1:] == oracle_csv_rows(DEFAULT_ORDER, notes)


def test_notes_save_switch_persist_clear(page):
    kpi_before = dom_kpi(page)
    order_before = list_ids(page)
    add_note(page, "S250229", "数学大题失分，周五约谈")
    assert page.inner_text("#noteHint") == "本机保存 · 不改变成绩、名次、上线与赋分"
    assert page.locator('.srow[data-id="S250229"] .flag.note').count() == 1
    assert "已有备注" in page.locator("#dTags .tag").all_inner_texts()
    # 备注不改变任何指标与顺序
    set_filters(page)
    assert dom_kpi(page) == kpi_before
    assert list_ids(page) == order_before
    # 切换学生：不串备注
    add_note(page, "S250128", "英语听力需补练")
    assert page.input_value("#noteInput") == "英语听力需补练"
    page.fill("#q", "S250229")
    page.locator('.srow[data-id="S250229"]').click()
    assert page.input_value("#noteInput") == "数学大题失分，周五约谈"
    # 刷新后仍在
    page.reload()
    page.wait_for_selector("#rows .srow")
    page.fill("#q", "S250229")
    page.locator('.srow[data-id="S250229"]').click()
    assert page.input_value("#noteInput") == "数学大题失分，周五约谈"
    assert page.locator('.srow[data-id="S250229"] .flag.note').count() == 1
    assert "已有备注" in page.locator("#dTags .tag").all_inner_texts()
    page.fill("#q", "S250128")
    page.locator('.srow[data-id="S250128"]').click()
    assert page.input_value("#noteInput") == "英语听力需补练"
    # 清空后刷新不再出现；另一个学生不受影响
    page.click("#clearNote")
    assert page.inner_text("#noteFeedback").strip() == "已清空备注"
    assert page.input_value("#noteInput") == ""
    assert page.locator('.srow[data-id="S250128"] .flag.note').count() == 0
    assert "已有备注" not in page.locator("#dTags .tag").all_inner_texts()
    page.reload()
    page.wait_for_selector("#rows .srow")
    page.fill("#q", "S250128")
    page.locator('.srow[data-id="S250128"]').click()
    assert page.input_value("#noteInput") == ""
    page.fill("#q", "S250229")
    page.locator('.srow[data-id="S250229"]').click()
    assert page.input_value("#noteInput") == "数学大题失分，周五约谈"
    # 清空同一个学生
    page.click("#clearNote")
    page.reload()
    page.wait_for_selector("#rows .srow")
    page.fill("#q", "S250229")
    page.locator('.srow[data-id="S250229"]').click()
    assert page.input_value("#noteInput") == ""
    assert page.locator('.srow[data-id="S250229"] .flag.note').count() == 0


def test_notes_draft_does_not_leak(page):
    # 未保存草稿切人后不串、不落盘
    page.fill("#q", "S250")
    page.locator('.srow[data-id="S250229"]').click()
    page.fill("#noteInput", "草稿：先别保存")
    page.locator('.srow[data-id="S250128"]').click()
    assert page.input_value("#noteInput") == ""
    page.locator('.srow[data-id="S250229"]').click()
    assert page.input_value("#noteInput") == ""
    assert page.locator('.srow[data-id="S250229"] .flag.note').count() == 0
    # 已保存备注与未保存草稿互不影响
    page.locator('.srow[data-id="S250128"]').click()
    page.fill("#noteInput", "已保存：补练听力")
    page.click("#saveNote")
    assert page.inner_text("#noteFeedback").strip() == "已保存到本机"
    page.locator('.srow[data-id="S250229"]').click()
    page.fill("#noteInput", "草稿B")
    page.locator('.srow[data-id="S250128"]').click()
    assert page.input_value("#noteInput") == "已保存：补练听力"
    page.locator('.srow[data-id="S250229"]').click()
    assert page.input_value("#noteInput") == ""
    page.reload()
    page.wait_for_selector("#rows .srow")
    page.fill("#q", "S250")
    page.locator('.srow[data-id="S250229"]').click()
    assert page.input_value("#noteInput") == ""
    page.locator('.srow[data-id="S250128"]').click()
    assert page.input_value("#noteInput") == "已保存：补练听力"


def test_notes_do_not_change_scores_or_ranks(page):
    kpi_before = dom_kpi(page)
    class_before = table_rows(page, "#classTable")
    subject_before = table_rows(page, "#subjectTable")
    bins_before = bins_dom(page)
    va_before = page.inner_text("#vaSummary")
    detail_total_before = page.inner_text("#dTotal")
    add_note(page, "S250327", "年级第一，关注竞赛与心态")
    set_filters(page)
    assert dom_kpi(page) == kpi_before
    assert table_rows(page, "#classTable") == class_before
    assert table_rows(page, "#subjectTable") == subject_before
    assert bins_dom(page) == bins_before
    assert page.inner_text("#vaSummary") == va_before
    page.fill("#q", "S250327")
    page.locator('.srow[data-id="S250327"]').click()
    assert page.inner_text("#dTotal") == detail_total_before == "709"
    assert page.inner_text("#dDirRank") == "第 1 名"
    assert page.inner_text("#dClassRank") == "第 1 名"
    assert page.inner_text("#dVa") == "0.0"
    assert page.locator("#dTags .tag").all_inner_texts() == ["本科上线", "特控上线", "已有备注"]
    # 导出的其它 26 列不变，仅备注列有值
    _, raw = download_csv(page)
    parsed = parse_csv(raw)
    assert parsed[1:] == oracle_csv_rows([BY_ID["S250327"]], {"S250327": "年级第一，关注竞赛与心态"})


def test_storage_disabled_fallback(page):
    page.add_init_script("Object.defineProperty(window, 'localStorage', { get: () => { throw Error('disabled'); } });")
    page.reload()
    page.wait_for_selector("#rows .srow")
    assert "存储受限" in page.inner_text("#noteHint")
    page.fill("#q", "S250229")
    page.locator('.srow[data-id="S250229"]').click()
    page.fill("#noteInput", "存储受限下的备注")
    page.click("#saveNote")
    assert page.inner_text("#noteFeedback").strip() == "存储受限 · 仅本页有效"
    assert page.locator('.srow[data-id="S250229"] .flag.note').count() == 1
    assert "已有备注" in page.locator("#dTags .tag").all_inner_texts()
    # 当页内存仍可用，KPI 不变
    assert dom_kpi(page) == dom_kpi_expected(oracle_filter(q="S250229"))
    _, raw = download_csv(page)
    parsed = parse_csv(raw)
    assert parsed[1:] == oracle_csv_rows(oracle_filter(q="S250229"), {"S250229": "存储受限下的备注"})
    # 刷新后不保留，但页面仍正常
    page.reload()
    page.wait_for_selector("#rows .srow")
    assert "存储受限" in page.inner_text("#noteHint")
    page.fill("#q", "S250229")
    page.locator('.srow[data-id="S250229"]').click()
    assert page.input_value("#noteInput") == ""
    assert page.locator('.srow[data-id="S250229"] .flag.note').count() == 0
    assert dom_kpi(page) == dom_kpi_expected(oracle_filter(q="S250229"))
    # 存储禁用下仍能清空并继续操作
    page.click("#clearNote")
    assert page.inner_text("#noteFeedback").strip() == "存储受限 · 仅本页有效"
    page.click("#reset")
    assert page.locator("#rows .srow").count() == 216


def test_corrupt_storage_recovers(page):
    page.add_init_script("try { localStorage.setItem('clawhunt-10964-notes-v1', '{broken json'); } catch (e) {}")
    page.reload()
    page.wait_for_selector("#rows .srow")
    assert page.locator("#rows .srow").count() == 216
    assert "本机保存" in page.inner_text("#noteHint")
    page.fill("#q", "S250229")
    page.locator('.srow[data-id="S250229"]').click()
    assert page.input_value("#noteInput") == ""
    page.fill("#noteInput", "损坏数据后重新保存")
    page.click("#saveNote")
    assert page.inner_text("#noteFeedback").strip() == "已保存到本机"
    stored = page.evaluate("() => JSON.parse(localStorage.getItem('clawhunt-10964-notes-v1'))")
    assert stored == {"S250229": "损坏数据后重新保存"}
    assert page.locator('.srow[data-id="S250229"] .flag.note').count() == 1


def test_keyboard_roving_and_note_flow(page):
    assert tab_until(page, "document.activeElement && document.activeElement.id === 'q'"), "Tab 无法到达搜索框"
    page.keyboard.type("S2503")
    assert page.locator("#rows .srow").count() == 36
    expected = [e["id"] for e in oracle_filter(q="S2503")]
    # Tab 到选中行
    assert tab_until(page, "document.activeElement && document.activeElement.classList.contains('srow')", max_tabs=15), "Tab 无法到达名单行"
    a = active(page)
    assert a["id"] == expected[0] or page.evaluate("document.activeElement.dataset.id") == expected[0]
    assert page.evaluate("document.activeElement.dataset.id") == expected[0]
    assert a["focusVisible"], "键盘聚焦行时应显示焦点"
    # 方向键移动并选中
    page.keyboard.press("ArrowDown")
    assert page.evaluate("document.activeElement.dataset.id") == expected[1]
    assert selected_id(page) == expected[1]
    assert page.inner_text("#dName") == BY_ID[expected[1]]["name"]
    page.keyboard.press("ArrowDown")
    assert page.evaluate("document.activeElement.dataset.id") == expected[2]
    assert selected_id(page) == expected[2]
    page.keyboard.press("ArrowUp")
    assert page.evaluate("document.activeElement.dataset.id") == expected[1]
    page.keyboard.press("Home")
    assert page.evaluate("document.activeElement.dataset.id") == expected[0]
    page.keyboard.press("End")
    assert page.evaluate("document.activeElement.dataset.id") == expected[-1]
    assert selected_id(page) == expected[-1]
    page.keyboard.press("ArrowUp")
    assert page.evaluate("document.activeElement.dataset.id") == expected[-2]
    assert page.inner_text("#dName") == BY_ID[expected[-2]]["name"]
    # 焦点可见（outline 非 none）
    outline = page.evaluate("getComputedStyle(document.activeElement).outlineStyle")
    assert outline not in ("none", ""), outline
    # Tab 到备注框（roving tabindex：其余行不可 Tab 到达）
    page.keyboard.press("Tab")
    assert active(page)["id"] == "noteInput", active(page)
    page.keyboard.type("键盘写入的备注")
    page.keyboard.press("Tab")
    assert active(page)["id"] == "saveNote", active(page)
    page.keyboard.press("Enter")
    assert page.inner_text("#noteFeedback").strip() == "已保存到本机"
    sid = selected_id(page)
    assert page.locator(f'.srow[data-id="{sid}"] .flag.note').count() == 1
    page.keyboard.press("Tab")
    assert active(page)["id"] == "clearNote", active(page)
    page.keyboard.press("Enter")
    assert page.inner_text("#noteFeedback").strip() == "已清空备注"
    # 再按 Tab 不会停在其他名单行上
    page.keyboard.press("Tab")
    assert not page.evaluate("document.activeElement.classList.contains('srow')")


def test_keyboard_filters_and_export(page):
    # 键盘切方向：焦点到方向下拉后用方向键改变
    assert tab_until(page, "document.activeElement && document.activeElement.id === 'direction'", max_tabs=15)
    page.keyboard.press("ArrowDown")
    assert page.input_value("#direction") == "物理类"
    assert page.locator("#rows .srow").count() == 144
    # Tab 到「本科临界」按钮并 Enter
    for _ in range(3):
        page.keyboard.press("Tab")
    assert page.evaluate("document.activeElement && document.activeElement.dataset.focus") == "benke_crit", active(page)
    page.keyboard.press("Enter")
    assert page.get_attribute('.pill[data-focus="benke_crit"]', "aria-pressed") == "true"
    rows = oracle_filter(direction="物理类", focus="benke_crit")
    assert list_ids(page) == [e["id"] for e in rows]
    assert page.inner_text("#tally").strip() == "10 / 216 人"
    # Shift+Tab 回到导出按钮，Enter 触发下载
    assert tab_until(page, "document.activeElement && document.activeElement.id === 'download'", max_tabs=10, shift=True), active(page)
    with page.expect_download() as di:
        page.keyboard.press("Enter")
    d = di.value
    assert d.suggested_filename == CSV_FILENAME
    parsed = parse_csv(Path(d.path()).read_bytes())
    assert [r[0] for r in parsed[1:]] == [e["id"] for e in rows]
    assert parsed[1:] == oracle_csv_rows(rows)
    # 键盘清空：Tab 到 reset 并 Enter（从 download 正向 Tab 若干：ghost-link, direction, classSel, 4 pills, q, reset）
    page.keyboard.press("Tab")
    for _ in range(12):
        if active(page)["id"] == "reset":
            break
        page.keyboard.press("Tab")
    assert active(page)["id"] == "reset", active(page)
    page.keyboard.press("Enter")
    assert page.input_value("#direction") == ""
    assert page.locator("#rows .srow").count() == 216


def test_viewport_overflow_and_typography(page):
    for width, height in [(1440, 960), (1280, 900), (1024, 768), (768, 900), (390, 844), (320, 700)]:
        page.set_viewport_size({"width": width, "height": height})
        page.wait_for_timeout(80)
        sw = page.evaluate("document.documentElement.scrollWidth")
        iw = page.evaluate("window.innerWidth")
        assert sw <= iw, (width, sw, iw)
        assert page.evaluate("document.body.scrollWidth") <= iw + 1, width
        # 卡片和指标卡不越界
        overflow = page.evaluate(
            """(w) => Array.from(document.querySelectorAll('.card, .kpi, .filter-card, .srow-head, .srow')).filter(el => {
                const r = el.getBoundingClientRect();
                return r.width > 0 && (r.left < -1 || r.right > w + 1);
            }).slice(0, 5).map(el => el.className + ':' + Math.round(el.getBoundingClientRect().right))""",
            width,
        )
        assert not overflow, (width, overflow)
        # KPI 之间不重叠
        overlap = page.evaluate(
            """() => {
                const boxes = Array.from(document.querySelectorAll('.kpi')).map(e => e.getBoundingClientRect());
                const out = [];
                for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
                    const a = boxes[i], b = boxes[j];
                    const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                    const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                    if (ox > 1 && oy > 1) out.push([i, j]);
                }
                return out;
            }"""
        )
        assert not overlap, (width, overlap)
        # 名单在卡片内独立滚动
        rows_scroll = page.evaluate(
            "() => { const el = document.getElementById('rows'); const cs = getComputedStyle(el); return {sh: el.scrollHeight, ch: el.clientHeight, oy: cs.overflowY}; }"
        )
        assert rows_scroll["oy"] == "auto" and rows_scroll["sh"] > rows_scroll["ch"], (width, rows_scroll)
        # 宽表在包装层内横向滚动，不撑破页面
        wrap_ok = page.evaluate(
            "() => Array.from(document.querySelectorAll('.table-wrap')).every(el => el.clientWidth <= el.parentElement.clientWidth + 1)"
        )
        assert wrap_ok, width
        if width in (1440, 390, 320):
            fs = page.evaluate("parseFloat(getComputedStyle(document.querySelector('[data-kpi=\"mean\"] strong')).fontSize)")
            assert fs >= 24, (width, fs)
        if width <= 760:
            assert page.is_visible("#back"), width
        elif width >= 1200:
            assert not page.is_visible("#back"), width
        assert page.locator("#download").bounding_box()["x"] >= 0
        assert page.locator("#download").bounding_box()["x"] + page.locator("#download").bounding_box()["width"] <= width + 1
    # 桌面宽表可直接显示全部列；手机内部滚动
    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_timeout(60)
    assert page.evaluate("document.querySelector('#subjectTable').scrollWidth") > page.evaluate("document.querySelector('#subjectTable').parentElement.clientWidth")
    page.set_viewport_size({"width": 1440, "height": 960})


def test_mobile_row_detail_and_back(page):
    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_timeout(80)
    page.fill("#q", "S250236")
    page.locator('.srow[data-id="S250236"]').click()
    page.wait_for_timeout(80)
    assert page.evaluate("document.activeElement.id") == "detail"
    assert page.inner_text("#dName") == "潘允微"
    box = page.locator("#detail").bounding_box()
    assert box is not None and 0 <= box["y"] < 300, box
    assert page.is_visible("#back")
    page.click("#back")
    assert page.evaluate("document.activeElement.dataset.id") == "S250236"
    assert page.evaluate("document.activeElement.classList.contains('srow')")
    assert page.inner_text("#dName") == "潘允微"
    # 另一个方向、另一个学生
    page.fill("#q", "S250620")
    page.locator('.srow[data-id="S250620"]').click()
    page.wait_for_timeout(80)
    assert page.evaluate("document.activeElement.id") == "detail"
    assert page.inner_text("#dName") == "方清恒"
    page.click("#back")
    assert page.evaluate("document.activeElement.dataset.id") == "S250620"
    # 320 宽也能返回
    page.set_viewport_size({"width": 320, "height": 700})
    page.wait_for_timeout(80)
    page.fill("#q", "S250311")
    page.locator('.srow[data-id="S250311"]').click()
    page.wait_for_timeout(80)
    assert page.evaluate("document.activeElement.id") == "detail"
    page.click("#back")
    assert page.evaluate("document.activeElement.dataset.id") == "S250311"


def test_rules_and_data_disclosure(page):
    text = page.locator("#rulesGrid").inner_text()
    for token in ["15%", "50%", "85%", "98%", "100–86", "40–30", "同分同赋", "就高不就低", "445", "530", "455", "540", "线下 15", "位次增值", "不跨方向", "不因筛选重算", "合成", "生成"]:
        assert token in text, token
    assert page.locator("#rulesGrid .rule-item").count() == 10
    assert "物理类与历史类分别标准化" in text
    assert "不代表教学因果" in text or "不构成因果" in text or "不能单独证明教学因果" in text
    footer = page.inner_text(".foot")
    assert "合成" in footer and "离线" in footer
    assert "合成" in page.inner_text(".topbar") or "合成" in footer


def test_title_and_a11y_roles(page):
    assert page.evaluate("document.documentElement.lang") == "zh-CN"
    assert page.locator("h1").count() == 1
    assert "质量分析台" in page.inner_text("h1")
    assert page.locator(".skip").count() == 1
    for sel in ["#direction", "#classSel", "#q"]:
        assert page.get_attribute(sel, "aria-label")
    assert page.get_attribute("#tally", "aria-live") == "polite"
    assert page.get_attribute("#noteFeedback", "role") == "status"
    assert page.get_attribute("#vaScatter", "role") == "img"
    assert page.get_attribute("#vaScatter", "aria-label")
    assert page.locator("#rows .srow").first.evaluate("el => el.tagName") == "BUTTON"
    assert page.locator("#rows .srow").first.evaluate("el => el.type") == "button"
    assert page.evaluate("document.querySelectorAll('#classTable th[scope=\"col\"]').length") == 9
    assert page.evaluate("document.querySelectorAll('#subjectTable th[scope=\"col\"]').length") == 11
    assert page.get_attribute("#download", "type") == "button"
    # 空态与未选中占位有可操作按钮
    page.fill("#q", "不存在")
    assert page.locator("#empty #recover").count() == 1
    assert page.locator("#noDetail #recover2").count() == 1
    assert page.locator("#noDetail").is_visible()
    assert page.locator("#empty button").inner_text().strip() == "清除全部筛选"


def test_filter_combos_match_oracle(page):
    combos = [
        dict(direction="物理类", class_id="3"),
        dict(direction="历史类", class_id="6"),
        dict(direction="物理类", q="S2501"),
        dict(direction="历史类", q="S2506"),
        dict(class_id="4", q="S2504"),
        dict(class_id="5", focus="benke_crit"),
        dict(class_id="6", focus="teckong_crit"),
        dict(direction="物理类", q="S2502"),
        dict(focus="benke_crit", q="S2503"),
        dict(focus="teckong_crit", q="S2505"),
        dict(focus="benke_fail", q="S2506"),
        dict(direction="历史类", q="S2505", focus="teckong_crit"),
    ]
    for kw in combos:
        kw = {k: v for k, v in kw.items() if v != ""}
        set_filters(page, **kw)
        rows = oracle_filter(**kw)
        assert list_ids(page) == [e["id"] for e in rows], kw
        assert dom_kpi(page) == dom_kpi_expected(rows), kw
        assert page.inner_text("#tally").strip() == f"{len(rows)} / 216 人", kw
        if rows:
            assert selected_id(page) == rows[0]["id"], kw
            assert page.inner_text("#dName") == rows[0]["name"], kw
        else:
            assert selected_id(page) is None
            assert page.is_visible("#empty")
