# 验收表 · 云栖中学高二 12 月联考质量分析台

> 适用：ClawHunt #10964「B1 Visual Coding 数据看板 · 教育成绩 · 专家」题包。逐行判定「是 / 否」，全部为「是」才通过；任一项为「否」时记录实际结果与复现步骤。
> 判定基准：`input/exam.json` + `input/README.md` 的规则。计数、名次、赋分、上线与临界必须精确一致；均分、比率、百分位按 1 位小数四舍五入，允许显示层 0.1 的末位误差（参考成品与独立复算逐项一致）。
> 复核方式：包根执行 `python -m pytest -q`（42 项自动检查：结构 / 数据契约 / 独立复算 / 离线 E2E / CSV / 备注 / 键盘 / 响应式）；再人工核对 V1、V3 的观感与 `SOURCES.md`。证据见 `evidence/tests.txt`、`evidence/oracle.txt`、`evidence/wide.png`、`evidence/mobile.png`、`evidence/identify.txt`、`evidence/cross-check.txt`。

## 一、视觉与可用性

> 视觉项参考截图：`evidence/wide.png`（1440×960，默认全年级）与 `evidence/mobile.png`（390×844，默认全年级），由 `tests/capture_evidence.py` 在离线上下文重建；截图为默认视图、未加标注，请按本表逐项核对，需要时由验收方在截图上标注 V1–V3 对应位置。其余状态（筛选、空态、临界、备注、键盘、CSV）以 `tests/test_exam.py` 的自动断言为准。

| 项 | 判定为「是」的条件 | 主要验证 |
|---|---|---|
| V1 | 1440×960 与 390×844 下均无整页横向溢出；六项指标卡（216、492.7、69.9%、31.5%、25 人、-0.2）的标签、数字、说明互不遮挡；主指标数字字号 ≥ 24px（本包桌面 30px、手机 26px）；宽表在卡片内局部横滚、名单在卡片内独立滚动；手机点选学生后详情进入视口，并可一键「返回名单」回到原行 | `test_viewport_overflow_and_typography`、`test_mobile_row_detail_and_back` |
| V2 | 总分分布 8 段（`700+` 至 `<400`）每段物理类靛蓝 / 历史类赭黄双条且标数字，各段人数之和等于当前范围人数；班级均分条 6 根（按方向着色），当前班高亮；位次增值散点含 216 点、45° 参考线、坐标刻度，选中学生加圈、当前班高亮 | `test_default_state_and_kpis`、`test_score_bins_follow_filters`、`test_class_table_and_bars_oracle`、`test_value_added_scatter_and_summary` |
| V3 | 语义配色一致（物理蓝、历史赭黄；上线/达标绿、未达标/临界红、备注蓝）；临界、达标/未达标、已有备注都有文字，不只靠颜色；选中行有底色与左线且可辨；键盘焦点可见（outline 非 none）；系统字体渲染正常、对比清楚 | `test_keyboard_roving_and_note_flow`、`test_title_and_a11y_roles`、`test_rules_and_data_disclosure` |

## 二、功能与交互

