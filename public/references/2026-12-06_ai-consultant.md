# 实际查阅来源

- Yaniv Leviathan、Matan Kalman、Yossi Matias（2023）。[Fast Inference from Transformers via Speculative Decoding](https://proceedings.mlr.press/v202/leviathan23a/leviathan23a.pdf)。查阅日 2026-12-06。 算法一给出连续前缀验证、补抽和全收后的下一词。性能模型的常数成本及同分布假设只适用于其推导。

- Charlie Chen 等（2023）。[Accelerating Large Language Model Decoding with Speculative Sampling](https://arxiv.org/pdf/2302.01318)。查阅日 2026-12-06。 以修改的拒绝抽样校正分布；Chinchilla 70B 的特定分布式测量报告解码加速，受硬件数值精度约束。

- Talor Abramovich 等（2026）。[SPEED-Bench: A Unified and Diverse Benchmark for Speculative Decoding](https://arxiv.org/abs/2604.09557)。查阅日 2026-12-06。 报告数据类型和请求批量改变吞吐与合适的起草长度。随机输入可能高估表现。

- Intel Labs 与 Hugging Face（2024）。[Faster Assisted Generation with Dynamic Speculation](https://huggingface.co/blog/dynamic_speculation_lookahead)。查阅日 2026-12-06。 作者比较固定及动态起草长度，按助手置信度停草稿；事后才知道的理想长度只能作对照。
