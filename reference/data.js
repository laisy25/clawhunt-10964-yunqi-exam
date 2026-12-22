// 本文件由 input/generate.py 生成，请勿手改；与 input/exam.json 内容一致。
window.EXAM_DATA = {
  "meta": {
    "schema": "clawhunt-10964-yunqi-exam-v1",
    "exam": {
      "id": "YQ-2026-12",
      "name": "云栖中学 2026 年 12 月高二联考",
      "short_name": "高二 12 月联考",
      "date": "2026-12-18",
      "grade": "高二",
      "student_count": 216,
      "total_full": 750,
      "combo_rule": "3+1+2：语文、数学、英语各 150 分；首选（物理/历史）100 分；再选两科各 100 分按等级赋分后计入总分"
    },
    "school": "云栖中学",
    "directions": [
      "物理类",
      "历史类"
    ],
    "direction_order": {
      "物理类": 0,
      "历史类": 1
    },
    "class_order": [
      "1",
      "2",
      "3",
      "4",
      "5",
      "6"
    ],
    "subjects": {
      "语文": {
        "type": "core",
        "full": 150
      },
      "数学": {
        "type": "core",
        "full": 150
      },
      "英语": {
        "type": "core",
        "full": 150
      },
      "物理": {
        "type": "first",
        "full": 100
      },
      "历史": {
        "type": "first",
        "full": 100
      },
      "化学": {
        "type": "elective",
        "full": 100
      },
      "生物": {
        "type": "elective",
        "full": 100
      },
      "政治": {
        "type": "elective",
        "full": 100
      },
      "地理": {
        "type": "elective",
        "full": 100
      }
    },
    "subject_order": [
      "语文",
      "数学",
      "英语",
      "物理",
      "历史",
      "化学",
      "生物",
      "政治",
      "地理"
    ],
    "core_subjects": [
      "语文",
      "数学",
      "英语"
    ],
    "first_subjects": [
      "物理",
      "历史"
    ],
    "elective_subjects": [
      "化学",
      "生物",
      "政治",
      "地理"
    ],
    "lines": {
      "物理类": {
        "benke": 445,
        "teckong": 530
      },
      "历史类": {
        "benke": 455,
        "teckong": 540
      }
    },
    "critical_band": 15,
    "critical_rules": {
      "benke_critical": "本科线 − 15 ≤ 赋分总分 < 本科线（含线下 15 分，不含线上）",
      "teckong_critical": "特控线 − 15 ≤ 赋分总分 < 特控线（含线下 15 分，不含线上）",
      "online": "赋分总分 ≥ 对应方向分数线；特控上线者必然本科上线",
      "note": "临界生 = 本科临界 ∪ 特控临界；两段互不重叠"
    },
    "class_target_note": "班级目标为校方下达的模拟目标人数；达成率 = 实际上线人数 ÷ 目标人数 × 100%，保留 1 位小数；实际 ≥ 目标记为达标",
    "scoring": {
      "grade_order": [
        "A",
        "B",
        "C",
        "D",
        "E"
      ],
      "cumulative_pct": {
        "A": 15,
        "B": 50,
        "C": 85,
        "D": 98
      },
      "grade_bounds": {
        "A": [
          100,
          86
        ],
        "B": [
          85,
          71
        ],
        "C": [
          70,
          56
        ],
        "D": [
          55,
          41
        ],
        "E": [
          40,
          30
        ]
      },
      "cumulative_rule": "累计人数 = ceil(该科考生数 × 累计比例 ÷ 100)；名次 ≤ 累计人数即进入该等级或更高等级",
      "tie_rule": "同分同赋、就高不就低：原始分相同者名次相同（竞争排名 1,2,2,4…）；并列跨等级线时整体进入较高等级",
      "cohort_rule": "按该再选科目全体考生（物理类 + 历史类合并）排名；不按方向或班级拆分重算",
      "formula": "赋分 = 等级上限 − (名次 − 本等级起始名次) ÷ (本等级人数 − 1) × (等级上限 − 等级下限)，四舍五入到整数；本等级仅 1 人时取等级上限",
      "rounding": "四舍五入（half up）",
      "evaluated_subjects": [
        "化学",
        "生物",
        "政治",
        "地理"
      ],
      "raw_only_subjects": [
        "语文",
        "数学",
        "英语",
        "物理",
        "历史"
      ]
    },
    "rank_rules": {
      "direction": "赋分总分在方向内（物理类/历史类分开）按竞争排名：同分同名次，下一名次跳过并列人数（1,2,2,4…）",
      "class": "赋分总分在班内按竞争排名：同分同名次，后续跳号",
      "note": "物理类与历史类选科不同、划线不同，不混排"
    },
    "value_added": {
      "name": "位次增值",
      "entry_field": "prior_total",
      "entry_definition": "入口总分（高一期末六科总分，原始分口径）",
      "exit_definition": "赋分总分（语数英原始分 + 首选原始分 + 两门再选赋分）",
      "rank_rule": "入口名次与出口名次均在各自方向内按竞争排名（同分同名次，后续跳号）",
      "percentile_formula": "百分位 = (方向人数 − 名次) ÷ (方向人数 − 1) × 100，四舍五入保留 1 位小数",
      "student_formula": "位次增值 = 出口百分位 − 入口百分位（百分点，保留 1 位小数）",
      "class_formula": "班级位次增值 = 班内全部学生位次增值的算术平均，四舍五入保留 1 位小数",
      "note": "物理类与历史类分别在方向内标准化，不跨方向比较；位次增值衡量年级内相对位置变化，不是分数增值，也不代表教学因果"
    },
    "score_bins": [
      {
        "key": "700+",
        "min": 700,
        "max": 750
      },
      {
        "key": "650-699",
        "min": 650,
        "max": 699
      },
      {
        "key": "600-649",
        "min": 600,
        "max": 649
      },
      {
        "key": "550-599",
        "min": 550,
        "max": 599
      },
      {
        "key": "500-549",
        "min": 500,
        "max": 549
      },
      {
        "key": "450-499",
        "min": 450,
        "max": 499
      },
      {
        "key": "400-449",
        "min": 400,
        "max": 449
      },
      {
        "key": "<400",
        "min": 0,
        "max": 399
      }
    ],
    "classes": [
      {
        "id": "1",
        "name": "高二(1)班",
        "direction": "物理类",
        "target_benke": 26,
        "target_teckong": 14
      },
      {
        "id": "2",
        "name": "高二(2)班",
        "direction": "物理类",
        "target_benke": 27,
        "target_teckong": 14
      },
      {
        "id": "3",
        "name": "高二(3)班",
        "direction": "物理类",
        "target_benke": 25,
        "target_teckong": 12
      },
      {
        "id": "4",
        "name": "高二(4)班",
        "direction": "物理类",
        "target_benke": 26,
        "target_teckong": 9
      },
      {
        "id": "5",
        "name": "高二(5)班",
        "direction": "历史类",
        "target_benke": 25,
        "target_teckong": 6
      },
      {
        "id": "6",
        "name": "高二(6)班",
        "direction": "历史类",
        "target_benke": 26,
        "target_teckong": 14
      }
    ],
    "boundary_fixtures": [
      {
        "student_id": "S250206",
        "direction": "物理类",
        "target_total": 445,
        "before_total": 446,
        "note": "本科线：上线且不计本科临界"
      },
      {
        "student_id": "S250311",
        "direction": "物理类",
        "target_total": 430,
        "before_total": 429,
        "note": "本科线 − 15：计入本科临界"
      },
      {
        "student_id": "S250135",
        "direction": "物理类",
        "target_total": 429,
        "before_total": 428,
        "note": "本科线 − 16：不计本科临界"
      },
      {
        "student_id": "S250236",
        "direction": "物理类",
        "target_total": 530,
        "before_total": 530,
        "note": "特控线：特控上线且不计特控临界"
      },
      {
        "student_id": "S250115",
        "direction": "物理类",
        "target_total": 515,
        "before_total": 515,
        "note": "特控线 − 15：计入特控临界（本科上线）"
      },
      {
        "student_id": "S250402",
        "direction": "物理类",
        "target_total": 514,
        "before_total": 514,
        "note": "特控线 − 16：不计特控临界"
      },
      {
        "student_id": "S250516",
        "direction": "历史类",
        "target_total": 455,
        "before_total": 450,
        "note": "本科线：上线且不计本科临界"
      },
      {
        "student_id": "S250502",
        "direction": "历史类",
        "target_total": 440,
        "before_total": 439,
        "note": "本科线 − 15：计入本科临界"
      },
      {
        "student_id": "S250608",
        "direction": "历史类",
        "target_total": 439,
        "before_total": 439,
        "note": "本科线 − 16：不计本科临界"
      },
      {
        "student_id": "S250623",
        "direction": "历史类",
        "target_total": 540,
        "before_total": 537,
        "note": "特控线：特控上线且不计特控临界"
      },
      {
        "student_id": "S250618",
        "direction": "历史类",
        "target_total": 525,
        "before_total": 524,
        "note": "特控线 − 15：计入特控临界（本科上线）"
      },
      {
        "student_id": "S250522",
        "direction": "历史类",
        "target_total": 524,
        "before_total": 522,
        "note": "特控线 − 16：不计特控临界"
      }
    ],
    "data_note": "全部为虚构合成数据；姓名、学号、成绩、目标与入口成绩均由 input/generate.py 以固定随机种子生成，不对应任何真实学校、教师或学生。"
  },
  "students": [
    {
      "id": "S250101",
      "name": "熊书简",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "政治"
      ],
      "combo": "物化政",
      "scores": {
        "语文": 92,
        "数学": 66,
        "英语": 79,
        "物理": 60,
        "化学": 49,
        "政治": 58
      },
      "prior_total": 434
    },
    {
      "id": "S250102",
      "name": "姚文洲",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 107,
        "数学": 101,
        "英语": 110,
        "物理": 80,
        "生物": 68,
        "地理": 75
      },
      "prior_total": 506
    },
    {
      "id": "S250103",
      "name": "许朗行",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 104,
        "数学": 86,
        "英语": 96,
        "物理": 65,
        "生物": 71,
        "地理": 66
      },
      "prior_total": 507
    },
    {
      "id": "S250104",
      "name": "苏景朗",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "政治"
      ],
      "combo": "物化政",
      "scores": {
        "语文": 103,
        "数学": 93,
        "英语": 103,
        "物理": 63,
        "化学": 70,
        "政治": 69
      },
      "prior_total": 517
    },
    {
      "id": "S250105",
      "name": "程泽晏",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 94,
        "数学": 79,
        "英语": 95,
        "物理": 59,
        "化学": 61,
        "地理": 63
      },
      "prior_total": 473
    },
    {
      "id": "S250106",
      "name": "俞宇帆",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "物生政",
      "scores": {
        "语文": 108,
        "数学": 118,
        "英语": 110,
        "物理": 85,
        "生物": 82,
        "政治": 76
      },
      "prior_total": 540
    },
    {
      "id": "S250107",
      "name": "秦朗然",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "物生政",
      "scores": {
        "语文": 106,
        "数学": 101,
        "英语": 99,
        "物理": 71,
        "生物": 71,
        "政治": 69
      },
      "prior_total": 528
    },
    {
      "id": "S250108",
      "name": "唐然知",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "政治"
      ],
      "combo": "物化政",
      "scores": {
        "语文": 80,
        "数学": 44,
        "英语": 72,
        "物理": 39,
        "化学": 32,
        "政治": 44
      },
      "prior_total": 385
    },
    {
      "id": "S250109",
      "name": "苏子微",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 107,
        "数学": 92,
        "英语": 103,
        "物理": 75,
        "化学": 73,
        "生物": 72
      },
      "prior_total": 520
    },
    {
      "id": "S250110",
      "name": "江宇晏",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "政治"
      ],
      "combo": "物化政",
      "scores": {
        "语文": 114,
        "数学": 122,
        "英语": 116,
        "物理": 88,
        "化学": 81,
        "政治": 83
      },
      "prior_total": 540
    },
    {
      "id": "S250111",
      "name": "夏修乔",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 105,
        "数学": 95,
        "英语": 104,
        "物理": 69,
        "化学": 66,
        "生物": 70
      },
      "prior_total": 498
    },
    {
      "id": "S250112",
      "name": "白启嘉",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 106,
        "数学": 100,
        "英语": 103,
        "物理": 71,
        "化学": 63,
        "生物": 71
      },
      "prior_total": 491
    },
    {
      "id": "S250113",
      "name": "唐泽齐",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 103,
        "数学": 104,
        "英语": 105,
        "物理": 70,
        "化学": 69,
        "地理": 70
      },
      "prior_total": 530
    },
    {
      "id": "S250114",
      "name": "陆文悦",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 93,
        "数学": 67,
        "英语": 83,
        "物理": 49,
        "化学": 49,
        "生物": 53
      },
      "prior_total": 443
    },
    {
      "id": "S250115",
      "name": "许泽微",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 103,
        "数学": 85,
        "英语": 102,
        "物理": 66,
        "化学": 66,
        "生物": 72
      },
      "prior_total": 488
    },
    {
      "id": "S250116",
      "name": "周泽书",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 96,
        "数学": 72,
        "英语": 100,
        "物理": 63,
        "生物": 57,
        "地理": 60
      },
      "prior_total": 461
    },
    {
      "id": "S250117",
      "name": "唐雨辰",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 97,
        "数学": 82,
        "英语": 93,
        "物理": 64,
        "生物": 68,
        "地理": 60
      },
      "prior_total": 456
    },
    {
      "id": "S250118",
      "name": "邹安舟",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 99,
        "数学": 80,
        "英语": 95,
        "物理": 62,
        "化学": 64,
        "地理": 56
      },
      "prior_total": 456
    },
    {
      "id": "S250119",
      "name": "顾亦帆",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 101,
        "数学": 87,
        "英语": 99,
        "物理": 61,
        "化学": 63,
        "生物": 59
      },
      "prior_total": 458
    },
    {
      "id": "S250120",
      "name": "杜澄然",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "物生政",
      "scores": {
        "语文": 100,
        "数学": 81,
        "英语": 91,
        "物理": 53,
        "生物": 61,
        "政治": 61
      },
      "prior_total": 422
    },
    {
      "id": "S250121",
      "name": "苏云溪",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 94,
        "数学": 81,
        "英语": 92,
        "物理": 46,
        "化学": 63,
        "地理": 59
      },
      "prior_total": 467
    },
    {
      "id": "S250122",
      "name": "范沐辰",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 106,
        "数学": 103,
        "英语": 107,
        "物理": 77,
        "化学": 71,
        "生物": 75
      },
      "prior_total": 501
    },
    {
      "id": "S250123",
      "name": "戴一桐",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 113,
        "数学": 133,
        "英语": 116,
        "物理": 86,
        "化学": 87,
        "生物": 84
      },
      "prior_total": 547
    },
    {
      "id": "S250124",
      "name": "戴雨嘉",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 91,
        "数学": 64,
        "英语": 86,
        "物理": 59,
        "化学": 47,
        "生物": 61
      },
      "prior_total": 419
    },
    {
      "id": "S250125",
      "name": "苏雨知",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 104,
        "数学": 87,
        "英语": 94,
        "物理": 67,
        "化学": 60,
        "生物": 70
      },
      "prior_total": 464
    },
    {
      "id": "S250126",
      "name": "方一康",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 101,
        "数学": 69,
        "英语": 85,
        "物理": 52,
        "化学": 53,
        "地理": 53
      },
      "prior_total": 455
    },
    {
      "id": "S250127",
      "name": "邹然嘉",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 106,
        "数学": 94,
        "英语": 104,
        "物理": 73,
        "化学": 71,
        "地理": 75
      },
      "prior_total": 485
    },
    {
      "id": "S250128",
      "name": "薛雨悦",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 97,
        "数学": 69,
        "英语": 94,
        "物理": 58,
        "化学": 56,
        "生物": 59
      },
      "prior_total": 455
    },
    {
      "id": "S250129",
      "name": "严子舒",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 116,
        "数学": 120,
        "英语": 113,
        "物理": 90,
        "化学": 86,
        "生物": 81
      },
      "prior_total": 537
    },
    {
      "id": "S250130",
      "name": "孟语远",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 83,
        "数学": 56,
        "英语": 76,
        "物理": 38,
        "化学": 35,
        "生物": 45
      },
      "prior_total": 393
    },
    {
      "id": "S250131",
      "name": "邹梓桐",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 106,
        "数学": 108,
        "英语": 107,
        "物理": 74,
        "化学": 76,
        "生物": 75
      },
      "prior_total": 495
    },
    {
      "id": "S250132",
      "name": "薛越帆",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "政治"
      ],
      "combo": "物化政",
      "scores": {
        "语文": 108,
        "数学": 104,
        "英语": 113,
        "物理": 69,
        "化学": 76,
        "政治": 74
      },
      "prior_total": 519
    },
    {
      "id": "S250133",
      "name": "范和予",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 112,
        "数学": 108,
        "英语": 112,
        "物理": 88,
        "化学": 76,
        "生物": 74
      },
      "prior_total": 527
    },
    {
      "id": "S250134",
      "name": "程舒乔",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "物生政",
      "scores": {
        "语文": 105,
        "数学": 102,
        "英语": 102,
        "物理": 70,
        "生物": 66,
        "政治": 70
      },
      "prior_total": 528
    },
    {
      "id": "S250135",
      "name": "韩修舒",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "物生政",
      "scores": {
        "语文": 94,
        "数学": 74,
        "英语": 87,
        "物理": 50,
        "生物": 61,
        "政治": 60
      },
      "prior_total": 448
    },
    {
      "id": "S250136",
      "name": "秦承舒",
      "class_id": "1",
      "class_name": "高二(1)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 93,
        "数学": 82,
        "英语": 93,
        "物理": 44,
        "化学": 50,
        "地理": 57
      },
      "prior_total": 439
    },
    {
      "id": "S250201",
      "name": "宋修墨",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 91,
        "数学": 87,
        "英语": 89,
        "物理": 50,
        "化学": 55,
        "生物": 67
      },
      "prior_total": 442
    },
    {
      "id": "S250202",
      "name": "陆佳安",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 96,
        "数学": 86,
        "英语": 98,
        "物理": 65,
        "化学": 60,
        "地理": 59
      },
      "prior_total": 471
    },
    {
      "id": "S250203",
      "name": "唐嘉舟",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 94,
        "数学": 71,
        "英语": 89,
        "物理": 55,
        "化学": 51,
        "生物": 61
      },
      "prior_total": 454
    },
    {
      "id": "S250204",
      "name": "杜语微",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 112,
        "数学": 111,
        "英语": 113,
        "物理": 71,
        "化学": 76,
        "生物": 73
      },
      "prior_total": 508
    },
    {
      "id": "S250205",
      "name": "秦安昕",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 117,
        "数学": 104,
        "英语": 112,
        "物理": 78,
        "生物": 79,
        "地理": 74
      },
      "prior_total": 510
    },
    {
      "id": "S250206",
      "name": "傅宁然",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 92,
        "数学": 79,
        "英语": 88,
        "物理": 61,
        "生物": 59,
        "地理": 57
      },
      "prior_total": 450
    },
    {
      "id": "S250207",
      "name": "周景昕",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 98,
        "数学": 71,
        "英语": 82,
        "物理": 59,
        "化学": 60,
        "地理": 53
      },
      "prior_total": 464
    },
    {
      "id": "S250208",
      "name": "邵启予",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "物政地",
      "scores": {
        "语文": 99,
        "数学": 84,
        "英语": 100,
        "物理": 67,
        "政治": 63,
        "地理": 68
      },
      "prior_total": 488
    },
    {
      "id": "S250209",
      "name": "顾欣涵",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 101,
        "数学": 93,
        "英语": 99,
        "物理": 68,
        "化学": 60,
        "地理": 60
      },
      "prior_total": 489
    },
    {
      "id": "S250210",
      "name": "沈沐一",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 117,
        "数学": 112,
        "英语": 117,
        "物理": 86,
        "化学": 82,
        "生物": 84
      },
      "prior_total": 551
    },
    {
      "id": "S250211",
      "name": "陆然诺",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 97,
        "数学": 80,
        "英语": 97,
        "物理": 55,
        "化学": 60,
        "地理": 55
      },
      "prior_total": 464
    },
    {
      "id": "S250212",
      "name": "傅语舒",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 115,
        "数学": 108,
        "英语": 110,
        "物理": 75,
        "化学": 73,
        "地理": 71
      },
      "prior_total": 553
    },
    {
      "id": "S250213",
      "name": "姚承辰",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 87,
        "数学": 59,
        "英语": 82,
        "物理": 37,
        "生物": 53,
        "地理": 49
      },
      "prior_total": 386
    },
    {
      "id": "S250214",
      "name": "姚宁安",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 101,
        "数学": 96,
        "英语": 94,
        "物理": 70,
        "化学": 65,
        "生物": 65
      },
      "prior_total": 485
    },
    {
      "id": "S250215",
      "name": "姜知嘉",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 90,
        "数学": 65,
        "英语": 83,
        "物理": 48,
        "化学": 46,
        "生物": 54
      },
      "prior_total": 419
    },
    {
      "id": "S250216",
      "name": "严文远",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 110,
        "数学": 111,
        "英语": 116,
        "物理": 75,
        "化学": 73,
        "生物": 79
      },
      "prior_total": 540
    },
    {
      "id": "S250217",
      "name": "罗宁简",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 107,
        "数学": 92,
        "英语": 100,
        "物理": 67,
        "化学": 60,
        "地理": 67
      },
      "prior_total": 488
    },
    {
      "id": "S250218",
      "name": "邵佳歌",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 99,
        "数学": 79,
        "英语": 86,
        "物理": 56,
        "生物": 69,
        "地理": 65
      },
      "prior_total": 466
    },
    {
      "id": "S250219",
      "name": "唐嘉宜",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 109,
        "数学": 106,
        "英语": 113,
        "物理": 86,
        "生物": 75,
        "地理": 72
      },
      "prior_total": 568
    },
    {
      "id": "S250220",
      "name": "程一涵",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 102,
        "数学": 105,
        "英语": 116,
        "物理": 73,
        "化学": 69,
        "生物": 74
      },
      "prior_total": 530
    },
    {
      "id": "S250221",
      "name": "魏承宁",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 90,
        "数学": 60,
        "英语": 70,
        "物理": 41,
        "化学": 43,
        "生物": 46
      },
      "prior_total": 427
    },
    {
      "id": "S250222",
      "name": "韩一一",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 96,
        "数学": 61,
        "英语": 87,
        "物理": 47,
        "化学": 44,
        "生物": 60
      },
      "prior_total": 470
    },
    {
      "id": "S250223",
      "name": "陈舒辰",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 122,
        "数学": 120,
        "英语": 122,
        "物理": 97,
        "化学": 87,
        "生物": 81
      },
      "prior_total": 553
    },
    {
      "id": "S250224",
      "name": "薛知川",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 89,
        "数学": 62,
        "英语": 78,
        "物理": 43,
        "生物": 55,
        "地理": 48
      },
      "prior_total": 421
    },
    {
      "id": "S250225",
      "name": "姚明齐",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 108,
        "数学": 106,
        "英语": 116,
        "物理": 84,
        "化学": 78,
        "地理": 77
      },
      "prior_total": 550
    },
    {
      "id": "S250226",
      "name": "戴明宜",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 93,
        "数学": 63,
        "英语": 81,
        "物理": 47,
        "化学": 47,
        "生物": 57
      },
      "prior_total": 451
    },
    {
      "id": "S250227",
      "name": "陆若舟",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 98,
        "数学": 78,
        "英语": 100,
        "物理": 61,
        "化学": 65,
        "生物": 62
      },
      "prior_total": 463
    },
    {
      "id": "S250228",
      "name": "谢书洲",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 89,
        "数学": 62,
        "英语": 79,
        "物理": 44,
        "化学": 46,
        "生物": 49
      },
      "prior_total": 420
    },
    {
      "id": "S250229",
      "name": "秦明遥",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 94,
        "数学": 67,
        "英语": 91,
        "物理": 51,
        "化学": 44,
        "地理": 51
      },
      "prior_total": 473
    },
    {
      "id": "S250230",
      "name": "钟宁康",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 88,
        "数学": 56,
        "英语": 74,
        "物理": 47,
        "化学": 45,
        "地理": 55
      },
      "prior_total": 406
    },
    {
      "id": "S250231",
      "name": "宋晏晏",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 102,
        "数学": 82,
        "英语": 92,
        "物理": 63,
        "化学": 51,
        "生物": 58
      },
      "prior_total": 446
    },
    {
      "id": "S250232",
      "name": "韩雨朗",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "物生政",
      "scores": {
        "语文": 98,
        "数学": 81,
        "英语": 90,
        "物理": 60,
        "生物": 63,
        "政治": 62
      },
      "prior_total": 458
    },
    {
      "id": "S250233",
      "name": "潘航溪",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 106,
        "数学": 99,
        "英语": 101,
        "物理": 70,
        "化学": 75,
        "生物": 72
      },
      "prior_total": 521
    },
    {
      "id": "S250234",
      "name": "夏诗晏",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 117,
        "数学": 124,
        "英语": 120,
        "物理": 81,
        "化学": 85,
        "地理": 84
      },
      "prior_total": 586
    },
    {
      "id": "S250235",
      "name": "熊和舟",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 117,
        "数学": 125,
        "英语": 120,
        "物理": 87,
        "化学": 86,
        "地理": 83
      },
      "prior_total": 571
    },
    {
      "id": "S250236",
      "name": "潘允微",
      "class_id": "2",
      "class_name": "高二(2)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 108,
        "数学": 96,
        "英语": 105,
        "物理": 66,
        "化学": 72,
        "生物": 67
      },
      "prior_total": 479
    },
    {
      "id": "S250301",
      "name": "江语冉",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 107,
        "数学": 99,
        "英语": 101,
        "物理": 61,
        "化学": 64,
        "生物": 74
      },
      "prior_total": 479
    },
    {
      "id": "S250302",
      "name": "周思乔",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 97,
        "数学": 77,
        "英语": 94,
        "物理": 61,
        "化学": 63,
        "生物": 64
      },
      "prior_total": 436
    },
    {
      "id": "S250303",
      "name": "韩子嘉",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 104,
        "数学": 96,
        "英语": 96,
        "物理": 60,
        "化学": 57,
        "生物": 61
      },
      "prior_total": 489
    },
    {
      "id": "S250304",
      "name": "俞文朗",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 106,
        "数学": 91,
        "英语": 105,
        "物理": 72,
        "生物": 69,
        "地理": 67
      },
      "prior_total": 475
    },
    {
      "id": "S250305",
      "name": "贺子简",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 84,
        "数学": 52,
        "英语": 79,
        "物理": 46,
        "化学": 41,
        "地理": 43
      },
      "prior_total": 372
    },
    {
      "id": "S250306",
      "name": "熊星白",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 108,
        "数学": 93,
        "英语": 105,
        "物理": 68,
        "化学": 74,
        "生物": 70
      },
      "prior_total": 504
    },
    {
      "id": "S250307",
      "name": "秦一桐",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 94,
        "数学": 61,
        "英语": 84,
        "物理": 46,
        "化学": 49,
        "地理": 56
      },
      "prior_total": 416
    },
    {
      "id": "S250308",
      "name": "袁允朗",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "物生政",
      "scores": {
        "语文": 106,
        "数学": 90,
        "英语": 92,
        "物理": 66,
        "生物": 68,
        "政治": 65
      },
      "prior_total": 473
    },
    {
      "id": "S250309",
      "name": "杜知简",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 102,
        "数学": 89,
        "英语": 100,
        "物理": 71,
        "化学": 58,
        "生物": 65
      },
      "prior_total": 467
    },
    {
      "id": "S250310",
      "name": "邵宇宁",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "政治"
      ],
      "combo": "物化政",
      "scores": {
        "语文": 101,
        "数学": 90,
        "英语": 92,
        "物理": 58,
        "化学": 50,
        "政治": 62
      },
      "prior_total": 450
    },
    {
      "id": "S250311",
      "name": "周宁微",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 94,
        "数学": 74,
        "英语": 88,
        "物理": 56,
        "生物": 60,
        "地理": 52
      },
      "prior_total": 425
    },
    {
      "id": "S250312",
      "name": "蒋明简",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 102,
        "数学": 100,
        "英语": 100,
        "物理": 70,
        "化学": 69,
        "生物": 71
      },
      "prior_total": 500
    },
    {
      "id": "S250313",
      "name": "顾航言",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 105,
        "数学": 93,
        "英语": 100,
        "物理": 66,
        "生物": 60,
        "地理": 65
      },
      "prior_total": 470
    },
    {
      "id": "S250314",
      "name": "孟若予",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 87,
        "数学": 62,
        "英语": 77,
        "物理": 42,
        "化学": 33,
        "生物": 47
      },
      "prior_total": 371
    },
    {
      "id": "S250315",
      "name": "严景辰",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 96,
        "数学": 72,
        "英语": 89,
        "物理": 56,
        "化学": 55,
        "地理": 67
      },
      "prior_total": 473
    },
    {
      "id": "S250316",
      "name": "沈初洛",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 103,
        "数学": 73,
        "英语": 92,
        "物理": 56,
        "化学": 58,
        "生物": 62
      },
      "prior_total": 471
    },
    {
      "id": "S250317",
      "name": "苏可远",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 106,
        "数学": 95,
        "英语": 102,
        "物理": 67,
        "化学": 64,
        "生物": 74
      },
      "prior_total": 507
    },
    {
      "id": "S250318",
      "name": "戴航齐",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 98,
        "数学": 73,
        "英语": 85,
        "物理": 50,
        "化学": 57,
        "地理": 58
      },
      "prior_total": 463
    },
    {
      "id": "S250319",
      "name": "叶清洲",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 107,
        "数学": 90,
        "英语": 92,
        "物理": 70,
        "化学": 57,
        "生物": 62
      },
      "prior_total": 470
    },
    {
      "id": "S250320",
      "name": "叶然帆",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 105,
        "数学": 103,
        "英语": 101,
        "物理": 65,
        "化学": 70,
        "生物": 76
      },
      "prior_total": 491
    },
    {
      "id": "S250321",
      "name": "陈初简",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 106,
        "数学": 102,
        "英语": 116,
        "物理": 74,
        "生物": 74,
        "地理": 77
      },
      "prior_total": 495
    },
    {
      "id": "S250322",
      "name": "温承禾",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "物生政",
      "scores": {
        "语文": 102,
        "数学": 92,
        "英语": 102,
        "物理": 63,
        "生物": 65,
        "政治": 70
      },
      "prior_total": 470
    },
    {
      "id": "S250323",
      "name": "苏一远",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 124,
        "数学": 127,
        "英语": 128,
        "物理": 90,
        "化学": 91,
        "地理": 89
      },
      "prior_total": 565
    },
    {
      "id": "S250324",
      "name": "傅明诺",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 116,
        "数学": 118,
        "英语": 112,
        "物理": 84,
        "化学": 77,
        "生物": 79
      },
      "prior_total": 527
    },
    {
      "id": "S250325",
      "name": "袁澄康",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 93,
        "数学": 65,
        "英语": 84,
        "物理": 49,
        "生物": 55,
        "地理": 49
      },
      "prior_total": 398
    },
    {
      "id": "S250326",
      "name": "邵雨行",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 122,
        "数学": 120,
        "英语": 119,
        "物理": 84,
        "化学": 82,
        "生物": 82
      },
      "prior_total": 565
    },
    {
      "id": "S250327",
      "name": "邵舒朗",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 130,
        "数学": 150,
        "英语": 129,
        "物理": 100,
        "化学": 100,
        "生物": 99
      },
      "prior_total": 595
    },
    {
      "id": "S250328",
      "name": "俞文舒",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 90,
        "数学": 67,
        "英语": 80,
        "物理": 49,
        "化学": 48,
        "生物": 52
      },
      "prior_total": 391
    },
    {
      "id": "S250329",
      "name": "叶知桐",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 88,
        "数学": 60,
        "英语": 84,
        "物理": 51,
        "化学": 52,
        "生物": 58
      },
      "prior_total": 437
    },
    {
      "id": "S250330",
      "name": "俞书康",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 108,
        "数学": 87,
        "英语": 102,
        "物理": 73,
        "化学": 64,
        "生物": 67
      },
      "prior_total": 508
    },
    {
      "id": "S250331",
      "name": "严欣悦",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 106,
        "数学": 102,
        "英语": 103,
        "物理": 76,
        "化学": 71,
        "生物": 71
      },
      "prior_total": 513
    },
    {
      "id": "S250332",
      "name": "熊和白",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "物生政",
      "scores": {
        "语文": 102,
        "数学": 78,
        "英语": 88,
        "物理": 54,
        "生物": 59,
        "政治": 62
      },
      "prior_total": 420
    },
    {
      "id": "S250333",
      "name": "邹佳微",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 96,
        "数学": 77,
        "英语": 86,
        "物理": 56,
        "生物": 58,
        "地理": 57
      },
      "prior_total": 423
    },
    {
      "id": "S250334",
      "name": "白和冉",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "政治"
      ],
      "combo": "物化政",
      "scores": {
        "语文": 117,
        "数学": 119,
        "英语": 123,
        "物理": 89,
        "化学": 83,
        "政治": 76
      },
      "prior_total": 547
    },
    {
      "id": "S250335",
      "name": "唐明乔",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 106,
        "数学": 101,
        "英语": 103,
        "物理": 73,
        "化学": 79,
        "生物": 71
      },
      "prior_total": 496
    },
    {
      "id": "S250336",
      "name": "秦启洲",
      "class_id": "3",
      "class_name": "高二(3)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 103,
        "数学": 94,
        "英语": 95,
        "物理": 62,
        "化学": 67,
        "生物": 64
      },
      "prior_total": 456
    },
    {
      "id": "S250401",
      "name": "宋望书",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "政治"
      ],
      "combo": "物化政",
      "scores": {
        "语文": 94,
        "数学": 70,
        "英语": 83,
        "物理": 56,
        "化学": 54,
        "政治": 64
      },
      "prior_total": 417
    },
    {
      "id": "S250402",
      "name": "谢初悦",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 107,
        "数学": 90,
        "英语": 100,
        "物理": 67,
        "化学": 63,
        "生物": 69
      },
      "prior_total": 478
    },
    {
      "id": "S250403",
      "name": "白和宜",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 106,
        "数学": 99,
        "英语": 105,
        "物理": 73,
        "化学": 70,
        "生物": 69
      },
      "prior_total": 506
    },
    {
      "id": "S250404",
      "name": "贺雨简",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 104,
        "数学": 97,
        "英语": 101,
        "物理": 65,
        "化学": 64,
        "地理": 70
      },
      "prior_total": 493
    },
    {
      "id": "S250405",
      "name": "周诗舒",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 95,
        "数学": 77,
        "英语": 95,
        "物理": 58,
        "化学": 56,
        "地理": 62
      },
      "prior_total": 488
    },
    {
      "id": "S250406",
      "name": "范云予",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 105,
        "数学": 97,
        "英语": 98,
        "物理": 71,
        "化学": 69,
        "地理": 75
      },
      "prior_total": 459
    },
    {
      "id": "S250407",
      "name": "韩航溪",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 118,
        "数学": 119,
        "英语": 127,
        "物理": 90,
        "生物": 78,
        "地理": 85
      },
      "prior_total": 542
    },
    {
      "id": "S250408",
      "name": "孟泽宜",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 95,
        "数学": 72,
        "英语": 81,
        "物理": 47,
        "化学": 52,
        "地理": 54
      },
      "prior_total": 441
    },
    {
      "id": "S250409",
      "name": "陈文言",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 106,
        "数学": 87,
        "英语": 104,
        "物理": 69,
        "化学": 68,
        "生物": 73
      },
      "prior_total": 466
    },
    {
      "id": "S250410",
      "name": "邹澄简",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "物政地",
      "scores": {
        "语文": 86,
        "数学": 50,
        "英语": 70,
        "物理": 34,
        "政治": 48,
        "地理": 42
      },
      "prior_total": 354
    },
    {
      "id": "S250411",
      "name": "孟承康",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 90,
        "数学": 69,
        "英语": 75,
        "物理": 48,
        "化学": 50,
        "生物": 51
      },
      "prior_total": 438
    },
    {
      "id": "S250412",
      "name": "袁清禾",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 93,
        "数学": 55,
        "英语": 74,
        "物理": 50,
        "化学": 51,
        "生物": 60
      },
      "prior_total": 397
    },
    {
      "id": "S250413",
      "name": "沈望恒",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "物政地",
      "scores": {
        "语文": 91,
        "数学": 72,
        "英语": 85,
        "物理": 49,
        "政治": 62,
        "地理": 57
      },
      "prior_total": 396
    },
    {
      "id": "S250414",
      "name": "魏梓安",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 102,
        "数学": 66,
        "英语": 95,
        "物理": 51,
        "化学": 54,
        "地理": 64
      },
      "prior_total": 461
    },
    {
      "id": "S250415",
      "name": "方清微",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "物政地",
      "scores": {
        "语文": 109,
        "数学": 109,
        "英语": 111,
        "物理": 71,
        "政治": 76,
        "地理": 65
      },
      "prior_total": 485
    },
    {
      "id": "S250416",
      "name": "韩语墨",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 95,
        "数学": 79,
        "英语": 95,
        "物理": 54,
        "化学": 51,
        "地理": 59
      },
      "prior_total": 422
    },
    {
      "id": "S250417",
      "name": "周航知",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "物政地",
      "scores": {
        "语文": 99,
        "数学": 90,
        "英语": 97,
        "物理": 64,
        "政治": 69,
        "地理": 60
      },
      "prior_total": 453
    },
    {
      "id": "S250418",
      "name": "邹泽晏",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 104,
        "数学": 94,
        "英语": 101,
        "物理": 62,
        "化学": 64,
        "生物": 61
      },
      "prior_total": 459
    },
    {
      "id": "S250419",
      "name": "邵景恒",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 104,
        "数学": 88,
        "英语": 100,
        "物理": 73,
        "化学": 59,
        "地理": 66
      },
      "prior_total": 498
    },
    {
      "id": "S250420",
      "name": "唐诗禾",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 98,
        "数学": 71,
        "英语": 89,
        "物理": 57,
        "化学": 53,
        "生物": 63
      },
      "prior_total": 439
    },
    {
      "id": "S250421",
      "name": "宋舒书",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 88,
        "数学": 46,
        "英语": 82,
        "物理": 47,
        "化学": 42,
        "地理": 48
      },
      "prior_total": 377
    },
    {
      "id": "S250422",
      "name": "秦景嘉",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 93,
        "数学": 54,
        "英语": 80,
        "物理": 51,
        "化学": 48,
        "地理": 49
      },
      "prior_total": 430
    },
    {
      "id": "S250423",
      "name": "贺亦晏",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "物生政",
      "scores": {
        "语文": 101,
        "数学": 93,
        "英语": 95,
        "物理": 67,
        "生物": 67,
        "政治": 69
      },
      "prior_total": 487
    },
    {
      "id": "S250424",
      "name": "谢宇知",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "政治"
      ],
      "combo": "物化政",
      "scores": {
        "语文": 113,
        "数学": 111,
        "英语": 115,
        "物理": 80,
        "化学": 73,
        "政治": 78
      },
      "prior_total": 497
    },
    {
      "id": "S250425",
      "name": "蒋文禾",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 103,
        "数学": 89,
        "英语": 91,
        "物理": 66,
        "化学": 64,
        "生物": 62
      },
      "prior_total": 478
    },
    {
      "id": "S250426",
      "name": "傅梓远",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 100,
        "数学": 69,
        "英语": 85,
        "物理": 59,
        "化学": 61,
        "生物": 68
      },
      "prior_total": 466
    },
    {
      "id": "S250427",
      "name": "姜佳桐",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 105,
        "数学": 94,
        "英语": 101,
        "物理": 64,
        "化学": 59,
        "地理": 65
      },
      "prior_total": 473
    },
    {
      "id": "S250428",
      "name": "苏澄言",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 110,
        "数学": 105,
        "英语": 105,
        "物理": 76,
        "化学": 77,
        "生物": 76
      },
      "prior_total": 519
    },
    {
      "id": "S250429",
      "name": "秦安歌",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "物生政",
      "scores": {
        "语文": 108,
        "数学": 96,
        "英语": 100,
        "物理": 71,
        "生物": 68,
        "政治": 70
      },
      "prior_total": 474
    },
    {
      "id": "S250430",
      "name": "钟沐言",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "政治"
      ],
      "combo": "物化政",
      "scores": {
        "语文": 79,
        "数学": 43,
        "英语": 70,
        "物理": 37,
        "化学": 30,
        "政治": 43
      },
      "prior_total": 337
    },
    {
      "id": "S250431",
      "name": "杜一晏",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 110,
        "数学": 99,
        "英语": 104,
        "物理": 76,
        "化学": 74,
        "地理": 74
      },
      "prior_total": 551
    },
    {
      "id": "S250432",
      "name": "熊望予",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 85,
        "数学": 62,
        "英语": 75,
        "物理": 49,
        "化学": 44,
        "地理": 50
      },
      "prior_total": 389
    },
    {
      "id": "S250433",
      "name": "宋一舒",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "地理"
      ],
      "combo": "物化地",
      "scores": {
        "语文": 103,
        "数学": 93,
        "英语": 95,
        "物理": 66,
        "化学": 60,
        "地理": 68
      },
      "prior_total": 449
    },
    {
      "id": "S250434",
      "name": "韩欣远",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 102,
        "数学": 96,
        "英语": 97,
        "物理": 67,
        "化学": 65,
        "生物": 67
      },
      "prior_total": 486
    },
    {
      "id": "S250435",
      "name": "贺若澄",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "物生地",
      "scores": {
        "语文": 109,
        "数学": 104,
        "英语": 108,
        "物理": 77,
        "生物": 75,
        "地理": 77
      },
      "prior_total": 511
    },
    {
      "id": "S250436",
      "name": "周亦晏",
      "class_id": "4",
      "class_name": "高二(4)班",
      "direction": "物理类",
      "first": "物理",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "物化生",
      "scores": {
        "语文": 94,
        "数学": 73,
        "英语": 94,
        "物理": 51,
        "化学": 60,
        "生物": 60
      },
      "prior_total": 463
    },
    {
      "id": "S250501",
      "name": "钟一宜",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 92,
        "数学": 66,
        "英语": 87,
        "历史": 57,
        "生物": 53,
        "政治": 58
      },
      "prior_total": 405
    },
    {
      "id": "S250502",
      "name": "姚澄遥",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 90,
        "数学": 66,
        "英语": 86,
        "历史": 67,
        "政治": 64,
        "地理": 56
      },
      "prior_total": 425
    },
    {
      "id": "S250503",
      "name": "唐允桐",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "史生地",
      "scores": {
        "语文": 98,
        "数学": 70,
        "英语": 98,
        "历史": 70,
        "生物": 69,
        "地理": 58
      },
      "prior_total": 478
    },
    {
      "id": "S250504",
      "name": "俞可远",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 109,
        "数学": 97,
        "英语": 111,
        "历史": 74,
        "生物": 76,
        "政治": 76
      },
      "prior_total": 491
    },
    {
      "id": "S250505",
      "name": "沈清言",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 90,
        "数学": 61,
        "英语": 77,
        "历史": 52,
        "生物": 48,
        "政治": 54
      },
      "prior_total": 397
    },
    {
      "id": "S250506",
      "name": "邹沐简",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "史化生",
      "scores": {
        "语文": 106,
        "数学": 98,
        "英语": 99,
        "历史": 70,
        "化学": 62,
        "生物": 69
      },
      "prior_total": 524
    },
    {
      "id": "S250507",
      "name": "严承昕",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 100,
        "数学": 95,
        "英语": 93,
        "历史": 65,
        "生物": 61,
        "政治": 66
      },
      "prior_total": 474
    },
    {
      "id": "S250508",
      "name": "孟亦嘉",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "史生地",
      "scores": {
        "语文": 90,
        "数学": 58,
        "英语": 73,
        "历史": 62,
        "生物": 51,
        "地理": 50
      },
      "prior_total": 426
    },
    {
      "id": "S250509",
      "name": "罗启桐",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "史生地",
      "scores": {
        "语文": 103,
        "数学": 78,
        "英语": 87,
        "历史": 68,
        "生物": 58,
        "地理": 62
      },
      "prior_total": 467
    },
    {
      "id": "S250510",
      "name": "宋景然",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 98,
        "数学": 80,
        "英语": 94,
        "历史": 65,
        "政治": 62,
        "地理": 57
      },
      "prior_total": 455
    },
    {
      "id": "S250511",
      "name": "程文帆",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 120,
        "数学": 127,
        "英语": 121,
        "历史": 99,
        "生物": 89,
        "政治": 89
      },
      "prior_total": 591
    },
    {
      "id": "S250512",
      "name": "袁承白",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 95,
        "数学": 64,
        "英语": 80,
        "历史": 66,
        "政治": 65,
        "地理": 56
      },
      "prior_total": 439
    },
    {
      "id": "S250513",
      "name": "邹一恒",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "化学",
        "生物"
      ],
      "combo": "史化生",
      "scores": {
        "语文": 95,
        "数学": 84,
        "英语": 93,
        "历史": 69,
        "化学": 55,
        "生物": 63
      },
      "prior_total": 473
    },
    {
      "id": "S250514",
      "name": "沈宁澄",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 100,
        "数学": 89,
        "英语": 91,
        "历史": 69,
        "政治": 64,
        "地理": 62
      },
      "prior_total": 468
    },
    {
      "id": "S250515",
      "name": "苏越遥",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 105,
        "数学": 99,
        "英语": 93,
        "历史": 75,
        "生物": 62,
        "政治": 73
      },
      "prior_total": 473
    },
    {
      "id": "S250516",
      "name": "白宁帆",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 99,
        "数学": 80,
        "英语": 89,
        "历史": 61,
        "政治": 56,
        "地理": 60
      },
      "prior_total": 422
    },
    {
      "id": "S250517",
      "name": "严舒歌",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "史生地",
      "scores": {
        "语文": 87,
        "数学": 62,
        "英语": 70,
        "历史": 53,
        "生物": 48,
        "地理": 47
      },
      "prior_total": 418
    },
    {
      "id": "S250518",
      "name": "秦航予",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 101,
        "数学": 83,
        "英语": 96,
        "历史": 74,
        "生物": 63,
        "政治": 67
      },
      "prior_total": 498
    },
    {
      "id": "S250519",
      "name": "许知澄",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 93,
        "数学": 73,
        "英语": 86,
        "历史": 62,
        "生物": 61,
        "政治": 59
      },
      "prior_total": 451
    },
    {
      "id": "S250520",
      "name": "程然诺",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "史生地",
      "scores": {
        "语文": 103,
        "数学": 90,
        "英语": 95,
        "历史": 67,
        "生物": 67,
        "地理": 65
      },
      "prior_total": 485
    },
    {
      "id": "S250521",
      "name": "韩嘉悦",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 91,
        "数学": 64,
        "英语": 83,
        "历史": 64,
        "政治": 55,
        "地理": 56
      },
      "prior_total": 449
    },
    {
      "id": "S250522",
      "name": "邹宁嘉",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 109,
        "数学": 83,
        "英语": 97,
        "历史": 75,
        "政治": 70,
        "地理": 67
      },
      "prior_total": 495
    },
    {
      "id": "S250523",
      "name": "魏沐晏",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 105,
        "数学": 78,
        "英语": 101,
        "历史": 69,
        "政治": 68,
        "地理": 63
      },
      "prior_total": 451
    },
    {
      "id": "S250524",
      "name": "许望洲",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 98,
        "数学": 86,
        "英语": 97,
        "历史": 65,
        "政治": 67,
        "地理": 69
      },
      "prior_total": 465
    },
    {
      "id": "S250525",
      "name": "钟文齐",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 100,
        "数学": 78,
        "英语": 94,
        "历史": 71,
        "政治": 65,
        "地理": 60
      },
      "prior_total": 468
    },
    {
      "id": "S250526",
      "name": "林和白",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 86,
        "数学": 56,
        "英语": 72,
        "历史": 55,
        "政治": 51,
        "地理": 51
      },
      "prior_total": 400
    },
    {
      "id": "S250527",
      "name": "陈嘉嘉",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 112,
        "数学": 112,
        "英语": 115,
        "历史": 83,
        "政治": 75,
        "地理": 71
      },
      "prior_total": 513
    },
    {
      "id": "S250528",
      "name": "江景墨",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 110,
        "数学": 96,
        "英语": 111,
        "历史": 78,
        "政治": 78,
        "地理": 71
      },
      "prior_total": 518
    },
    {
      "id": "S250529",
      "name": "顾初齐",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "史生地",
      "scores": {
        "语文": 99,
        "数学": 76,
        "英语": 93,
        "历史": 64,
        "生物": 68,
        "地理": 57
      },
      "prior_total": 464
    },
    {
      "id": "S250530",
      "name": "杜若恒",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 98,
        "数学": 86,
        "英语": 94,
        "历史": 73,
        "政治": 70,
        "地理": 61
      },
      "prior_total": 477
    },
    {
      "id": "S250531",
      "name": "顾诗澄",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 103,
        "数学": 104,
        "英语": 110,
        "历史": 79,
        "生物": 73,
        "政治": 73
      },
      "prior_total": 510
    },
    {
      "id": "S250532",
      "name": "温书远",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 112,
        "数学": 118,
        "英语": 114,
        "历史": 79,
        "政治": 78,
        "地理": 82
      },
      "prior_total": 554
    },
    {
      "id": "S250533",
      "name": "宋宁恒",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 101,
        "数学": 98,
        "英语": 94,
        "历史": 69,
        "生物": 66,
        "政治": 68
      },
      "prior_total": 463
    },
    {
      "id": "S250534",
      "name": "俞可齐",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 94,
        "数学": 71,
        "英语": 81,
        "历史": 67,
        "政治": 60,
        "地理": 54
      },
      "prior_total": 451
    },
    {
      "id": "S250535",
      "name": "周一桐",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 96,
        "数学": 75,
        "英语": 86,
        "历史": 67,
        "政治": 61,
        "地理": 55
      },
      "prior_total": 456
    },
    {
      "id": "S250536",
      "name": "方航悦",
      "class_id": "5",
      "class_name": "高二(5)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 92,
        "数学": 73,
        "英语": 83,
        "历史": 57,
        "生物": 57,
        "政治": 58
      },
      "prior_total": 438
    },
    {
      "id": "S250601",
      "name": "熊宁宁",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "史生地",
      "scores": {
        "语文": 82,
        "数学": 39,
        "英语": 72,
        "历史": 54,
        "生物": 47,
        "地理": 43
      },
      "prior_total": 400
    },
    {
      "id": "S250602",
      "name": "唐若歌",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 116,
        "数学": 122,
        "英语": 120,
        "历史": 90,
        "生物": 83,
        "政治": 81
      },
      "prior_total": 569
    },
    {
      "id": "S250603",
      "name": "宋澄遥",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "史生地",
      "scores": {
        "语文": 109,
        "数学": 90,
        "英语": 98,
        "历史": 75,
        "生物": 68,
        "地理": 69
      },
      "prior_total": 523
    },
    {
      "id": "S250604",
      "name": "沈航远",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "史生地",
      "scores": {
        "语文": 105,
        "数学": 83,
        "英语": 100,
        "历史": 73,
        "生物": 61,
        "地理": 66
      },
      "prior_total": 480
    },
    {
      "id": "S250605",
      "name": "薛明白",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 99,
        "数学": 76,
        "英语": 90,
        "历史": 68,
        "政治": 61,
        "地理": 58
      },
      "prior_total": 462
    },
    {
      "id": "S250606",
      "name": "魏舒恒",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 89,
        "数学": 57,
        "英语": 80,
        "历史": 51,
        "政治": 54,
        "地理": 48
      },
      "prior_total": 401
    },
    {
      "id": "S250607",
      "name": "苏宇宁",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 108,
        "数学": 104,
        "英语": 107,
        "历史": 70,
        "政治": 70,
        "地理": 67
      },
      "prior_total": 520
    },
    {
      "id": "S250608",
      "name": "许望涵",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 95,
        "数学": 72,
        "英语": 84,
        "历史": 62,
        "生物": 59,
        "政治": 63
      },
      "prior_total": 447
    },
    {
      "id": "S250609",
      "name": "沈然桐",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 93,
        "数学": 79,
        "英语": 93,
        "历史": 61,
        "政治": 61,
        "地理": 52
      },
      "prior_total": 449
    },
    {
      "id": "S250610",
      "name": "苏明洛",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 90,
        "数学": 66,
        "英语": 77,
        "历史": 58,
        "政治": 52,
        "地理": 56
      },
      "prior_total": 425
    },
    {
      "id": "S250611",
      "name": "薛星歌",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 92,
        "数学": 72,
        "英语": 84,
        "历史": 65,
        "政治": 64,
        "地理": 56
      },
      "prior_total": 440
    },
    {
      "id": "S250612",
      "name": "林思微",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 116,
        "数学": 111,
        "英语": 118,
        "历史": 87,
        "政治": 81,
        "地理": 85
      },
      "prior_total": 576
    },
    {
      "id": "S250613",
      "name": "程景予",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 112,
        "数学": 115,
        "英语": 114,
        "历史": 89,
        "政治": 79,
        "地理": 75
      },
      "prior_total": 544
    },
    {
      "id": "S250614",
      "name": "苏文歌",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 110,
        "数学": 107,
        "英语": 117,
        "历史": 79,
        "政治": 72,
        "地理": 74
      },
      "prior_total": 528
    },
    {
      "id": "S250615",
      "name": "秦梓诺",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 100,
        "数学": 88,
        "英语": 105,
        "历史": 66,
        "政治": 67,
        "地理": 64
      },
      "prior_total": 500
    },
    {
      "id": "S250616",
      "name": "宋清歌",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 87,
        "数学": 58,
        "英语": 71,
        "历史": 50,
        "政治": 55,
        "地理": 42
      },
      "prior_total": 427
    },
    {
      "id": "S250617",
      "name": "林宇诺",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 96,
        "数学": 69,
        "英语": 83,
        "历史": 69,
        "生物": 59,
        "政治": 56
      },
      "prior_total": 458
    },
    {
      "id": "S250618",
      "name": "姜沐一",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 104,
        "数学": 89,
        "英语": 97,
        "历史": 69,
        "政治": 73,
        "地理": 70
      },
      "prior_total": 503
    },
    {
      "id": "S250619",
      "name": "袁景言",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 94,
        "数学": 65,
        "英语": 88,
        "历史": 63,
        "政治": 59,
        "地理": 52
      },
      "prior_total": 435
    },
    {
      "id": "S250620",
      "name": "方清恒",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 124,
        "数学": 135,
        "英语": 133,
        "历史": 99,
        "生物": 90,
        "政治": 91
      },
      "prior_total": 598
    },
    {
      "id": "S250621",
      "name": "蒋诗白",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 100,
        "数学": 88,
        "英语": 92,
        "历史": 72,
        "政治": 69,
        "地理": 63
      },
      "prior_total": 503
    },
    {
      "id": "S250622",
      "name": "方越一",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 90,
        "数学": 70,
        "英语": 86,
        "历史": 56,
        "政治": 55,
        "地理": 53
      },
      "prior_total": 432
    },
    {
      "id": "S250623",
      "name": "熊越简",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 108,
        "数学": 93,
        "英语": 106,
        "历史": 75,
        "生物": 71,
        "政治": 69
      },
      "prior_total": 520
    },
    {
      "id": "S250624",
      "name": "周亦川",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 99,
        "数学": 89,
        "英语": 90,
        "历史": 63,
        "生物": 64,
        "政治": 67
      },
      "prior_total": 474
    },
    {
      "id": "S250625",
      "name": "严雨微",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 99,
        "数学": 92,
        "英语": 98,
        "历史": 64,
        "生物": 65,
        "政治": 68
      },
      "prior_total": 488
    },
    {
      "id": "S250626",
      "name": "顾一乔",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "政治"
      ],
      "combo": "史生政",
      "scores": {
        "语文": 85,
        "数学": 61,
        "英语": 76,
        "历史": 56,
        "生物": 47,
        "政治": 54
      },
      "prior_total": 413
    },
    {
      "id": "S250627",
      "name": "程宇辰",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 104,
        "数学": 96,
        "英语": 105,
        "历史": 79,
        "政治": 74,
        "地理": 69
      },
      "prior_total": 510
    },
    {
      "id": "S250628",
      "name": "贺承乔",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "史生地",
      "scores": {
        "语文": 106,
        "数学": 95,
        "英语": 107,
        "历史": 81,
        "生物": 70,
        "地理": 67
      },
      "prior_total": 528
    },
    {
      "id": "S250629",
      "name": "傅可宜",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 110,
        "数学": 117,
        "英语": 115,
        "历史": 84,
        "政治": 75,
        "地理": 77
      },
      "prior_total": 545
    },
    {
      "id": "S250630",
      "name": "苏泽诺",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 93,
        "数学": 77,
        "英语": 76,
        "历史": 60,
        "政治": 62,
        "地理": 53
      },
      "prior_total": 469
    },
    {
      "id": "S250631",
      "name": "沈澄涵",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 106,
        "数学": 98,
        "英语": 103,
        "历史": 78,
        "政治": 70,
        "地理": 67
      },
      "prior_total": 505
    },
    {
      "id": "S250632",
      "name": "俞子知",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 113,
        "数学": 114,
        "英语": 112,
        "历史": 88,
        "政治": 74,
        "地理": 77
      },
      "prior_total": 534
    },
    {
      "id": "S250633",
      "name": "钟知涵",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 97,
        "数学": 86,
        "英语": 95,
        "历史": 63,
        "政治": 62,
        "地理": 60
      },
      "prior_total": 494
    },
    {
      "id": "S250634",
      "name": "方启微",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 99,
        "数学": 91,
        "英语": 104,
        "历史": 74,
        "政治": 71,
        "地理": 62
      },
      "prior_total": 513
    },
    {
      "id": "S250635",
      "name": "杜承宜",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "政治",
        "地理"
      ],
      "combo": "史政地",
      "scores": {
        "语文": 101,
        "数学": 84,
        "英语": 100,
        "历史": 78,
        "政治": 68,
        "地理": 62
      },
      "prior_total": 487
    },
    {
      "id": "S250636",
      "name": "孟航嘉",
      "class_id": "6",
      "class_name": "高二(6)班",
      "direction": "历史类",
      "first": "历史",
      "electives": [
        "生物",
        "地理"
      ],
      "combo": "史生地",
      "scores": {
        "语文": 106,
        "数学": 97,
        "英语": 97,
        "历史": 76,
        "生物": 74,
        "地理": 69
      },
      "prior_total": 555
    }
  ]
};
