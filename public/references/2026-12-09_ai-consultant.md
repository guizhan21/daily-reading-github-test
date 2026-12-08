# 实际查阅来源

- Hinton、Vinyals、Dean（2015）。[Distilling the Knowledge in a Neural Network](https://research.google.com/pubs/archive/44873.pdf)。查阅日 2026-12-09。 原始类别分数经温度转换形成软目标，可混合真实标签监督；手写数字的缺类试验及测试集调偏置有明确边界。

- Mitchell 等（2018 预印本，2019 FAT*）。[Model Cards for Model Reporting](https://arxiv.org/abs/1810.03993)。查阅日 2026-12-09。 作者提出记录意图、评估程序和分条件表现；本书的质检任务和损失数值属于教学假设。

- Cho、Hariharan（2019）。[On the Efficacy of Knowledge Distillation](https://openaccess.thecvf.com/content_ICCV_2019/papers/Cho_On_the_Efficacy_of_Knowledge_Distillation_ICCV_2019_paper.pdf)。查阅日 2026-12-09。 固定学生的图像分类试验比较教师规模与停止阶段，教师准确率不能单独决定学生的成绩。

- Beyer 等（2022）。[Knowledge Distillation: A Good Teacher Is Patient and Consistent](https://openaccess.thecvf.com/content/CVPR2022/papers/Beyer_Knowledge_Distillation_A_Good_Teacher_Is_Patient_and_Consistent_CVPR_2022_paper.pdf)。查阅日 2026-12-09。 论文分组对照教师与学生的图像视图、增强和训练时长。结果仅适用于所考察的任务与训练设置。

- Mirzadeh 等（2019 预印本，2020 AAAI）。[Improved Knowledge Distillation via Teacher Assistant](https://arxiv.org/abs/1902.03393)。查阅日 2026-12-09。 实验让中等规模网络作为中间教师，在若干模型配对中改善学生表现。

- Reddi 等（2019 预印本，2020 ISCA）。[MLPerf Inference Benchmark](https://www.cs.toronto.edu/~pekhimenko/Papers/MLPerf_Inference-Arxiv.pdf)。查阅日 2026-12-09。 同一任务可据不同到达模式、吞吐或延迟指标考察服务。此文不提供本书工厂报价。

## 第一章编校说明

第一章学习者说“甲经常在裂纹和划痕之间犹豫”。就题中给出的一张照片，只能说甲在这张照片上把划痕排第二。要判断甲是否经常在这两类之间犹豫，需要再看多张独立照片。教师的第一名预测也需要与人工核实的真值分开。
