"""导出独立复算的关键数字，供第三方与 rubric 逐项核对。

用法（包根）：python tests/dump_oracle.py [--out evidence/oracle.txt]
复用 tests/test_exam.py 的独立 oracle（只依赖 Python 标准库的复算部分；导入本模块需已安装 playwright）。
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tests"))
import test_exam as T  # noqa: E402


def render():
    lines = ["云栖中学 · 高二 12 月联考：独立复算关键数字（由 tests/test_exam.py 的 oracle 生成）", ""]

    def kpi_line(label, rows):
        k = T.oracle_kpi(rows)
        mean = "—" if k["mean"] is None else T.fmt1(k["mean"])
        va = "—" if k["va"] is None else T.fmt_signed(k["va"])
        lines.append(
            f"{label}: 人数 {k['n']}（物理 {k['phy']} / 历史 {k['his']}）；均分 {mean}（最高 {k['max']} / 最低 {k['min']}）；"
            f"本科上线 {k['benke']}/{k['n']} {k['benke_rate']}；特控上线 {k['teckong']}/{k['n']} {k['teckong_rate']}；"
            f"本科临界 {k['bc']}、特控临界 {k['tc']}、临界生 {k['crit']}；平均位次增值 {va}"
        )

    lines.append("== 一、概览（rubric Q1） ==")
    kpi_line("全部", T.oracle_filter())
    kpi_line("物理类", T.oracle_filter(direction="物理类"))
    kpi_line("历史类", T.oracle_filter(direction="历史类"))
    lines.append("总分分布（全部）: " + "  ".join(f"{b['key']}={b['phy']}+{b['his']}" for b in T.oracle_bins(T.DEFAULT_ORDER)))
    lines.append("总分分布（物理类）: " + "  ".join(f"{b['key']}={b['phy']}" for b in T.oracle_bins(T.oracle_filter(direction="物理类"))))
    lines.append("总分分布（历史类）: " + "  ".join(f"{b['key']}={b['his']}" for b in T.oracle_bins(T.oracle_filter(direction="历史类"))))

    lines += ["", "== 二、等级赋分（rubric Q2） =="]
    for subj in T.ELECTIVES:
        meta = T.ORACLE["subject_meta"][subj]
        stats = next(s for s in T.oracle_subject_stats() if s["subj"] == subj)
        lines.append(
            f"{subj}: 考生 {meta['n']}；分界名次 {meta['cut']}；实际等级人数 {meta['counts']}；"
            f"原始均分 {T.fmt1(stats['mean_raw'])} → 赋分均分 {T.fmt1(stats['mean_scaled'])}"
        )
    for d in ["物理类", "历史类"]:
        for subj in T.ELECTIVES:
            st = next(s for s in T.oracle_subject_stats(d) if s["subj"] == subj)
            lines.append(f"{d}·{subj}: 考生 {st['n']}；原始均分 {T.fmt1(st['mean_raw'])}；赋分均分 {T.fmt1(st['mean_scaled'])}；等级 {st['grades']}")

    lines += ["", "== 三、班级对比与目标达成（rubric Q3） =="]
    for c in T.oracle_class_stats():
        lines.append(
            f"{c['name']}（{c['direction']}）: 均分 {T.fmt1(c['mean'])}；本科 {c['benke']}/{c['n']} {c['benke_rate']}；"
            f"特控 {c['teckong']}/{c['n']} {c['teckong_rate']}；本科目标 {c['benke']}/{c['target_benke']} {c['benke_ach']} {'达标' if c['benke_ok'] else '未达标'}；"
            f"特控目标 {c['teckong']}/{c['target_teckong']} {c['teckong_ach']} {'达标' if c['teckong_ok'] else '未达标'}；班级位次增值 {T.fmt_signed(c['va'])}"
        )

    lines += ["", "== 四、位次增值与边界样例（rubric Q4） =="]
    for d in ["", "物理类", "历史类"]:
        v = T.oracle_va(d)
        label = d or "全部"
        lines.append(f"{label}: {v['n']} 人；平均 {T.fmt_signed(v['mean'])}；最高 {T.fmt_signed(v['max'])}；最低 {T.fmt_signed(v['min'])}")
    for sid, exp in [("S250406", (364, 727, 363)), ("S250229", (531, 168, -363)), ("S250236", (573, 678, 105))]:
        e = T.BY_ID[sid]
        lines.append(f"{sid} {e['name']}: 入口 {T.fmt1(e['entry_pct'])} → 出口 {T.fmt1(e['exit_pct'])}，位次增值 {T.fmt_signed(e['va'])}")
    lines.append("边界样例（学号 总分 上线 本科临界 特控上线 特控临界）:")
    for f in T.META["boundary_fixtures"]:
        e = T.BY_ID[f["student_id"]]
        lines.append(
            f"  {e['id']} 总分 {e['total']}：本科{'上线' if e['benke'] else '未上线'}、本科临界{'是' if e['benke_crit'] else '否'}、"
            f"特控{'上线' if e['teckong'] else '未上线'}、特控临界{'是' if e['teckong_crit'] else '否'}（{f['note']}）"
        )

    lines += ["", "== 五、学生明细（rubric Q5） =="]
    for sid in ["S250236", "S250327", "S250620"]:
        s = T.BY_ID[sid]
        lines.append(
            f"{sid} {s['name']}（{s['class_name']}，{s['direction']}，{s['combo']}）: 总分 {s['total']}；方向第 {s['dir_rank']}/{s['dir_n']}；"
            f"班级第 {s['class_rank']}；入口 {T.fmt1(s['entry_pct'])} → 出口 {T.fmt1(s['exit_pct'])}（{T.fmt_signed(s['va'])}）"
        )
        for r in T.oracle_detail(sid)["subjects"]:
            if r["elective"]:
                lines.append(
                    f"  {r['subj']}: 原始 {r['raw']}（第 {r['rank']}/{r['cohort_n']} 名）→ {r['grade']} → 赋分 {r['scaled']}；"
                    f"班均 {T.fmt1(r['class_mean'])}；方向均 {T.fmt1(r['dir_mean'])}"
                )
            else:
                lines.append(f"  {r['subj']}: 原始 {r['raw']}；班均 {T.fmt1(r['class_mean'])}；方向均 {T.fmt1(r['dir_mean'])}")

    lines += ["", "== 六、排名与计数（rubric Q6） =="]
    for t in [500, 530, 445]:
        rows = [e for e in T.STUDENTS if e["total"] == t]
        lines.append(f"总分 {t}: " + "；".join(f"{e['id']} {e['name']}（{e['direction']} 方向第 {e['dir_rank']}、班内第 {e['class_rank']}）" for e in rows))
    for label, kw in [("本科临界", dict(focus="benke_crit")), ("特控临界", dict(focus="teckong_crit")), ("本科未上线", dict(focus="benke_fail")),
                      ("物理类+特控临界", dict(direction="物理类", focus="teckong_crit")), ("历史类+特控临界", dict(direction="历史类", focus="teckong_crit")),
                      ("高二(1)班+本科临界", dict(class_id="1", focus="benke_crit")), ("高二(2)班+本科临界", dict(class_id="2", focus="benke_crit")),
                      ("搜索 S2503", dict(q="S2503")), ("搜索 沈", dict(q="沈")), ("搜索 邵舒朗", dict(q="邵舒朗"))]:
        rows = T.oracle_filter(**kw)
        lines.append(f"{label}: {len(rows)} 人" + (f"（{', '.join(e['id'] for e in rows[:12])}{'…' if len(rows) > 12 else ''}）" if len(rows) <= 20 else ""))
    return "\n".join(lines) + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="")
    args = ap.parse_args()
    text = render()
    if args.out:
        (ROOT / args.out).write_bytes(text.encode("utf-8"))
    print(text)


if __name__ == "__main__":
    main()