| 项 | 判定为「是」的条件 | 主要验证 |
|---|---|---|
| F1 | 断网 `file://` 打开零报错、零外部请求；默认全年级 216 人并选中 S250327 邵舒朗；切物理类 144 人（493.4 / 71.5% / 34.0% / 19 临界）、历史类 72 人（491.3 / 66.7% / 26.4% / 6 临界）；物理类+本科临界 10 人、历史类+特控临界 2 人（S250603、S250618）、高二(2)班+本科临界 2 人（S250207、S250203）；搜索 `S2503` 36 人、`不存在` 显示空态、导出禁用、一键恢复 216 人 | `test_default_state_and_kpis`、`test_direction_filter_kpis_and_tables`、`test_focus_filters`、`test_multi_filter_class_options_and_reset`、`test_search_empty_state_and_recovery`、`test_filter_combos_match_oracle` |
| F2 | 班级对比、学科分析、位次增值只随方向变化：选 2 班或搜索后班级表仍 6 行、学科表仍 9 行、散点仍 216 个；方向=物理类为 4 行 / 144 点，历史类为 2 行 / 72 点；再选赋分不重算：S250236 化学 82、生物 73，S250506 化学 70，在全部与方向筛选下均不变；历史类化学（2 人）行显示 58.5 / 66.5 / 0/0/2/0/0 | `test_class_and_search_do_not_shrink_comparison`、`test_subject_table_oracle_and_direction_scope`、`test_direction_filter_kpis_and_tables` |
| F3 | 名单默认物理类在前、按方向内名次升序；点选与键盘方向键 / Home / End 可切换学生；详情含学号、班级、方向、选科、赋分总分、方向名次、班内名次、入口→出口、位次增值、六科原始分 / 等级 / 赋分 / 班均 / 方向均与赋分对账；12 个边界样例（445/430/429/530/515/514 与 455/440/439/540/525/524）上线与临界标记全部正确 | `test_student_detail_and_selection`、`test_boundary_critical_rules_ui`、`test_rank_ties_and_default_order_ui`、`test_keyboard_roving_and_note_flow` |
| F4 | 备注保存→切人→刷新仍在；清空后刷新不再出现；不同学生互不串；未保存草稿不串人、不落盘；禁用本地存储时提示「存储受限 · 仅本页有效」且当页可用；本地数据损坏不崩、可覆盖保存；备注不改变指标、名次、上线与赋分；行标「备」、详情标签「已有备注」 | `test_notes_save_switch_persist_clear`、`test_notes_draft_does_not_leak`、`test_notes_do_not_change_scores_or_ranks`、`test_storage_disabled_fallback`、`test_corrupt_storage_recovers` |
| F5 | CSV 27 列、UTF-8 BOM、CRLF、全字段加引号；默认 217 行（含表头）与独立复算逐格一致；筛选后只含当前名单（物理+本科临界 10 行、历史+特控临界 2 行）；备注中的逗号、引号、换行往返一致；文本列去前导空白后以 `=`、`+`、`-`、`@` 开头时前置单引号；数值列负的位次增值保持 `-36.3` 不加引号；空结果时两个导出按钮均禁用 | `test_csv_default_matches_oracle`、`test_csv_filtered_matches_oracle`、`test_csv_injection_guard_and_roundtrip`、`test_search_empty_state_and_recovery` |
| F6 | 键盘可完成：Tab 到搜索、名单（roving tabindex，仅选中行可 Tab 进入）、方向键 / Home / End 切换并选中、Tab 到备注、Enter 保存、Tab 到清空、方向下拉用方向键改变并联动、Shift+Tab 回导出按钮并 Enter 下载、`reset` 清空；焦点可见；手机「返回名单」后焦点回到选中行 | `test_keyboard_roving_and_note_flow`、`test_keyboard_filters_and_export`、`test_mobile_row_detail_and_back`、`test_viewport_overflow_and_typography` |

## 三、定量结果（独立复算核对）

