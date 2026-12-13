## 听读说明

【听读提示】第四章的短码和原向量可以放在不同设备上。比较内存占用时，请区分常驻内存、磁盘空间和重排时的读盘开销。

约3分55秒谈到保留原向量。放在磁盘上的全部原向量计入磁盘空间，实际载入内存的部分才计入当时的内存占用。把两种资源分开计量，才能判断短码方案在本机的代价。

# 实际查阅来源

- Douze 等（2025 修订版）。[The Faiss Library](https://arxiv.org/html/2401.08281v4)。查阅日 2026-12-14。 第3节定义完整距离真值、前若干名及范围搜索，第5和6节区分近似编码、候选访问与资源开销。论文实验不覆盖所有分布变化。

- Faiss 开发团队（线上文档）。[Faiss indexes](https://github.com/facebookresearch/faiss/wiki/Faiss-indexes)。查阅日 2026-12-14。 索引表及分区、压缩说明列出精确扫描、是否存原向量和近似距离。

- Aumüller、Bernhardsson 和 Faithfull（线上原始基准）。[ANN-Benchmarks](https://ann-benchmarks.com/index.html)。查阅日 2026-12-14。 按数据集、距离与返回个数给召回和每秒查询，附建库时间、索引大小。

- Gollapudi 等（2023）。[Filtered-DiskANN](https://harsha-simhadri.org/pubs/Filtered-DiskANN23.pdf)。查阅日 2026-12-14。 第1.1节以合格标签子集为参照，召回分母与访问范围分开。

- Faiss 开发团队（线上教程）。[Faster search](https://github.com/facebookresearch/faiss/wiki/Faster-search)。查阅日 2026-12-14。 分区教程把总列表数与查询探查数分开，并展示不同探查预算下的返回结果。

- Subramanya 等（2019）。[DiskANN: Fast Accurate Billion-point Nearest Neighbor Search on a Single Node](https://papers.neurips.cc/paper_files/paper/2019/file/09853c7fb1d3f8ee67a61b6bf4a7f8e6-Paper.pdf)。查阅日 2026-12-14。 第3.2和3.3节区分内存短码、磁盘完整向量与实际读盘代价。

- Malkov 和 Yashunin（2016；2018年修订）。[Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs](https://arxiv.org/pdf/1603.09320)。查阅日 2026-12-14。 算法二、五区分查询入口、待探索与保留集合；上层贪心和底层较宽探索的作用不同。

- Faiss 开发团队（线上文档）。[Guidelines to choose an index](https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index)。查阅日 2026-12-14。 选择依据包括查询次数、是否摊销建库、内存与所需准确程度。
