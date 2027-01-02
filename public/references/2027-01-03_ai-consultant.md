# 实际查阅来源

- V. Karpukhin 等（2020）。[Dense Passage Retrieval for Open-Domain Question Answering](https://aclanthology.org/2020.emnlp-main.550.pdf)。查阅于 2027-01-03。 实际查看双编码器、前二十段包含答案的量法及词面重叠的数据集差异。

- S. Bruch、S. Gai、A. Ingber（2022 预印本，2023 期刊版）。[An Analysis of Fusion Functions for Hybrid Retrieval](https://arxiv.org/abs/2210.11934)。查阅于 2027-01-03。 作者比较词面、语义检索的名次融合与带权分数组合，参数和数据集均会影响结果。

- NIST TREC（2000）。[English Relevance Judgements](https://trec.nist.gov/data/reljudge_eng.html)。查阅于 2027-01-03。 核读题目、文件版本、相关标注和 pooling 覆盖限制。

- Elastic Search Labs（2023）。[Improving information retrieval in the Elastic Stack: Hybrid retrieval](https://www.elastic.co/search-labs/blog/improving-information-retrieval-elastic-stack-hybrid)。查阅于 2027-01-03。 作者实验对比不同窗口、常数与分数结合；仅描述所测系统。

- G. Cormack、C. Clarke、S. Büttcher（2009）。[Reciprocal Rank Fusion Outperforms Condorcet and Individual Rank Learning Methods](https://cormack.uwaterloo.ca/cormack/cormacksigir09-rrf.pdf)。查阅于 2027-01-03。 核读公式与表二，TREC 9 的人工参与系统分数高于融合。

- Elastic（在线文档）。[Reciprocal rank fusion](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion)。查阅于 2027-01-03。 核读从一开始的名次、候选窗口与最终返回条数的区别。
