## 听读说明

【第五章听读提示】“给原本会买的二十人打折”是算账时的比喻。两套方案的总数只能告诉我们相差多少，无法认出哪些人原价也会买。

每百个账户，维持原价预计有二十笔订单，每笔贡献六十元。自动抵扣后预计有三十笔，每笔贡献四十元。两边都是一千二百元，再扣一百元发送费，发券方案少留一百元。

# 实际查阅来源

- Eva Ascarza（2018）。[Retention Futility: Targeting High-Risk Customers Might Be Ineffective](https://www.hbs.edu/ris/download.aspx?name=ascarza_jmr_18.pdf)。查阅日 2026-12-11。 两项现场研究比较按流失风险和按干预敏感性挑人。阅读研究问题、分样本估计与目标选择部分。不能把特定干预结果移作优惠券的实际收益。

- Eustache Diemert 等（2018-08）。[A Large Scale Benchmark for Uplift Modeling](https://lig-aptikal.imag.fr/~amini/Publis/large-scale-benchmark.pdf)。查阅日 2026-12-11。 问题定义、实验和数据核查部分区分干预差与观察差。动态曝光会随反应而变，研究采用开始时的变量与后续结果。数据处理后的比率不作市场基线。

- Jannik Rößler、Detlef Schoder（2022 在线发表）。[Bridging the Gap: A Systematic Benchmarking of Uplift Modeling and Heterogeneous Treatment Effects Methods](https://journals.sagepub.com/doi/10.1177/10949968221111083)。查阅日 2026-12-11。 研究设计、基准方法、数据集及评估段落说明两模型差值法与按预测排序后分段对照。不同场景的相对表现会变。

- Susan Athey、Guido Imbens（2016 正式发表）。[Recursive Partitioning for Heterogeneous Causal Effects](https://www.pnas.org/doi/10.1073/pnas.1510489113)。查阅日 2026-12-11。 原文方法与模拟说明如何针对处理效应差异分组，并把发现分组与估计效果分开。各人缺少另一种结果，区间性质取决于设计。

- Johannes Haupt、Stefan Lessmann（2021-05-26 接收稿）。[Targeting customers under response-dependent costs](https://arxiv.org/pdf/2003.06271)。查阅日 2026-12-11。 阅读决策问题及成本分解。购买才发生的优惠成本受干预后响应率影响。固定折扣、完全核销只是本书设定。

- Susan Athey、Stefan Wager（2020-09 稿）。[Policy Learning with Observational Data](https://arxiv.org/pdf/1702.02896)。查阅日 2026-12-11。 阅读摘要、引言及策略约束。可把行动规则的预期价值作为目标，预算与可用信息限制候选规则。用观察数据时仍需因果识别条件。

- Steve Yadlowsky 等（2023-11-30 稿）。[Evaluating Treatment Prioritization Rules via Rank-Weighted Average Treatment Effects](https://arxiv.org/pdf/2111.07966)。查阅日 2026-12-11。 优先级规则评估定义与独立测试条件。比较排在前面的人群与总体的效果。一个预算切点的检验不能代替整条排序的统计推断。

- Michael G. Hudgens、M. Elizabeth Halloran（2008）。[Toward Causal Inference With Interference](https://www.treatment-effects.com/Hudgens-Halloran-2008.pdf)。查阅日 2026-12-11。 引言及分组干预定义说明一个人的结果也可能受组内别人的分配影响。共用购物车是作者假设，家庭间仍须能分开。

- NIST Dataplot（2017 修订）。[Difference of Proportions Confidence Interval](https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/diffprop.htm)。查阅日 2026-12-11。 核对传统正态近似的两独立比例差标准误、上下限和替代算法。例题只作大样本粗算，未使用软件默认的校正算法。
