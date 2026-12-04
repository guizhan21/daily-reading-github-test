# 实际查阅来源

- Settles、Craven，2008。[An Analysis of Active Learning Strategies for Sequence Labeling Tasks](https://aclanthology.org/D08-1112.pdf)。查阅于 2026-12-04。 比较不确定性、委员会分歧与考虑数据密度的选样准则；序列标注基准不能给出工单模型的增益。

- Kossen 等，2021。[Active Testing: Sample-Efficient Model Evaluation](https://proceedings.mlr.press/v139/kossen21a/kossen21a.pdf)。查阅于 2026-12-04。 主动挑测试点会改变样本构成；论文的加权估计有明确抽样条件。训练目标与测试目标不同。

- Gal、Islam、Ghahramani，2017。[Deep Bayesian Active Learning with Image Data](https://proceedings.mlr.press/v70/gal17a/gal17a.pdf)。查阅于 2026-12-04。 在图像任务比较预测熵、模型分歧等准则；平均预测的犹豫不等同于关于参数的可消除疑问。

- Kirsch、van Amersfoort、Gal，2019。[BatchBALD: Efficient and Diverse Batch Acquisition for Deep Bayesian Active Learning](https://arxiv.org/pdf/1906.08158)。查阅于 2026-12-04。 比较联合和各点独立打分，特别用重复图像暴露批内冗余；简化的规则卡是本书推导。

- Ash 等，2020。[Deep Batch Active Learning by Diverse, Uncertain Gradient Lower Bounds](https://arxiv.org/pdf/1906.03671)。查阅于 2026-12-04。 批内兼顾分散度和不确定性，依据假想更新方向；没有断言按表面品类均分就等同于多样。

- Lakkaraju、Kamar、Caruana、Horvitz，2016 预印本。[Identifying Unknown Unknowns in the Open World](https://arxiv.org/pdf/1610.09064)。查阅于 2026-12-04。 依特征和信心组织候选，探索高信心错例。目标是发现有价值的错误，所发现样本并非自然流量估计。

- Settles、Craven、Friedland，2008。[Active Learning with Real Annotation Costs](https://burrsettles.com/pub/settles.nips08ws.pdf)。查阅于 2026-12-04。 四种任务记录人的标注代价，预测时间和真实时间的选样结果不同。

- Haertel 等，2008。[Assessing the Costs of Sampling Methods in Active Learning for Annotation](https://aclanthology.org/P08-2017.pdf)。查阅于 2026-12-04。 利用词性标注使用者研究估算工时，并比较选择方法。估时模型需在实际工作中核准。
