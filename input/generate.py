# -*- coding: utf-8 -*-
"""云栖中学 · 高二 12 月联考：合成数据生成器（固定随机性，无外部依赖）。

用法：
    python input/generate.py            # 重写 input/exam.json 与 reference/data.js
    python input/generate.py --check    # 只校验磁盘上的两份文件是否与重新生成的结果一致

数据全部为虚构合成：校名、姓名、学号、分数、目标与入口成绩均为程序生成，
不对应任何真实学校、教师或学生。生成规则与边界样例见 input/README.md。
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXAM_JSON = ROOT / "input" / "exam.json"
DATA_JS = ROOT / "reference" / "data.js"

SEED = 20261218
MASK = (1 << 64) - 1


class Rng:
    """xorshift64 + 纯算术近似正态（12 个均匀分布求和），跨平台确定。"""

    def __init__(self, seed: int) -> None:
        self.s = (seed & MASK) or 0x9E3779B97F4A7C15

    def next_u64(self) -> int:
        x = self.s
        x ^= (x << 13) & MASK
        x ^= x >> 7
        x ^= (x << 17) & MASK
        self.s = x & MASK
        return self.s

    def random(self) -> float:
        return (self.next_u64() >> 11) / float(1 << 53)

    def randint(self, a: int, b: int) -> int:
        return a + self.next_u64() % (b - a + 1)

    def choice(self, seq):
        return seq[self.next_u64() % len(seq)]

    def gauss(self) -> float:
        return sum(self.random() for _ in range(12)) - 6.0


SURNAMES = [
    "沈", "林", "陈", "周", "苏", "顾", "陆", "江", "许", "宋",
    "叶", "唐", "秦", "方", "白", "程", "韩", "傅", "温", "贺",
    "罗", "谢", "蒋", "邵", "严", "俞", "袁", "钟", "姚", "夏",
    "邹", "熊", "孟", "薛", "潘", "杜", "戴", "魏", "姜", "范",
]
GIVEN_A = [
    "一", "子", "知", "明", "思", "雨", "嘉", "文", "泽", "宇",
    "景", "清", "书", "云", "星", "语", "安", "若", "可", "欣",
    "佳", "诗", "梓", "沐", "承", "启", "亦", "朗", "晏", "宁",
    "望", "舒", "航", "越", "然", "初", "澄", "修", "允", "和",
]
GIVEN_B = [
    "舟", "遥", "宁", "远", "涵", "桐", "然", "言", "溪", "朗",
    "川", "悦", "禾", "安", "乔", "墨", "白", "辰", "予", "诺",
    "一", "澄", "舒", "昕", "冉", "洛", "洲", "帆", "齐", "微",
    "行", "知", "恒", "歌", "书", "晏", "康", "简", "宜", "嘉",
]

CLASSES = [
    {"id": "1", "name": "高二(1)班", "direction": "物理类"},
    {"id": "2", "name": "高二(2)班", "direction": "物理类"},
    {"id": "3", "name": "高二(3)班", "direction": "物理类"},
    {"id": "4", "name": "高二(4)班", "direction": "物理类"},
    {"id": "5", "name": "高二(5)班", "direction": "历史类"},
    {"id": "6", "name": "高二(6)班", "direction": "历史类"},
]
PER_CLASS = 36

SUBJECTS = {
    "语文": {"type": "core", "full": 150},
    "数学": {"type": "core", "full": 150},
    "英语": {"type": "core", "full": 150},
    "物理": {"type": "first", "full": 100},
    "历史": {"type": "first", "full": 100},
    "化学": {"type": "elective", "full": 100},
    "生物": {"type": "elective", "full": 100},
    "政治": {"type": "elective", "full": 100},
    "地理": {"type": "elective", "full": 100},
}
SUBJECT_ORDER = ["语文", "数学", "英语", "物理", "历史", "化学", "生物", "政治", "地理"]
ELECTIVES = ["化学", "生物", "政治", "地理"]
SHORT = {"物理": "物", "历史": "史", "化学": "化", "生物": "生", "政治": "政", "地理": "地"}

# 当前考试的学科参数：均值、标准差、对潜在能力的载荷。
PARAMS = {
    "语文": {"mean": 101.0, "sd": 10.5, "load": 0.80},
    "数学": {"mean": 86.0, "sd": 21.0, "load": 0.90},
    "英语": {"mean": 96.0, "sd": 15.0, "load": 0.85},
    "物理": {"mean": 63.0, "sd": 15.0, "load": 0.88},
    "历史": {"mean": 70.0, "sd": 12.0, "load": 0.82},
    "化学": {"mean": 61.0, "sd": 14.0, "load": 0.85},
    "生物": {"mean": 65.0, "sd": 12.5, "load": 0.80},
    "政治": {"mean": 67.0, "sd": 11.0, "load": 0.74},
    "地理": {"mean": 63.0, "sd": 12.0, "load": 0.78},
}
CLASS_EFFECT = {"1": 0.38, "2": 0.14, "3": -0.04, "4": -0.36, "5": 0.24, "6": -0.22}
# 入口→出口的相对成长（正值=入口位次相对出口更靠后，即增值为正）。
GROWTH = {"1": -0.20, "2": -0.34, "3": 0.46, "4": 0.22, "5": 0.14, "6": -0.24}

# 选科组合（按 化学、生物、政治、地理 的规范顺序排列）与抽样权重。
PHY_COMBOS = [
    (("化学", "生物"), 40),
    (("化学", "地理"), 24),
    (("化学", "政治"), 10),
    (("生物", "地理"), 15),
    (("生物", "政治"), 7),
    (("政治", "地理"), 4),
]
HIS_COMBOS = [
    (("政治", "地理"), 48),
    (("政治", "生物"), 26),
    (("地理", "生物"), 20),
    (("化学", "生物"), 6),
]

LINES = {
    "物理类": {"benke": 445, "teckong": 530},
    "历史类": {"benke": 455, "teckong": 540},
}
BAND = 15

# 边界样例：方向 → [(目标总分, 说明)]。把最接近目标的学生用非再选科目微调到恰好该总分，
# 再选科目不动，因此赋分表完全不受影响。
BOUNDARY = {
    "物理类": [
        (445, "本科线：上线且不计本科临界"),
        (430, "本科线 − 15：计入本科临界"),
        (429, "本科线 − 16：不计本科临界"),
        (530, "特控线：特控上线且不计特控临界"),
        (515, "特控线 − 15：计入特控临界（本科上线）"),
        (514, "特控线 − 16：不计特控临界"),
    ],
    "历史类": [
        (455, "本科线：上线且不计本科临界"),
        (440, "本科线 − 15：计入本科临界"),
        (439, "本科线 − 16：不计本科临界"),
        (540, "特控线：特控上线且不计特控临界"),
        (525, "特控线 − 15：计入特控临界（本科上线）"),
        (524, "特控线 − 16：不计特控临界"),
    ],
}

# 班级目标相对实际达成值的固定偏移（正=目标高于实际，未达标），确保两种状态都有样例。
TARGET_OFFSET = {
    "1": {"benke": -1, "teckong": 0},
    "2": {"benke": 2, "teckong": 1},
    "3": {"benke": -2, "teckong": -1},
    "4": {"benke": 2, "teckong": 0},
    "5": {"benke": 1, "teckong": 0},
    "6": {"benke": 2, "teckong": 1},
}


def weighted_pick(rng: Rng, items):
    total = sum(w for _, w in items)
    r = rng.randint(0, total - 1)
    acc = 0
    for value, w in items:
        acc += w
        if r < acc:
            return value
    return items[-1][0]


def make_names(rng: Rng, count: int):
    used = set()
    names = []
    while len(names) < count:
        name = rng.choice(SURNAMES) + rng.choice(GIVEN_A) + rng.choice(GIVEN_B)
        if name in used:
            continue
        used.add(name)
        names.append(name)
    return names


def clamp(v: int, lo: int, hi: int) -> int:
    return lo if v < lo else hi if v > hi else v


def build_students(rng: Rng):
    students = []
    for cls in CLASSES:
        direction = cls["direction"]
        combos = PHY_COMBOS if direction == "物理类" else HIS_COMBOS
        for seq in range(1, PER_CLASS + 1):
            theta = rng.gauss()
            ceff = CLASS_EFFECT[cls["id"]]
            first = "物理" if direction == "物理类" else "历史"
            electives = list(weighted_pick(rng, combos))
            electives.sort(key=ELECTIVES.index)
            scores = {}
            for subj in ["语文", "数学", "英语"]:
                p = PARAMS[subj]
                noise = rng.gauss()
                raw = round(p["mean"] + p["sd"] * (p["load"] * theta + 0.34 * ceff + 0.26 * noise))
                scores[subj] = clamp(int(raw), 0, SUBJECTS[subj]["full"])
            for subj in [first, *electives]:
                p = PARAMS[subj]
                noise = rng.gauss()
                raw = round(p["mean"] + p["sd"] * (p["load"] * theta + 0.34 * ceff + 0.26 * noise))
                scores[subj] = clamp(int(raw), 0, SUBJECTS[subj]["full"])
            students.append(
                {
                    "id": "S25" + cls["id"].zfill(2) + str(seq).zfill(2),
                    "name": "",
                    "class_id": cls["id"],
                    "class_name": cls["name"],
                    "direction": direction,
                    "first": first,
                    "electives": electives,
                    "combo": "".join(SHORT[x] for x in [first, *electives]),
                    "scores": scores,
                    "prior_total": 0,
                    "_theta": theta,
                }
            )
    names = make_names(rng, len(students))
    for st, name in zip(students, names):
        st["name"] = name
    # 入口总分（高一期末六科总分，原始分口径；与出口的赋分总分不是同一把尺，故增值用位次）。
    for st in students:
        theta = st["_theta"]
        ceff = CLASS_EFFECT[st["class_id"]]
        growth = GROWTH[st["class_id"]]
        latent = 0.88 * theta + 0.34 * ceff - 0.42 * growth + 0.30 * rng.gauss()
        base, sd = (474.0, 50.0) if st["direction"] == "物理类" else (480.0, 46.0)
        st["prior_total"] = clamp(int(round(base + sd * latent)), 260, 700)
    return students


def total_of(st, scaled):
    t = sum(st["scores"][s] for s in ["语文", "数学", "英语", st["first"]])
    for e in st["electives"]:
        t += scaled[(st["id"], e)]
    return t


def scale_electives(students):
    """等级赋分：全年级该科考生合并排名；同分同名次；累计比例向上取整；同分同赋就高。"""
    out = {}
    details = {}
    for subj in ELECTIVES:
        takers = [(st["id"], st["scores"][subj]) for st in students if subj in st["electives"]]
        takers.sort(key=lambda x: (-x[1], x[0]))
        n = len(takers)
        ranks = {}
        prev_score = None
        prev_rank = 0
        for idx, (sid, raw) in enumerate(takers, start=1):
            rank = prev_rank if raw == prev_score else idx
            ranks[sid] = rank
            prev_score, prev_rank = raw, rank
        cut = {
            "A": (n * 15 + 99) // 100,
            "B": (n * 50 + 99) // 100,
            "C": (n * 85 + 99) // 100,
            "D": (n * 98 + 99) // 100,
        }
        bounds = {"A": (100, 86), "B": (85, 71), "C": (70, 56), "D": (55, 41), "E": (40, 30)}

        def grade_of(rank):
            for g in ["A", "B", "C", "D", "E"]:
                if g == "E" or rank <= cut[g]:
                    return g
            return "E"

        members = {g: [] for g in "ABCDE"}
        for sid, raw in takers:
            members[grade_of(ranks[sid])].append((ranks[sid], sid))
        count = {g: len(members[g]) for g in "ABCDE"}
        for g in "ABCDE":
            upper, lower = bounds[g]
            group = sorted(members[g])
            m = len(group)
            s0 = group[0][0] if m else 0
            for rank, sid in group:
                if m == 1:
                    scaled = upper
                else:
                    num = upper * (m - 1) - (rank - s0) * (upper - lower)
                    scaled = (2 * num + (m - 1)) // (2 * (m - 1))
                out[(sid, subj)] = int(scaled)
                details[(sid, subj)] = {"rank": rank, "grade": g, "scaled": int(scaled)}
        details[("_meta", subj)] = {
            "n": n,
            "cut": cut,
            "counts": count,
            "bounds": {g: list(bounds[g]) for g in "ABCDE"},
        }
    return out, details


def competition_ranks(items, key):
    ordered = sorted(items, key=lambda x: (-key(x), x["id"]))
    ranks = {}
    prev = None
    prev_rank = 0
    for idx, st in enumerate(ordered, start=1):
        v = key(st)
        rank = prev_rank if v == prev else idx
        ranks[st["id"]] = rank
        prev, prev_rank = v, rank
    return ranks


def nudge_to_total(st, target, scaled):
    """仅调整语/数/英/首选四科之一（不动再选科目），把总分微调到 target。"""
    delta = target - total_of(st, scaled)
    if delta == 0:
        return True
    for subj in ["语文", "数学", "英语", st["first"]]:
        cur = st["scores"][subj]
        full = SUBJECTS[subj]["full"]
        new = cur + delta
        if 0 <= new <= full:
            st["scores"][subj] = new
            return True
    return False


def build():
    rng = Rng(SEED)
    students = build_students(rng)
    scaled, details = scale_electives(students)
    before = {st["id"]: total_of(st, scaled) for st in students}

    # 1) 边界样例微调：每个目标总分选一个最接近、尚未使用的学生。
    fixtures = []
    used = set()
    for direction, targets in BOUNDARY.items():
        pool = [st for st in students if st["direction"] == direction and st["id"] not in used]
        for target, note in targets:
            pool = [st for st in students if st["direction"] == direction and st["id"] not in used]
            pool.sort(key=lambda st: (abs(before[st["id"]] - target), st["id"]))
            picked = None
            for st in pool:
                if abs(before[st["id"]] - target) > 14:
                    break
                trial = dict(st)
                trial["scores"] = dict(st["scores"])
                orig = dict(st["scores"])
                if nudge_to_total(trial, target, scaled):
                    # 应用到原对象
                    st["scores"] = trial["scores"]
                    picked = st
                    break
                st["scores"] = orig
            if picked is None:
                raise SystemExit(f"无法为 {direction} 找到总分 {target} 的边界样例")
            used.add(picked["id"])
            fixtures.append(
                {
                    "student_id": picked["id"],
                    "direction": direction,
                    "target_total": target,
                    "before_total": before[picked["id"]],
                    "note": note,
                }
            )

    # 2) 赋分不因微调变化（未动再选科目）；重新算总分。
    totals = {st["id"]: total_of(st, scaled) for st in students}
    for st in students:
        st["_total"] = totals[st["id"]]
        st["_before_total"] = before[st["id"]]

    # 3) 排名：方向内、班内（同分同名次）。
    dir_ranks = {}
    for d in ["物理类", "历史类"]:
        dir_ranks.update(competition_ranks([st for st in students if st["direction"] == d], lambda x: x["_total"]))
    class_ranks = {}
    for c in CLASSES:
        class_ranks.update(
            competition_ranks([st for st in students if st["class_id"] == c["id"]], lambda x: x["_total"])
        )
    entry_ranks = {}
    for d in ["物理类", "历史类"]:
        entry_ranks.update(
            competition_ranks([st for st in students if st["direction"] == d], lambda x: x["prior_total"])
        )

    # 4) 入口/出口百分位与位次增值（整数十分位运算，避免浮点误差）。
    def pct_tenths(rank, n):
        return (2 * (n - rank) * 1000 + (n - 1)) // (2 * (n - 1))

    dir_size = {"物理类": sum(1 for s in students if s["direction"] == "物理类"), "历史类": sum(1 for s in students if s["direction"] == "历史类")}
    for st in students:
        n = dir_size[st["direction"]]
        st["_exit_pct"] = pct_tenths(dir_ranks[st["id"]], n)
        st["_entry_pct"] = pct_tenths(entry_ranks[st["id"]], n)
        st["_va"] = st["_exit_pct"] - st["_entry_pct"]

    # 5) 上线 / 临界。
    for st in students:
        line = LINES[st["direction"]]
        st["_benke"] = st["_total"] >= line["benke"]
        st["_teckong"] = st["_total"] >= line["teckong"]
        st["_benke_crit"] = line["benke"] - BAND <= st["_total"] < line["benke"]
        st["_teckong_crit"] = line["teckong"] - BAND <= st["_total"] < line["teckong"]

    # 6) 班级目标（按实际达成加固定偏移，保证有达标也有未达标）。
    actual_benke = {c["id"]: 0 for c in CLASSES}
    actual_teckong = {c["id"]: 0 for c in CLASSES}
    for st in students:
        actual_benke[st["class_id"]] += 1 if st["_benke"] else 0
        actual_teckong[st["class_id"]] += 1 if st["_teckong"] else 0
    class_meta = []
    for c in CLASSES:
        off = TARGET_OFFSET[c["id"]]
        class_meta.append(
            {
                **c,
                "target_benke": max(0, actual_benke[c["id"]] + off["benke"]),
                "target_teckong": max(0, actual_teckong[c["id"]] + off["teckong"]),
            }
        )

    # 7) 输出学生记录（不含内部字段）。
    out_students = []
    for st in students:
        out_students.append(
            {
                "id": st["id"],
                "name": st["name"],
                "class_id": st["class_id"],
                "class_name": st["class_name"],
                "direction": st["direction"],
                "first": st["first"],
                "electives": st["electives"],
                "combo": st["combo"],
                "scores": {s: st["scores"][s] for s in SUBJECT_ORDER if s in st["scores"]},
                "prior_total": st["prior_total"],
            }
        )

    scoring = {
        "grade_order": ["A", "B", "C", "D", "E"],
        "cumulative_pct": {"A": 15, "B": 50, "C": 85, "D": 98},
        "grade_bounds": {"A": [100, 86], "B": [85, 71], "C": [70, 56], "D": [55, 41], "E": [40, 30]},
        "cumulative_rule": "累计人数 = ceil(该科考生数 × 累计比例 ÷ 100)；名次 ≤ 累计人数即进入该等级或更高等级",
        "tie_rule": "同分同赋、就高不就低：原始分相同者名次相同（竞争排名 1,2,2,4…）；并列跨等级线时整体进入较高等级",
        "cohort_rule": "按该再选科目全体考生（物理类 + 历史类合并）排名；不按方向或班级拆分重算",
        "formula": "赋分 = 等级上限 − (名次 − 本等级起始名次) ÷ (本等级人数 − 1) × (等级上限 − 等级下限)，四舍五入到整数；本等级仅 1 人时取等级上限",
        "rounding": "四舍五入（half up）",
        "evaluated_subjects": ELECTIVES,
        "raw_only_subjects": ["语文", "数学", "英语", "物理", "历史"],
    }
    value_added = {
        "name": "位次增值",
        "entry_field": "prior_total",
        "entry_definition": "入口总分（高一期末六科总分，原始分口径）",
        "exit_definition": "赋分总分（语数英原始分 + 首选原始分 + 两门再选赋分）",
        "rank_rule": "入口名次与出口名次均在各自方向内按竞争排名（同分同名次，后续跳号）",
        "percentile_formula": "百分位 = (方向人数 − 名次) ÷ (方向人数 − 1) × 100，四舍五入保留 1 位小数",
        "student_formula": "位次增值 = 出口百分位 − 入口百分位（百分点，保留 1 位小数）",
        "class_formula": "班级位次增值 = 班内全部学生位次增值的算术平均，四舍五入保留 1 位小数",
        "note": "物理类与历史类分别在方向内标准化，不跨方向比较；位次增值衡量年级内相对位置变化，不是分数增值，也不代表教学因果",
    }
    meta = {
        "schema": "clawhunt-10964-yunqi-exam-v1",
        "exam": {
            "id": "YQ-2026-12",
            "name": "云栖中学 2026 年 12 月高二联考",
            "short_name": "高二 12 月联考",
            "date": "2026-12-18",
            "grade": "高二",
            "student_count": len(out_students),
            "total_full": 750,
            "combo_rule": "3+1+2：语文、数学、英语各 150 分；首选（物理/历史）100 分；再选两科各 100 分按等级赋分后计入总分",
        },
        "school": "云栖中学",
        "directions": ["物理类", "历史类"],
        "direction_order": {"物理类": 0, "历史类": 1},
        "class_order": [c["id"] for c in CLASSES],
        "subjects": SUBJECTS,
        "subject_order": SUBJECT_ORDER,
        "core_subjects": ["语文", "数学", "英语"],
        "first_subjects": ["物理", "历史"],
        "elective_subjects": ELECTIVES,
        "lines": LINES,
        "critical_band": BAND,
        "critical_rules": {
            "benke_critical": "本科线 − 15 ≤ 赋分总分 < 本科线（含线下 15 分，不含线上）",
            "teckong_critical": "特控线 − 15 ≤ 赋分总分 < 特控线（含线下 15 分，不含线上）",
            "online": "赋分总分 ≥ 对应方向分数线；特控上线者必然本科上线",
            "note": "临界生 = 本科临界 ∪ 特控临界；两段互不重叠",
        },
        "class_target_note": "班级目标为校方下达的模拟目标人数；达成率 = 实际上线人数 ÷ 目标人数 × 100%，保留 1 位小数；实际 ≥ 目标记为达标",
        "scoring": scoring,
        "rank_rules": {
            "direction": "赋分总分在方向内（物理类/历史类分开）按竞争排名：同分同名次，下一名次跳过并列人数（1,2,2,4…）",
            "class": "赋分总分在班内按竞争排名：同分同名次，后续跳号",
            "note": "物理类与历史类选科不同、划线不同，不混排",
        },
        "value_added": value_added,
        "score_bins": [
            {"key": "700+", "min": 700, "max": 750},
            {"key": "650-699", "min": 650, "max": 699},
            {"key": "600-649", "min": 600, "max": 649},
            {"key": "550-599", "min": 550, "max": 599},
            {"key": "500-549", "min": 500, "max": 549},
            {"key": "450-499", "min": 450, "max": 499},
            {"key": "400-449", "min": 400, "max": 449},
            {"key": "<400", "min": 0, "max": 399},
        ],
        "classes": class_meta,
        "boundary_fixtures": fixtures,
        "data_note": "全部为虚构合成数据；姓名、学号、成绩、目标与入口成绩均由 input/generate.py 以固定随机种子生成，不对应任何真实学校、教师或学生。",
    }
    return {"meta": meta, "students": out_students}


def main():
    payload = build()
    exam_text = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    data_js = (
        "// 本文件由 input/generate.py 生成，请勿手改；与 input/exam.json 内容一致。\n"
        "window.EXAM_DATA = "
        + json.dumps(payload, ensure_ascii=False, indent=2)
        + ";\n"
    )
    if "--check" in sys.argv:
        ok = True
        for path, expected in [(EXAM_JSON, exam_text), (DATA_JS, data_js)]:
            actual = path.read_text("utf8") if path.exists() else None
            if actual != expected:
                print(f"[fail] {path.relative_to(ROOT)} 与重新生成的结果不一致")
                ok = False
            else:
                print(f"[ok] {path.relative_to(ROOT)} 与生成结果一致")
        sys.exit(0 if ok else 1)
    EXAM_JSON.write_bytes(exam_text.encode("utf-8"))
    DATA_JS.write_bytes(data_js.encode("utf-8"))
    print(f"已生成 {EXAM_JSON.relative_to(ROOT)} 与 {DATA_JS.relative_to(ROOT)}：{len(payload['students'])} 名学生")


if __name__ == "__main__":
    main()