| 项 | 判定为「是」的条件 | 主要验证 |
|---|---|---|
| Q1 | 全年级：216 人；赋分总分均分 492.7（最高 709、最低 299）；本科上线 151/216（69.9%）；特控上线 68/216（31.5%）；本科临界 14、特控临界 11、临界生 25；平均位次增值 -0.2；8 段人数 1/4/18/26/57/43/39/28（物理 1/2/12/20/37/29/23/20，历史 0/2/6/6/20/14/16/8） | `test_default_state_and_kpis`、`test_elective_scoring_oracle`、`test_subject_stats_oracle` |
| Q2 | 赋分：化学 112 人，A 19 / B 37 / C 41 / D 13 / E 2（`19/37/41/13/2`；名义 A 17，因第 16 名原始 76 有 4 人并列整体就高；A+B+C=97 因第 96 名 2 人并列），原始均分 62.1→赋分均分 71.3；生物 125 人 `21/42/45/15/2`（名义 A 19，第 18 名 4 人并列 → A 21）、66.0→71.5；政治 85 人 `13/31/30/10/1`、66.2→71.8；地理 110 人 `18/38/39/13/2`、62.3→71.7；政治 E 仅 1 人取 40；物理类化学 110 人 `19/37/39/13/2`、71.4；历史类化学 2 人 58.5 / 66.5 / `0/0/2/0/0` | `test_scoring_ties_and_boundaries`、`test_subject_table_oracle_and_direction_scope`、`test_elective_scoring_oracle` |
| Q3 | 班级对比：1班 501.4、27/36 75.0%、14/36 38.9%、本科目标 27/26 103.8% 达标、特控 14/14 100.0% 达标、-1.0；2班 492.8、25/36、13/36、25/27 92.6% 未达标、13/14 92.9% 未达标、-5.0；3班 500.9、27/36、13/36、27/25 108.0% 达标、13/12 108.3% 达标、+2.0；4班 478.4、24/36、9/36、24/26 92.3% 未达标、9/9 100.0% 达标、+3.5；5班 481.9、24/36、6/36、24/25 96.0% 未达标、6/6 100.0% 达标、+3.0；6班 500.6、24/36、13/36、24/26 92.3% 未达标、13/14 92.9% 未达标、-3.4；本科目标达标 2/6（1、3 班）、特控目标达标 4/6（1、3、4、5 班） | `test_class_table_and_bars_oracle`、`test_class_stats_targets_and_value_added` |
| Q4 | 位次增值与临界：S250406 范云予 入口 36.4→出口 72.7、+36.3；S250229 秦明遥 53.1→16.8、-36.3；S250236 潘允微 57.3→67.8、+10.5；物理类均值 -0.1、最高 +36.3、最低 -36.3；历史类均值 -0.2、最高 +25.4（S250533）、最低 -26.8（S250630）；12 个边界样例上线 / 临界 / 特控标记与 `input/README.md` §3 一致；全年级本科临界 14、特控临界 11，且特控临界全部本科上线 | `test_entry_ranks_and_percentiles`、`test_value_added_scatter_and_summary`、`test_boundary_critical_rules_ui` |
| Q5 | 学生明细：S250236 潘允微总分 530、物理类第 47、2 班第 13；赋分对账 化学 72（第 27/112）→ B → 82、生物 67（第 58/125）→ B → 73；六科班均 / 方向均正确（化学 62.8/62.2、生物 65.1/66.6、语文 101.4/101.5）；S250327 邵舒朗 709、方向与班级双第 1、化学 100（第 1/112）→ A → 100、生物 99（第 1/125）→ A → 100；S250620 方清恒 690、历史第 1、生物 90（第 2/125）→ A → 99、政治 91（第 1/85）→ A → 100 | `test_student_detail_and_selection`、`test_direction_filter_kpis_and_tables`、`test_csv_default_matches_oracle` |
| Q6 | 排名与计数：物理类 500 分 4 人（S250125、S250209、S250336、S250418）并列第 69，下一名次第 73（S250308，499 分）；物理类 530 分 3 人（S250236、S250317、S250429）并列第 47；历史类 500 分 S250524 第 34，下一名 S250625 第 35；搜索 `S2503` 36 人、`沈` 8 人、`邵舒朗` 1 人；本科未上线 65 人；特控临界 11 人（物理 9、历史 2）；高二(1)班本科临界 2 人（S250128、S250136）、高二(2)班 2 人（S250207、S250203） | `test_totals_direction_and_class_ranks`、`test_rank_ties_and_default_order_ui`、`test_focus_filters`、`test_search_empty_state_and_recovery` |

## 四、来源、授权与去重

