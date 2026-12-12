## 听读说明

【听读提示】单卡容量决定能否放下全部专家。分派次数相同，还要看实际工作时间才能判断设备利用率。

第一章约2分51秒说到把未选专家放在其他显卡或主机内存，沿用本例单卡只有六十亿字节、全套权重需要八十八亿字节的条件。显存够用时，八组都能留在同一张卡上。第二章算例的四个路由分数为六、三、一、零，取值都大于或等于零。第四章结尾的均衡指各专家分到的位置数相同，设备仍可能一同等待。判断利用率要测每张卡在观察时段内实际工作的时间。

# 实际查阅来源

- Mistral AI／Jiang 等（2024）。[Mixtral of Experts](https://arxiv.org/html/2401.04088)。查阅日 2026-12-13。 第2节列每层八选二，第5节用不同语料、位置及相邻词元实查路由；频数不能认定因果专长。

- Fedus、Zoph、Shazeer（2022）。[Switch Transformers](https://jmlr.org/papers/volume23/21-0998/21-0998.pdf)。查阅日 2026-12-13。 图2、3区分单路由、每专家容量、跳过专家计算的残差支路与补齐开销。

- Shazeer 等（2017）。[Outrageously Large Neural Networks](https://arxiv.org/abs/1701.06538)。查阅日 2026-12-13。 第2至4节解释稀疏加权、分布式带宽和训练失衡，分开监督门权重总量与样本负载。

- Rajbhandari 等（2022）。[DeepSpeed-MoE](https://arxiv.org/abs/2201.05596)。查阅日 2026-12-13。 在具体设备、并行安排和对照实现上测吞吐与延迟；区分常驻模型体积与跨设备通信。

- Mistral AI（2023-12-11）。[Mixtral 8x7B: A high-quality sparse mixture of experts](https://mistral.ai/news/mixtral-8x7b)。查阅日 2026-12-13。 模型发布方明确说明每层的选择以及约四百七十亿总量、每个词元约一百三十亿活动量。

- Microsoft Research（2022）。[DeepSpeed: Advancing MoE inference and training to power next-generation AI scale](https://www.microsoft.com/en-us/research/blog/deepspeed-advancing-moe-inference-and-training-to-power-next-generation-ai-scale/)。查阅日 2026-12-13。 图5及系统说明区分专家并行、派送与设备拓扑，作为通信机制的一手技术说明。

- Lewis 等（2021）。[BASE Layers: Simplifying Training of Large, Sparse Models](https://proceedings.mlr.press/v139/lewis21a/lewis21a.pdf)。查阅日 2026-12-13。 第3节训练时作等量分配；推理时单例按分数走，并没有同时训练多个人类专科。

- Gale 等（2023）。[MegaBlocks: Efficient Sparse Training with Mixture-of-Experts](https://arxiv.org/abs/2211.15841)。查阅日 2026-12-13。 块稀疏训练能处理动态负载，用特定硬件实测说明丢弃并非稀疏结构的定义。

- Gale 等／MLSys（2023）。[MegaBlocks: Efficient Sparse Training with Mixture-of-Experts](https://proceedings.mlsys.org/paper_files/paper/2023/file/5a54f79333768effe7e8927bcccffe40-Paper-mlsys2023.pdf)。查阅日 2026-12-13。 原研究的丢弃、固定补齐及块稀疏动态计算比较；训练结果针对其实现。

- Zoph 等（2022）。[ST-MoE: Designing Stable and Transferable Sparse Expert Models](https://arxiv.org/abs/2202.08906)。查阅日 2026-12-13。 第7节及表13观察特定编码器专家与标点、词类等局部形式有关，不能替另一模型认定行业能力。

- MLCommons（查阅时的公开规则）。[MLPerf Inference Rules](https://github.com/mlcommons/inference_policies/blob/master/inference_rules.adoc)。查阅日 2026-12-13。 系统性能按特定场景、质量及延迟要求评估；业务教学题未声称运行该基准。
