## 听读说明

【第四章音频勘误，约1分27秒】漏掉的50单除以实际需要专用件的100单，叫类内漏选率。条件覆盖率要用命中的50单除以100单。两者互补，本例恰好各为50%。

全站共漏了70单，其中50单需要专用件。50除以70回答的是所有漏单里专用件占多少，不能用来估计专用件的漏选风险。

# 实际查阅来源

- Yaniv Romano、Matteo Sesia、Emmanuel Candès（2020）。[Classification with Valid and Adaptive Coverage](https://proceedings.neurips.cc/paper_files/paper/2020/file/244edd7e85dc81602b7615cd705545f5-Paper.pdf)。查阅日 2026-12-10。 论文第1至2节。可交换的校准与测试样本给出边际覆盖；类别排序和累计质量能构造随难度变化的集合。精确的逐输入覆盖有更强要求。

- Anastasios N. Angelopoulos、Stephen Bates（2022-12-08 版）。[A Gentle Introduction to Conformal Prediction and Distribution-Free Uncertainty Quantification](https://people.eecs.berkeley.edu/~angelopoulos/publications/downloads/gentle_intro_conformal_dfuq.pdf)。查阅日 2026-12-10。 作者讲义第1节。留出真类得分，以一减分数排序，上取整修正名次，保留不超过阈值的标签。讲义只用于核算与释义，另核对原论文。

- Anastasios N. Angelopoulos 等（2021）。[Uncertainty Sets for Image Classifiers Using Conformal Prediction](https://openreview.net/pdf?id=eNdiU_DbM9)。查阅日 2026-12-10。 ICLR 论文算法与图像比较。在累计分数上给较后名次加惩罚，再校准入选线，目标为缩短过长的尾部。试验不测现场人工决策。

- Tiffany Ding 等（2023）。[Class-Conditional Conformal Prediction with Many Classes](https://www.stat.berkeley.edu/~ryantibs/papers/classconf.pdf)。查阅日 2026-12-10。 第1至3节。总覆盖对各类无相同承诺。按真类取阈值遇到小样本问题，分组借用资料改变了保证对象。

- Ryan J. Tibshirani 等（2019）。[Conformal Prediction Under Covariate Shift](https://proceedings.neurips.cc/paper_files/paper/2019/file/8fb21ee7a2207526da55a679f0332de2-Paper.pdf)。查阅日 2026-12-10。 摘要与加权方法。输入边际改变、给定输入的标签规律不变且密度比可得时可作加权推断，估计权重有附加误差。