| 项 | 判定为「是」的条件 | 主要验证 |
|---|---|---|
| S1 | 四部分齐全（原始需求 `brief.md`、输入素材 `input/`、参考成品 `reference/`、验收 rubric `rubric.md`），放在一个目录/仓库；素材、代码与成品来源可追溯（生成器、数据、文档、测试与许可）；无真实数据、隐私、凭证或无权对外交付的第三方内容；授权覆盖 AI 训练、评测与改写加工；与同批题包不重复（`identify.py` 指纹 + `evidence/cross-check.txt` 逐字节相同文件 0 个，场景 / 数据 / 核心机制 / 交互均不同） | `test_package_structure`、`test_data_contract_and_boundary_fixtures`、`test_generator_is_deterministic`、`test_identify_hashes_and_duplicate_guard`、`test_sources_license_and_privacy`、`test_offline_no_external_requests`、`test_evidence_bundle`、`test_rubric_consistency` |

## 五、验收原文 → 交付物 / 证据 / 测试

| 验收原文 | 交付物与证据 | 测试用例 |
|---|---|---|
| 1 一道完整的「教育成绩·Visual Coding 数据看板·专家」题：原始需求、输入素材、参考成品、rubric 四部分齐全，放一个目录/仓库 | `brief.md`（两轮演进）；`input/exam.json` + `generate.py` + `README.md`；`reference/`（离线成品）；`rubric.md`（V1–V3 / F1–F6 / Q1–Q6 / S1）；仓库 URL 见 `README.md` | `test_package_structure`、`test_data_contract_and_boundary_fixtures`、`test_generator_is_deterministic`、`test_rubric_consistency` |
| 2 参考成品能在干净环境启动运行，与原始需求逐条对应，达可交付水准 | `reference/index.html` 离线打开；`tests/test_exam.py` 42 项（独立 oracle + 离线 Playwright E2E）；`evidence/tests.txt` 原始输出；`evidence/wide.png`、`evidence/mobile.png` 参考截图 | `test_offline_no_external_requests`、`test_default_state_and_kpis`、`test_direction_filter_kpis_and_tables`、`test_student_detail_and_selection`、`test_csv_default_matches_oracle`、`test_keyboard_roving_and_note_flow`、`test_viewport_overflow_and_typography` |
| 3 rubric 对视觉、功能、定量结果各有可判定（是/否）的达标条件 | `rubric.md`：V1–V3 视觉、F1–F6 功能、Q1–Q6 定量、S1 来源；每条写明判定条件与对应测试；`tests/test_exam.py` 对 Q1–Q6 数值逐项断言 | `test_rubric_consistency`、`test_elective_scoring_oracle`、`test_scoring_ties_and_boundaries`、`test_totals_direction_and_class_ranks`、`test_entry_ranks_and_percentiles`、`test_class_stats_targets_and_value_added`、`test_subject_stats_oracle` |
| 4 附素材来源与授权说明（覆盖训练并允许改写） | `SOURCES.md`：素材来源、制作方式、授权范围（复制、AI 训练、评测、改写加工）、合规声明；`LICENSE`（MIT，正式交付后生效）；数据生成器可完整重建 | `test_sources_license_and_privacy`、`test_identify_hashes_and_duplicate_guard` |
| 5 属指定场景与题型，不与其他单重复 | 场景：教育成绩（高二 3+1+2 联考）数据看板；核心机制：等级赋分、位次增值、临界生与目标达成、方向口径分层；`identify.py` 三列哈希 + `tests/cross_check.py` 文件级比对（`evidence/cross-check.txt`，逐字节相同 0 个） | `test_identify_hashes_and_duplicate_guard`、`test_evidence_bundle`、`test_data_contract_and_boundary_fixtures` |

## 六、需求 → 检查项 → 测试

