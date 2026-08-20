# CloudTwin 个人每日复盘数据逻辑

## 1. 定义

CloudTwin 有两种不同粒度的评价：

- **单次训练评价**：每次 Customer Challenge 结束后生成，保存在 `evaluations` 及其明细表。
- **个人每日复盘**：汇总用户一个学习日内全部成功的单次训练评价，并与上一个学习日复盘比较。

每日复盘默认不再次读取完整 `conversation_turns`。完整对话只供单次评价、审计和失败排查使用。

## 2. 数据流

```mermaid
flowchart TD
    A[Challenge 完成] --> B[单次评价 Agent]
    B --> C[evaluations]
    C --> D[evaluation_feedback_items]
    C --> E[evaluation_better_expressions]
    C --> F[当日评价聚合器]
    G[上一个学习日复盘] --> F
    H[Mission 与 Module 信息] --> F
    F --> I[每日复盘 Agent]
    I --> J[daily_learning_reviews]
    I --> K[daily_review_dimension_scores]
```

## 3. 单次评价输入

现有 `/api/cloudtwin/challenge/evaluate` 使用：

- Mission 业务背景；
- Module 标题、目标和关键点；
- 本次 Challenge 完整对话。

单次评价输出并保存六个维度：

| 分类 | 编码 | 数据库字段 | 权重 |
| --- | --- | --- | ---: |
| 岗位 | `TASK_COMPLETION` | `evaluations.task_completion` | 25% |
| 岗位 | `PROFESSIONAL_ACCURACY` | `evaluations.professional_accuracy` | 25% |
| 岗位 | `CUSTOMER_HANDLING` | `evaluations.customer_handling` | 20% |
| 语言 | `PROFESSIONAL_VOCABULARY` | `evaluations.professional_vocabulary` | 10% |
| 语言 | `FLUENCY` | `evaluations.fluency` | 10% |
| 语言 | `GRAMMAR` | `evaluations.grammar` | 10% |

综合分由后端程序按上述权重计算，不接受模型直接给出的总分或通过结论。

## 4. 每日复盘输入

对于指定 `user_id` 和 `review_date`，后端读取：

1. `users`、`employee_profiles`：用户身份与学习背景。
2. `training_sessions`：当天完成的训练会话和训练时长。
3. `missions`、`training_modules`：当天学了什么。
4. `evaluations`：当天所有成功单次评价的总分和六维分数。
5. `evaluation_feedback_items`：优势、改进项和遗漏关键点。
6. `evaluation_better_expressions`：单次评价给出的改进表达。
7. `daily_learning_reviews`、`daily_review_dimension_scores`：上一个实际学习日的复盘。

不默认读取 `conversation_turns`。只有出现评价争议、数据不足或人工审计时才按 Session 回查原始对话。

## 5. 学习日与幂等规则

- 学习日是至少存在一条训练 Session 的日期。
- 上一个学习日是当前日期之前最近一条 `COMPLETED` 日复盘，不要求是自然昨天。
- 同一用户同一天最多一条复盘，由 `(user_id, review_date)` 唯一索引保证。
- `source_data_hash` 由当日 Session/Evaluation ID、更新时间和上期复盘 ID 计算。
- 输入哈希不变时重复调用直接返回原复盘；新增评价后哈希改变，允许重新生成并更新当日记录。
- 没有成功评价时默认不生成评分复盘；评价失败不按0分计算。

## 6. 服务端聚合规则

第一版采用当天所有 `COMPLETED` 评价的算术平均：

```text
当日总分 = AVG(evaluations.overall_score)
当日某维度分 = AVG(evaluations.对应字段)
岗位汇总分 = AVG(任务完成度, 专业准确性, 客户应对)
语言汇总分 = AVG(专业词汇, 流利度, 语法)
分数变化 = 当日分 - 上一个学习日分
```

所有数字由后端计算。每日复盘 Agent 只生成：

- `summary`：当日总结；
- `progressSummary`：相对上一个学习日的变化解释；
- `strengths`：跨 Session 的主要优势；
- `weaknesses`：主要薄弱点；
- `recommendations`：改进建议；
- `nextLearningFocus`：下一学习日重点；
- 每个维度的 `analysis`、`isWeak` 和少量证据引用。

## 7. 数据表关系

```text
users
  1 ── N training_sessions
            1 ── 1 evaluations
                    1 ── N evaluation_feedback_items
                    1 ── N evaluation_better_expressions

users
  1 ── N daily_learning_reviews
            1 ── 6 daily_review_dimension_scores
```

### `daily_learning_reviews`

每天每位用户一条主记录，保存总分、岗位/语言汇总分、学习统计、总结、Agent 状态、输入哈希和原始 Agent JSON。

### `daily_review_dimension_scores`

每条已完成复盘正常包含六行：

```text
TASK_COMPLETION
PROFESSIONAL_ACCURACY
CUSTOMER_HANDLING
PROFESSIONAL_VOCABULARY
FLUENCY
GRAMMAR
```

每行保存当日分、上期分、变化值、样本数、弱项判断、分析和证据引用。

## 8. 每日复盘 Agent 输入示例

```json
{
  "user": {"id":"user-id","role":"Solution Architect","englishBaseline":"Intermediate"},
  "reviewDate": "2026-08-20",
  "computedMetrics": {
    "overallScore": 82,
    "languageScore": 78,
    "jobScore": 86,
    "sessionsCount": 3,
    "modulesCount": 2,
    "practiceSeconds": 1800,
    "dimensions": [
      {"code":"TASK_COMPLETION","score":85,"previousScore":79,"scoreChange":6,"sampleCount":3}
    ]
  },
  "sessionEvaluations": [
    {
      "sessionId":"session-id",
      "missionTitle":"印尼零售客户 ECS 技术会议",
      "moduleTitle":"需求挖掘与提问",
      "overallScore":82,
      "summary":"能够完成基本需求挖掘，但追问深度不足。",
      "strengths":["先询问需求再介绍产品"],
      "improvements":["进一步确认预算与峰值持续时间"],
      "missedKeyPoints":["预算范围"]
    }
  ],
  "previousReview": {
    "reviewDate":"2026-08-19",
    "overallScore":77,
    "summary":"专业词汇和客户追问需要加强。"
  }
}
```

## 9. 当前范围

第一版只使用代码已经生成并能入库的六个能力维度。暂不加入发音、表达结构和 D01–D10 细分能力点；将来单次评价具备可靠数据来源后，再通过新迁移扩展，不能让每日 Agent凭总结猜分。
