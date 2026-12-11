## 听读说明

【听读提示】第一章的“书”恰好是一个码点，一个看得见的字形也可能由多个码点组成。第五章请区分论文的加法试验与本书的编码测量。

第一章约1分10秒，以“书”为例说明计数。像 é 这样的字形可以存成一个码点，也可以存成字母加组合重音。第五章约2分11秒，“离线测量仅测编码”指本书使用两份分词器文件的复算。Singh 和 Strouse 的原研究另有七至九位整数加法的模型答题试验。

# 实际查阅来源

- OpenAI（查阅本期）。[tiktoken repository and educational implementation](https://github.com/openai/tiktoken)。查阅日 2026-12-12。 字节对编码、词表身份与可逆表示；本书离线数值使用另列的两个固定文件。

- OpenAI community 模型档案（查阅本期）。[GPT-2 public tokenizer configuration](https://huggingface.co/openai-community/gpt2/resolve/main/tokenizer.json)。查阅日 2026-12-12。 直接获取公开分词器文件，以本期保存的摘要校核。相同文本逐条编码、解码并记录，不调用模型。

- Qwen 团队（查阅本期）。[Qwen2.5-0.5B tokenizer configuration](https://huggingface.co/Qwen/Qwen2.5-0.5B/resolve/main/tokenizer.json)。查阅日 2026-12-12。 读取公开词表与实际规范化配置；本期逐条测量见随书离线复算记录。

- Kudo 与 Richardson（2018）。[SentencePiece: A simple and language independent subword tokenizer and detokenizer for Neural Text Processing](https://aclanthology.org/D18-2012/)。查阅日 2026-12-12。 作者说明直接用原始句子训练的工具。算法名不足以确定一份已训练模型的实际切分。

- Google SentencePiece 项目（查阅本期）。[SentencePiece documentation](https://github.com/google/sentencepiece)。查阅日 2026-12-12。 工具说明原句训练、空格、模型配置与规范化。

- Sennrich、Haddow 与 Birch（2016）。[Neural Machine Translation of Rare Words with Subword Units](https://aclanthology.org/P16-1162.pdf)。查阅日 2026-12-12。 阅读方法、算法和英德、英俄翻译实验。子词合并能表示新组合，本文的汉字词例是教学推演。

- Petrov 等（2023）。[Language Model Tokenizers Introduce Unfairness Between Languages](https://arxiv.org/pdf/2305.15425)。查阅日 2026-12-12。 平行文本不同语言与分词器的长度比、参照语言与服务约束。极值受语料和实现限制。

- Hugging Face（查阅本期）。[Padding and truncation](https://huggingface.co/docs/transformers/main/pad_truncation)。查阅日 2026-12-12。 文档说明填充、截断、成对输入与最大长度的可选行为，不代表特定服务已启用。

- Liu 等（2024）。[Lost in the Middle: How Language Models Use Long Contexts](https://aclanthology.org/2024.tacl-1.9/)。查阅日 2026-12-12。 阅读多文档问答、键值提取和相关信息位置变化的实验与范围。

- Singh 与 Strouse（2024）。[Tokenization counts: the impact of tokenization on arithmetic in frontier LLMs](https://arxiv.org/abs/2402.14903)。查阅日 2026-12-12。 比较若干 GPT 模型七至九位整数加法和数字分组方向；可见格式改变，不能外推所有模型。