| 需求条目 | 落点 | 检查项 | 测试 |
|---|---|---|---|
| 1 概览与筛选联动 | 六项 KPI、筛选栏、`input/README.md` §2.9 | F1、Q1、Q6 | `test_default_state_and_kpis`、`test_focus_filters`、`test_filter_combos_match_oracle` |
| 2 分数段与班级对比 | 总分分布、班级条与班级表 | V2、F2、Q3 | `test_score_bins_follow_filters`、`test_class_table_and_bars_oracle` |
| 3 学科与赋分 | 学科表、规则区、赋分对账 | Q2、F2 | `test_subject_table_oracle_and_direction_scope`、`test_scoring_ties_and_boundaries` |
| 4 名单与详情 | 名单、详情卡、各科对照条、赋分对账 | F3、Q5 | `test_student_detail_and_selection`、`test_rank_ties_and_default_order_ui` |
| 5 导出当前名单 | 两个导出按钮、CSV 27 列 | F5 | `test_csv_default_matches_oracle`、`test_csv_filtered_matches_oracle`、`test_csv_injection_guard_and_roundtrip` |
| 6 大屏、手机与键盘 | 响应式布局、roving tabindex、返回名单 | V1、V3、F6 | `test_viewport_overflow_and_typography`、`test_mobile_row_detail_and_back`、`test_keyboard_roving_and_note_flow`、`test_keyboard_filters_and_export` |
| 7 位次增值 | 散点图、值增值摘要、班级增值列 | V2、Q4 | `test_value_added_scatter_and_summary` |
| 8 临界生与目标 | 关注筛选、临界带、目标达成列 | F1、F3、Q4 | `test_boundary_critical_rules_ui`、`test_focus_filters` |
| 9 班主任备注 | 本地存储、备注区、行标与标签 | F4 | `test_notes_save_switch_persist_clear`、`test_notes_draft_does_not_leak`、`test_storage_disabled_fallback`、`test_corrupt_storage_recovers` |
| 10 口径、空态与数据说明 | 规则区、空态、默认选中、恢复 | F1、S1 | `test_search_empty_state_and_recovery`、`test_rules_and_data_disclosure`、`test_multi_filter_class_options_and_reset` |
| 11 独立复核 | `generate.py --check`、`identify.py`、独立 oracle | S1、Q1–Q6 | `test_generator_is_deterministic`、`test_identify_hashes_and_duplicate_guard`、`test_evidence_bundle` |

## 七、反例（出现即判「否」）

- 窄屏出现整页横向滚动条、指标卡文字重叠，或把宽表挤成不可读的一列；名单把整页撑到几千像素。
- 筛选了某个班或某个关键词后，班级对比表被缩成一行、学科表只剩该班、或位次增值散点只剩该班；或方向筛选后重新给再选科目排名导致赋分变化。
- 赋分把并列名次拆开、累计比例向下取整、单成员等级取区间中值或 0；把再选原始分直接加进总分。
- 把物理类与历史类混排、混算百分位或共用一条分数线；临界生判定把“踩线”算作临界，或把“线下 16 分”算进临界；把特控临界与本科未上线混为一谈。
- 位次增值直接拿入口原始分与出口赋分相减；或把位次增值写成“教学效果/因果结论”。
- 默认不选中学生、筛选后仍保留已不可见的学生、空结果仍可导出或导出只有表头。
- CSV 缺 BOM、用 LF、字段不加引号、备注中的引号/换行破坏结构；或对负的位次增值加单引号导致表格软件按文本读取；或文本列以 `=`/`+`/`-`/`@` 开头未防护。
- 备注串学生、清空后刷新复活、禁用本地存储时白屏或报错、损坏的本地数据让页面崩溃；备注改变名次或上线。
- 键盘无法进入名单、方向键不改变选中、焦点不可见、手机看完详情无法回到原行。

## 八、复核命令

```sh
python input/generate.py --check          # 数据与生成器一致
python -m pytest -q                       # 42 passed（离线 Chromium；参考 time 约 30–45s）
python tests/capture_evidence.py          # 可选：重建 evidence/wide.png、mobile.png
python identify.py                        # 题面/数据/联合指纹
python tests/cross_check.py --out evidence/cross-check.txt ../clawhunt-10718 ../clawhunt-11679 ../clawhunt-10047
```

复算与端到端断言均以 `input/exam.json` 为唯一数据源；`tests/test_exam.py` 不引用 `reference/` 的计算代码，`reference/` 不引用任何测试常量。
