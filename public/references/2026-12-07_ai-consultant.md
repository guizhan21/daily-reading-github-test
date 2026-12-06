# 实际查阅来源

- Frantar 等（2023）。[GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers](https://arxiv.org/pdf/2210.17323)。查阅日 2026-12-07。 使用校准输入与近似二阶信息降低层输出重建误差；分组和设备基准见方法与实验。

- IST-DASLab（项目说明，查阅于本期）。[Marlin: Mixed Auto-Regressive Linear](https://github.com/IST-DASLab/marlin)。查阅日 2026-12-07。 FP16 输入与 INT4 权重专用矩阵内核；作者区分压缩布局、批量、时钟与底层设备。

- Lin 等（2024 / 2026 修订）。[AWQ: Activation-aware Weight Quantization for LLM Compression and Acceleration](https://arxiv.org/html/2306.00978v6)。查阅日 2026-12-07。 显著通道与激活统计有关；等价缩放改变后续权重量化误差。

- Kwon 等（2023）。[Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/pdf/2309.06180)。查阅日 2026-12-07。 按块管理请求的动态键值缓存；固定权重、有效缓存及内存浪费须分开。
