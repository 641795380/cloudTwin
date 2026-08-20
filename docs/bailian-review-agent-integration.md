# CloudTwin × 百炼个人每日复盘 Agent 接口方案

## 1. 边界

百炼复盘 Agent 不直连 RDS，不读取全量原始陪练对话，也不计算分数。CloudTwin API 聚合当天的结构化单次评价和上一个学习日复盘，百炼只负责生成解释、总结和建议。

```text
RDS 单次评价 → CloudTwin 聚合与算分 → 百炼每日复盘 Agent → CloudTwin 校验并写回 RDS
```

## 2. 所需接口

| 方法 | 接口 | 用途 |
| --- | --- | --- |
| POST | `/api/agent/v1/users/{userId}/daily-reviews/context` | 获取当天结构化复盘输入 |
| PUT | `/api/agent/v1/users/{userId}/daily-reviews/{date}` | 保存/覆盖当天 Agent 结果 |
| POST | `/api/v1/users/{userId}/daily-reviews/generate` | CloudTwin 一键编排上下文、Agent 和写回 |
| GET | `/api/v1/users/{userId}/daily-reviews/{date}` | 用户端查询某日复盘 |
| GET | `/api/v1/users/{userId}/daily-reviews` | 查询复盘历史 |

推荐前端只调用 `/api/v1/.../generate`；前两个 `/api/agent/...` 接口只对百炼工作流开放。

## 3. 获取上下文

```http
POST /api/agent/v1/users/{userId}/daily-reviews/context
Authorization: Bearer <AGENT_TOKEN>
Content-Type: application/json
```

```json
{"reviewDate":"2026-08-20"}
```

响应包含：

- 用户岗位和英语基线；
- 当日 Session、Mission、Module 标识与标题；
- 当日每次 `evaluations` 的六维分数和文字总结；
- 优势、改进项、遗漏关键点和改进表达；
- 后端计算的当日总分、岗位分、语言分和六维聚合分；
- 上一个学习日的主复盘和六维分数；
- `sourceDataHash`。

默认不包含 `conversation_turns`。

## 4. Agent 输出 JSON

```json
{
  "summary":"今天完成了两项客户沟通训练，整体表现稳定。",
  "progressSummary":"客户应对较上一个学习日提升5分。",
  "strengths":["能够先询问需求再介绍产品"],
  "weaknesses":["专业词汇使用仍不稳定"],
  "recommendations":["复习ECS弹性扩缩容相关表达"],
  "nextLearningFocus":["专业词汇","客户追问"],
  "dimensionAnalysis":[
    {
      "code":"CUSTOMER_HANDLING",
      "isWeak":false,
      "analysis":"多次使用开放式问题，较上个学习日更主动。",
      "evidence":[{"sessionId":"session-id","feedbackType":"strength","text":"先询问需求再介绍产品"}]
    }
  ]
}
```

Agent 不返回或覆盖 `overallScore`、六维 `score`、`previousScore`、`scoreChange` 和样本数。

## 5. 保存规则

CloudTwin 后端在同一个事务中：

1. 校验 `sourceDataHash` 仍与数据库一致；
2. upsert `daily_learning_reviews`；
3. 删除并重建该复盘的六条 `daily_review_dimension_scores`；
4. 把后端计算分数和 Agent 文字合并保存；
5. 将状态改为 `COMPLETED`。

Agent 失败时保留或写入 `FAILED`，记录 `generation_error`，不能写一条0分复盘。

## 6. 鉴权和安全

- RDS 3306只允许 ECS 内网访问。
- 百炼使用独立 Bearer Token，仅允许每日复盘上下文读取和结果写回。
- 服务端根据用户所属组织做隔离，不信任调用方传入的组织 ID。
- 限制单次返回的评价明细数量和文本长度。
- 完整对话默认不发送给每日复盘 Agent。
- 保存 Agent 版本和原始 JSON，支持审计和重放。

## 7. 实现顺序

1. 完成一次真实 Challenge，确保单次评价入库。
2. 实现每日评价聚合查询与固定六维算分。
3. 实现 `context` 接口和 `sourceDataHash`。
4. 配置百炼 Agent 的固定 JSON Schema。
5. 实现结果校验、事务写回和用户查询接口。
6. 开发个人每日复盘页面。
