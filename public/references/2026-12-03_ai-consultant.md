# 实际查阅资料

- Zhong 等，2024。[DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving](https://www.usenix.org/conference/osdi24/presentation/zhong-yinmin)。查阅日期 2026-12-03。 分别报告首词与逐词服务目标；分阶段放置需考虑连接带宽和资源比例。

- Agrawal 等，2024。[Taming Throughput-Latency Tradeoff in LLM Inference with Sarathi-Serve](https://arxiv.org/abs/2403.02310)。查阅日期 2026-12-03。 把输入预处理分块与正在进行的续写合批，考察负载、延迟及吞吐取舍。

- MLCommons，动态基准，版本见查阅日。[MLPerf Inference: Datacenter](https://mlcommons.org/benchmarks/inference-datacenter/)。查阅日期 2026-12-03。 基准按 Server 和 Offline 场景区分负载生成、质量约束与性能度量。

- Yu 等，2022。[Orca: A Distributed Serving System for Transformer-Based Generative Models](https://www.usenix.org/conference/osdi22/presentation/yu)。查阅日期 2026-12-03。 可在迭代边界改变一批请求的成员，解决末个长请求阻塞换批的问题。

- Kwon 等，2023。[Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/html/2309.06180)。查阅日期 2026-12-03。 逐词增长的中间状态、固定预留导致的浪费、分块管理与调度共同影响并发容量。

- vLLM 项目，动态文档，版本见查阅日。[Automatic Prefix Caching](https://docs.vllm.ai/en/stable/features/automatic_prefix_caching/)。查阅日期 2026-12-03。 复用相同前缀的计算，主要节省预处理。官方区分输入和后续生成，也说明命中条件。

- Zheng 等，2023 预印本，2024 会议版。[SGLang: Efficient Execution of Structured Language Model Programs](https://arxiv.org/abs/2312.07104)。查阅日期 2026-12-03。 第三节说明前缀对应中间状态、分支重用与淘汰，共享后缀不是相同的缓存条件。

补充核查资料。NVIDIA AIPerf，动态文档。[AIPerf Metrics Reference](https://docs.nvidia.com/aiperf/dev/reference/ai-perf-metrics-reference)。查阅日期 2026-12-03。说明首个内容块、词元总数与同一包捆绑多词时的间隔分母。
