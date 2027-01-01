# 实际查阅来源

- GS1（2023）。[GTIN Management Standard, release 1.1](https://ref.gs1.org/standards/gtin-management/1.1.0/)。查阅于 2027-01-02。 第2.3节说明包装声明的净含量变化及包装层级。不能由容量相同反推同款。

- Mudgal 等，DeepMatcher 作者组（2018）。[Datasets](https://github.com/anhaidgroup/deepmatcher/blob/master/Datasets.md)。查阅于 2027-01-02。 作者分别列出已构成的记录对和正例数；准确率有自己的候选总体。

- Doidge、Christen、Harron（2021）。[Quality assessment in data linkage](https://www.gov.uk/government/publications/joined-up-data-in-government-the-future-of-data-linking-methods/quality-assessment-in-data-linkage)。查阅于 2027-01-02。 分清错链与漏链；第3.2节交代人工核对受核查资料限制，已链样本不能代表未链记录。

- Google Merchant Center（在线规范）。[GTIN](https://support.google.com/merchants/answer/6324461?hl=en)。查阅于 2027-01-02。 平台要求按实际厂商编号提交，若不清楚不得猜。不同产品和包装的身份必须依对应单位核对。

- 英国司法部（2025）。[MoJ: Splink Master Record](https://www.gov.uk/algorithmic-transparency-records/moj-splink-master-record)。查阅于 2027-01-02。 实践公开说明不用唯一识别码的概率匹配、匹配阈值及人工标签局限。不是商品目录实测。

- Splink 开发团队（在线文档）。[What are Blocking Rules?](https://moj-analytical-services.github.io/splink/topic_guides/blocking/blocking_rules.html)。查阅于 2027-01-02。 按键生成候选是打分之前的步骤，多条规则扩大有机会进行比较的集合。

- Python Record Linkage Toolkit 开发团队（0.15）。[Indexing](https://recordlinkage.readthedocs.io/en/latest/ref-index.html)。查阅于 2027-01-02。 Index.add 的各算法取输出并集；full、block 等产生的都是记录对。

- Jared S. Murray（2016）。[Probabilistic Record Linkage and Deduplication after Indexing, Blocking, and Filtering](https://arxiv.org/pdf/1603.07816)。查阅于 2027-01-02。 第二节给真配对与非配对的条件比较分布和似然比，后文分析候选筛选改变推断总体。

- Splink 开发团队（在线文档）。[Term frequency adjustments](https://moj-analytical-services.github.io/splink/topic_guides/comparisons/term-frequency.html)。查阅于 2027-01-02。 取值频率能改变同值证据；低频例外值可能使权重很大，需查适用条件。

- Splink 开发团队（在线文档）。[The Fellegi-Sunter Model](https://moj-analytical-services.github.io/splink/topic_guides/theory/fellegi_sunter.html)。查阅于 2027-01-02。 先验赔率乘比较结果的贝叶斯因子。逐栏相乘有条件独立假设。

- Splink 开发团队（在线文档）。[Clustering](https://moj-analytical-services.github.io/splink/api_docs/clustering.html)。查阅于 2027-01-02。 按符合阈值的配对形成连通分量，只需有路径；不等于组内每对都被打过分。

- Moretti、Valentino、Tuoto（2019）。[Optimization Routines for Enforcing One-to-One Matches in Record Linkage Problems](https://journal.r-project.org/articles/RJ-2019-008/)。查阅于 2027-01-02。 一对一是特定应用的结果约束，研究比较满足约束的求解方式。

- NetworkX 开发团队（在线文档）。[connected_components](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.components.connected_components.html)。查阅于 2027-01-02。 无向图中靠路径彼此可到达的节点构成分量，连通并不要求每对之间都有边。
