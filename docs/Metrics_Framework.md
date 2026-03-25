# 社区 IM 产品评估指标框架

## 目录
- [1. 指标框架概述](#1-指标框架概述)
- [2. 北极星指标定义](#2-北极星指标定义)
- [3. HEART / AARRR 指标体系详述](#3-heart--aarrr-指标体系详述)
- [4. 功能级评估指标](#4-功能级评估指标)
- [5. 指标监测计划](#5-指标监测计划)

## 1. 指标框架概述
本框架用于评估社区 IM 产品是否真正形成**高频互动、稳定秩序和可持续留存**。指标设计遵循以下原则：
- 优先衡量互动深度，而非表面访问量。
- 指标口径与 PRD 中的事件埋点保持一致。
- 同时覆盖增长、体验、治理与稳定性。

## 2. 北极星指标定义
### 2.1 指标名称
**周活跃用户的人均有效互动次数**

### 2.2 定义
在统计周期内，满足“至少一次登录且至少一次会话互动”的用户，被视为有效活跃用户。  
人均有效互动次数 = 有效互动总次数 / 有效活跃用户数

### 2.3 有效互动口径
以下动作计入有效互动：
- 发送文本消息
- 发送语音消息
- 发送带附件消息
- 回复消息
- 在群聊中发言

## 3. HEART / AARRR 指标体系详述

### 3.1 HEART 框架
| 维度 | 核心问题 | 核心指标 |
| --- | --- | --- |
| Happiness | 用户是否觉得体验顺手且有氛围 | 会话停留时长、举报率、设置中通知关闭率 |
| Engagement | 用户是否持续参与沟通 | 人均有效互动次数、群聊参与率、私聊发起率 |
| Adoption | 新功能是否被用起来 | 语音消息使用率、资料页打开率、群资料访问率 |
| Retention | 用户是否愿意回来 | 次日留存、7 日留存、连续活跃天数 |
| Task Success | 关键任务是否顺利完成 | 登录成功率、发消息成功率、上传成功率、重连恢复率 |

### 3.2 AARRR 框架
| 阶段 | 关注点 | 指标 |
| --- | --- | --- |
| Acquisition | 用户是否成功进入产品 | 邀请转化率、登录完成率 |
| Activation | 用户是否快速完成首个关键动作 | 首日建联率、首日发言率 |
| Retention | 用户是否持续回来互动 | 3 日/7 日留存、周活跃率 |
| Revenue | 是否具备未来商业化基础 | 暂不纳入首版硬指标 |
| Referral | 用户是否愿意带来他人 | 暂以邀请接受率、被邀请用户活跃率做早期观测 |

## 4. 功能级评估指标
| 功能模块 | 指标 | 定义 | MVP 目标 |
| --- | --- | --- | --- |
| 登录 | login_success_rate | 登录成功次数 / 登录尝试次数 | >= 95% |
| 会话首页 | conversation_open_rate | 打开会话用户数 / 活跃用户数 | >= 85% |
| 私聊 | direct_message_initiation_rate | 发起私聊用户数 / 活跃用户数 | >= 45% |
| 群聊 | group_participation_rate | 群聊发言用户数 / 活跃用户数 | >= 60% |
| 发消息 | message_send_success_rate | 成功消息数 / 尝试发送数 | >= 98% |
| 上传 | attachment_upload_success_rate | 成功上传数 / 上传尝试数 | >= 97% |
| 状态同步 | reconnect_recovery_success_rate | 重连后成功恢复消息流的会话数 / 重连会话数 | >= 95% |
| 撤回 | recall_completion_rate | 撤回成功数 / 撤回尝试数 | >= 95% |
| 治理 | report_resolution_median | 举报处理完成中位耗时 | < 24h |

## 5. 指标监测计划
### 5.1 事件埋点清单
| 事件名 | 触发时机 | 关键属性 |
| --- | --- | --- |
| login_success | 登录成功 | userId |
| conversation_list_view | 会话首页曝光 | userId |
| conversation_open | 打开会话 | userId, conversationId, type |
| message_send_attempt | 尝试发送消息 | userId, conversationId, messageType |
| message_send_success | 消息发送成功 | userId, conversationId, messageType |
| message_send_fail | 消息发送失败 | userId, conversationId, reason |
| attachment_upload_success | 上传成功 | userId, fileType, size |
| attachment_upload_fail | 上传失败 | userId, fileType, reason |
| message_recall | 消息撤回 | userId, conversationId |
| report_submit | 举报提交 | userId, targetType, targetId |

### 5.2 看板频率
| 看板 | 频率 | 用途 |
| --- | --- | --- |
| 稳定性看板 | 每日 | 排查登录、上传、消息发送与同步异常 |
| 互动深度看板 | 每周 | 判断社区是否形成持续互动 |
| 留存看板 | 每周 | 评估首周留存质量 |
| 治理看板 | 每周 | 跟踪举报量、处理时效与社区风险 |

### 5.3 责任分工建议
| 角色 | 责任 |
| --- | --- |
| 产品经理 | 指标定义、周报解读、迭代优先级调整 |
| 前端工程师 | 埋点接入、上报校验 |
| 后端工程师 | 事件落库、指标口径统一 |
| 运营/群主 | 举报处理与社区活跃复盘 |
