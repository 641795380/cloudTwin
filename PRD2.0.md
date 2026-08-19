可以。你给 Codex 的东西最好不要写成传统“产品汇报”，而是写成一份 PRD + 改造说明 + MVP边界，让它读完就知道：现有 language-tutor 哪些保留、哪些删除、最终要改成什么。

下面这版你可以直接复制给 Codex。

# CloudTwin 产品初版 PRD
Version: MVP v0.1
Date: 2026-08-19
---
# 1. 项目背景
本项目基于现有 `language-tutor` 项目进行二次开发。
现有 language-tutor 已具备基础的 AI 语言学习、对话及语音交互能力，但产品目前偏向通用语言学习，包括 IELTS、Casual Conversation、Business English 等场景。
本次改造不再定位为通用英语学习产品。
新的产品名称暂定：
# CloudTwin
CloudTwin 是一个面向企业员工国际业务场景的 AI 任务式语言训练平台。
产品核心目标不是：
> 帮助用户长期、系统地学习英语。
而是：
> 当员工即将面对一次真实的英文工作任务时，根据任务内容和截止时间，快速生成针对性的训练计划，通过 AI Coach 教学、AI Customer 模拟和能力评估，帮助员工在真实任务发生前达到 Ready 状态。
例如：
用户是一名 Solution Architect。
他收到领导通知：
> “下周三需要和一个印尼零售客户开英文技术会议，你负责介绍 ECS 弹性伸缩方案，对方是技术负责人，可能重点关注高可用和成本。”
用户将该需求输入 CloudTwin。
CloudTwin 自动完成：
工作任务解析
→ 训练计划生成
→ 针对性学习
→ 客户模拟
→ 能力评估
→ 动态调整训练计划
→ 最终任务模拟
---
# 2. 产品核心原则
## 2.1 Mission First
CloudTwin 的核心单位不是：
- Course
- Lesson
- IELTS Topic
- Casual Conversation
而是：
# Mission
Mission 代表一个真实工作任务。
例如：
- 与海外客户进行 ECS 技术交流
- 给欧洲客户做 AI 产品 Presentation
- 参加英文售前会议
- 进行英文需求调研
- 回答海外客户技术问题
所有学习行为围绕 Mission 展开。
---
# 3. 产品数据层级
产品采用三级结构：
Employee
↓
Mission
↓
Module
---
## 3.1 Employee
Employee 是长期存在的用户画像。
主要字段：
- Name
- Role
- Department（Optional）
- English Baseline
- Strengths
- Weaknesses
- Historical Performance
- Completed Missions
示例：
Name:
Alex Wang
Role:
Solution Architect
English Level:
B1
Strengths:
- Product Introduction
Weaknesses:
- Technical Q&A
- Professional Vocabulary
MVP 阶段不需要复杂用户画像系统。
可以先使用 Mock Data / Local Storage。
---
## 3.2 Mission
Mission 代表一个真实业务任务。
建议数据结构：
```typescript
interface Mission {
  id: string;
  title: string;
  deadline: string;
  userRole: string;
  meetingType: string;
  customerCompany?: string;
  customerRegion?: string;
  customerIndustry?: string;
  customerRole?: string;
  products: string[];
  topics: string[];
  rawRequirement: string;
  status:
    | "active"
    | "completed";
  progress: number;
}

示例：

{
  "title": "Indonesia Retail ECS Meeting",
  "deadline": "2026-08-26",
  "userRole": "Solution Architect",
  "meetingType": "Technical Meeting",
  "customerRegion": "Indonesia",
  "customerIndustry": "Retail",
  "customerRole": "Technical Lead",
  "products": ["ECS"],
  "topics": [
    "Elastic Scaling",
    "High Availability",
    "Pricing"
  ],
  "progress": 42
}

⸻

3.3 Module

Mission 被拆分为多个能力训练 Module。

Module 不是按照固定学习时间划分，而是按照：

用户完成真实业务任务需要具备的能力

进行划分。

示例 Mission：

Indonesia Retail ECS Meeting

可以生成：

1. Opening & Self Introduction
2. Introduce Alibaba Cloud
3. Introduce ECS
4. Explain Elastic Scaling
5. Explain High Availability
6. Pricing & Cost Discussion
7. Requirement Discovery
8. Technical Q&A
9. Objection Handling
10. Full Meeting Simulation

建议结构：

interface TrainingModule {
  id: string;
  missionId: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  status:
    | "locked"
    | "available"
    | "learning"
    | "passed"
    | "review";
  priority:
    | "normal"
    | "recommended"
    | "high";
  learningObjectives: string[];
  keyPoints: string[];
}

⸻

4. 产品主流程

完整用户流程：

首次进入
↓
Employee Profile
↓
My Missions
↓
New Mission
↓
输入真实工作需求
↓
AI Analyze Mission
↓
用户确认结构化信息
↓
Generate Training Plan
↓
生成 Module Map
↓
进入 Module
↓
Learn with Coach
↓
用户点击 I’m Ready
↓
Customer Challenge
↓
Evaluation
↓
程序判断 Pass / Review
↓
更新 Mission Progress
↓
继续下一 Module
↓
Full Mission Simulation
↓
Final Readiness Report

⸻

5. 首页：My Missions

删除原 language-tutor 首页中的：

* IELTS
* Casual Conversation
* 通用语言学习模式选择

新的首页核心为：

My Missions

建议页面结构：

⸻

Good Afternoon, Alex

Prepare for real conversations.
Perform with confidence.

[ + New Mission ]

⸻

ACTIVE MISSION

Indonesia Retail Client
ECS Technical Meeting

7 days left

Mission Readiness
████████░░░░ 42%

Next Training

Explain Elastic Scaling

[ Continue Training ]

⸻

OTHER MISSIONS

Europe AI Presentation
12 days left
20%

⸻

MVP 阶段至少支持一个 Mission。

如果实现成本低，可以支持多个 Mission Card。

⸻

6. New Mission

这是产品最重要的 AI 功能入口之一。

页面标题：

What are you preparing for?

Subtitle:

Tell CloudTwin about your upcoming work task.

提供一个较大的自然语言输入框。

Placeholder 示例：

“Next Wednesday I need to meet with an Indonesian retail customer. I will introduce our ECS elastic scaling solution. The customer is a technical lead and may ask about high availability and pricing.”

同时必须支持中文输入。

例如：

“下周三我要和一个印尼零售客户开英文技术会议，我作为 SA 介绍 ECS 弹性伸缩方案，对方是技术负责人，可能重点关注高可用和价格。”

按钮：

Analyze My Mission

⸻

7. AI Mission Parser

用户提交需求后调用 LLM。

LLM 不直接输出自然语言。

必须优先输出结构化 JSON。

目标 Schema：

{
  "title": "",
  "deadline": "",
  "userRole": "",
  "meetingType": "",
  "customerCompany": "",
  "customerRegion": "",
  "customerIndustry": "",
  "customerRole": "",
  "products": [],
  "topics": []
}

如果某些信息无法确定：

使用 null 或空数组。

禁止模型自行虚构客户信息。

⸻

8. Mission Confirmation

AI 分析后进入确认页面。

页面以卡片/Tag形式展示：

Deadline
Aug 26

My Role
Solution Architect

Meeting
Technical Meeting

Customer
Indonesia / Retail

Counterpart
Technical Lead

Product
ECS

Key Topics
Elastic Scaling
High Availability
Pricing

所有信息最好允许用户修改。

底部：

[ Confirm & Generate Plan ]

⸻

9. Training Plan

确认 Mission 后，LLM 根据：

* Mission
* Deadline
* Employee Profile
* English Baseline

生成 Training Modules。

注意：

底层按照 Module 管理。

前端可以按照 Day 分配。

例如：

DAY 1

✓ Opening & Self Introduction
● Introduce ECS

DAY 2

○ Explain Elastic Scaling
○ High Availability

DAY 3

○ Pricing & Cost

DAY 4

○ Requirement Discovery

DAY 5

○ Technical Q&A

DAY 6

○ Objection Handling

DAY 7

○ Full Meeting Simulation

不要把“学习30分钟”作为完成标准。

estimatedMinutes 只作为建议。

Module 是否完成由 Challenge 决定。

⸻

10. Module Detail

进入一个 Module 后显示：

Title

Explain Elastic Scaling

Objective

Explain elastic scaling clearly to a technical customer and respond to common workload questions.

Estimated

15 min

Key Skills

* Explain automatic scaling
* Describe workload scenarios
* Use professional vocabulary
* Respond to customer follow-up questions

两个主要入口：

[ Learn with Coach ]

[ Start Challenge ]

用户允许直接 Challenge。

不强制完成 Learn。

⸻

11. Learn with Coach

这是教学模式。

AI Role：

AI Coach

Coach 的职责：

1. 教用户如何完成当前 Module
2. 提供专业英文表达
3. 允许中文解释
4. 对用户表达进行纠错
5. 提供 Hint
6. 推荐更专业的表达
7. 鼓励用户用自己的话重新表达
8. 根据用户水平调整难度

例如：

Coach：

“A natural way to explain elastic scaling is:

‘Elastic scaling allows computing resources to automatically adjust according to workload demand.’

Now try explaining it in your own words.”

用户：

“When traffic become high, ECS can automatically add more server.”

Coach：

“Good idea. A more professional version would be:

‘When traffic increases, ECS can automatically scale out computing resources to handle the additional workload.’

Try again without looking at the example.”

⸻

12. Customer Challenge

用户点击：

I’m Ready

或：

Start Challenge

进入 Customer Challenge。

AI Role 从：

Coach

切换为：

Customer

Customer Mode 原则：

* 默认使用英语
* 不主动教学
* 不直接提供答案
* 不实时纠正语法
* 模拟真实客户
* 根据用户回答继续追问
* 根据 Mission Context 提问
* 根据当前 Module 测试能力

例如：

Customer：

“Our traffic can increase fivefold during promotional campaigns. How would your solution handle sudden workload spikes?”

用户回答。

Customer 可以继续：

“How quickly can the additional resources be provisioned?”

Challenge 不应该变成固定题库。

允许 LLM 根据上下文自然追问。

⸻

13. Challenge Completion

每个 Module 应预设需要测试的能力点。

例如：

Explain Elastic Scaling：

1. Explain what elastic scaling is
2. Explain scaling-out scenario
3. Explain customer benefit
4. Use correct professional terminology
5. Handle at least one follow-up question

达到一定交互轮数或能力点覆盖完成后：

结束 Challenge。

进入 Evaluation。

⸻

14. Evaluation

Evaluation 可以继续使用 LLM。

但是：

LLM 负责评价。

程序负责判断是否通过。

LLM 返回：

{
  "taskCompletion": 85,
  "professionalAccuracy": 88,
  "professionalVocabulary": 76,
  "fluency": 81,
  "grammar": 84,
  "customerHandling": 72,
  "keyPoints": {
    "covered": [
      "automatic scaling",
      "workload changes"
    ],
    "missing": [
      "scaling policy"
    ]
  },
  "strengths": [
    "Clear explanation of workload changes"
  ],
  "improvements": [
    "Explain scaling policies more precisely"
  ],
  "betterExpressions": [
    {
      "original": "The server can become more when traffic is high.",
      "better": "Compute capacity can automatically scale out as workload demand increases.",
      "reason": "More professional and technically precise."
    }
  ]
}

⸻

15. Pass / Review

禁止直接采用 LLM 输出的：

“You passed.”

最终判断使用程序规则。

MVP 示例：

const passed =
  evaluation.taskCompletion >= 80 &&
  evaluation.professionalAccuracy >= 75 &&
  evaluation.professionalVocabulary >= 70;

通过：

Module Passed ✓

未通过：

Review Recommended

提供：

[ Practice Again ]

[ Back to Coach ]

⸻

16. Session Review

Review 页面不要只评价英语。

需要分成两个层级。

Job Capability

Task Completion
85

Professional Accuracy
88

Customer Handling
72

Language

Professional Vocabulary
76

Fluency
81

Grammar
84

然后展示：

Strengths

Areas to Improve

Better Expressions

Key Points Missed

⸻

17. Mission Readiness

每完成一个 Module，更新 Mission Progress。

最简单 MVP：

progress =
passedModules / totalModules * 100

前端表达统一使用：

Mission Readiness

例如：

62% → 69%

而不是：

Course Progress

或：

English Level Progress

因为产品最终关心的是：

用户是否已经准备好完成这次工作任务。

⸻

18. Dynamic Training Plan

MVP 不需要复杂 AI Scheduling。

使用简单规则即可。

例如：

如果：

professionalVocabulary < 70

则：

Vocabulary / Expression 相关 Module 标记：

Recommended

如果：

customerHandling < 70

则：

Technical Q&A / Objection Handling 标记：

High Priority

页面提示：

Training Plan Updated

Based on your latest performance, we’ve prioritized Technical Q&A.

不要重新生成整个 Mission Plan。

只调整：

* Priority
* Difficulty
* Module Order
* Recommended Practice

⸻

19. Full Mission Simulation

Training Plan 最后一个 Module：

Full Mission Simulation

与普通 Module Challenge 不同。

这里 AI Customer 综合测试整个 Mission。

例如：

Opening
↓
Requirement Discovery
↓
Product Introduction
↓
Technical Question
↓
Pricing Question
↓
Objection
↓
Closing

完成后生成：

Final Readiness Report

示例：

Mission Readiness

87%

READY

Strong Areas:

* Product Introduction
* Elastic Scaling
* High Availability

Needs Attention:

* Pricing Questions
* Objection Handling

⸻

20. AI Prompt Architecture

不要把所有功能写进一个 System Prompt。

至少逻辑上拆分成四类 Prompt。

Prompt A — Mission Parser

职责：

自然语言需求
→
结构化 Mission JSON

⸻

Prompt B — Training Planner

职责：

Mission + User Profile
→
Training Module Plan

⸻

Prompt C — Coach

职责：

围绕当前 Module 教学。

⸻

Prompt D — Customer Simulator

职责：

模拟真实客户并进行 Challenge。

⸻

Prompt E — Evaluator

职责：

Conversation History
+
Mission
+
Module Objectives

→

Evaluation JSON

如果当前架构不方便拆多个 Agent：

可以继续使用同一个 LLM API。

只需要切换 System Prompt。

MVP 不要求真正的 Multi-Agent Architecture。

⸻

21. Knowledge Base

CloudTwin 不负责重新教授员工云计算基础知识。

Knowledge Base 的主要服务对象是 AI。

作用：

提供专业 Ground Truth。

未来知识库内容包括：

* Product Definition
* Product Capabilities
* Product Limitations
* Technical Terminology
* Typical Use Cases
* Customer FAQs
* Standard English Expressions
* Sales / SA Best Practices

例如：

ECS
Elastic Scaling
OSS
RDS
ACK
Model Studio
PAI
etc.

MVP 阶段：

如果没有 RAG，可以使用 Mock Knowledge / Prompt Context。

不要为了 RAG 阻塞主流程。

⸻

22. Voice Capability

如果原 language-tutor 已经存在：

STT
↓
LLM
↓
TTS

必须优先复用。

不要重新实现语音系统。

Coach 和 Customer Challenge 都尽量继续支持：

* Text Input
* Voice Input
* Voice Output

尤其 Customer Challenge 应优先保留 Voice。

因为真实工作场景本质上是口语沟通。

⸻

23. UI / UX Direction

CloudTwin 不应该继续保持传统：

“英语学习 App”

视觉感觉。

需要更像：

AI Enterprise Productivity Tool

设计关键词：

* Professional
* Minimal
* Enterprise
* AI-native
* Modern
* Clean
* Premium

减少：

* 卡通英语学习元素
* 游戏化积分
* IELTS 图标
* Casual Chat 图标
* 大量 Emoji
* 儿童化语言学习 UI

强调：

* Mission
* Deadline
* Readiness
* Business Context
* Capability
* AI Analysis

⸻

24. 原 language-tutor 功能处理

REMOVE

删除或禁用：

* IELTS
* IELTS Speaking
* IELTS Writing
* Casual Conversation
* Casual Chat
* General Topic Practice
* 通用语言模式选择页
* 与 Mission 无关的随机话题
* 与考试相关的 Band Score
* IELTS-specific Prompt
* IELTS-specific Evaluation

⸻

KEEP

尽可能保留：

* LLM API
* Chat UI
* Voice Input
* STT
* TTS
* Audio Playback
* Conversation History
* Existing Authentication
* Existing UI Components
* Loading / Streaming Logic
* Error Handling
* API Infrastructure

⸻

MODIFY

Business English
→
Mission-based Training

Tutor
→
AI Coach

Conversation Partner
→
AI Customer

Lesson
→
Module

Course Progress
→
Mission Readiness

Language Feedback
→
Language + Job Capability Evaluation

Scenario
→
Mission Context

⸻

25. MVP 页面

第一阶段只要求以下页面：

1. My Missions
2. New Mission
3. Mission Analysis / Confirmation
4. Training Plan
5. Module Detail
6. Coach
7. Customer Challenge
8. Session Review

如果时间允许：

9. Initial Assessment
10. Employee Profile
11. Final Readiness Report

HR Dashboard 暂时不做。

⸻

26. MVP Demo Scenario

为了开发和测试，默认内置以下 Demo。

User:

Alex Wang

Role:

Solution Architect

English:

B1

Input:

“下周三我要和一个印尼零售客户开英文技术会议，我作为 SA 介绍 ECS 弹性伸缩方案，对方是技术负责人，可能重点关注高可用和价格。”

Expected Mission:

Indonesia Retail ECS Technical Meeting

Deadline:

7 days

Topics:

* ECS
* Elastic Scaling
* High Availability
* Pricing

Expected Modules:

1. Opening & Self Introduction
2. Introduce Alibaba Cloud
3. Introduce ECS
4. Explain Elastic Scaling
5. Explain High Availability
6. Pricing & Cost Discussion
7. Requirement Discovery
8. Technical Q&A
9. Objection Handling
10. Full Meeting Simulation

Demo 重点展示：

New Mission
↓
AI Analyze
↓
Generate Plan
↓
Explain Elastic Scaling
↓
Learn with Coach
↓
I’m Ready
↓
Customer Challenge
↓
Evaluation
↓
Module Passed
↓
Mission Readiness increases

⸻

27. MVP 成功标准

第一版不要追求功能数量。

只要下面这条链路完整跑通，即视为 MVP 成功：

真实工作需求
↓
AI理解任务
↓
AI生成针对性训练计划
↓
AI Coach教学
↓
AI Customer模拟
↓
AI Evaluation
↓
程序判断掌握程度
↓
更新Mission Readiness

最重要的是完整闭环。

⸻

28. 开发原则

这是一个基于现有 language-tutor 的改造项目。

因此开发时遵守：

Rule 1

不要重写已经工作的基础能力。

优先复用现有：

Chat / Voice / LLM / TTS / STT / Streaming。

Rule 2

先删除 IELTS 和 Casual Conversation。

不要继续维护与新产品无关的逻辑。

Rule 3

优先改产品信息架构和 Prompt。

而不是底层技术架构。

Rule 4

不要为了 Multi-Agent、RAG、Memory 等高级功能阻塞 MVP。

第一版允许：

Same LLM
+
Different System Prompts

Rule 5

所有 AI 结构化任务尽量使用 JSON Schema。

例如：

Mission Parser
Training Planner
Evaluator

Rule 6

AI 负责：

Understand
Generate
Simulate
Evaluate

程序负责：

State
Progress
Pass/Fail
Navigation
Persistence

Rule 7

任何修改首先保证：

现有项目可以正常运行。

避免一次性大规模重构。

⸻

29. Codex 第一阶段任务

请首先阅读完整现有 language-tutor repository。

不要立即进行大规模代码修改。

第一步输出：

A. Existing Architecture

说明：

* Frontend framework
* Backend framework
* Routes
* Main components
* LLM integration
* Voice/STT/TTS integration
* Data/state management
* IELTS implementation location
* Casual Conversation implementation location
* Business English implementation location

B. Reusable Components

列出哪些现有组件可以直接用于 CloudTwin。

C. Components / Routes to Remove

明确 IELTS 和 Casual Conversation 对应代码位置。

D. CloudTwin Migration Plan

根据本 PRD，给出最小侵入式迁移方案。

按照：

Phase 1
Phase 2
Phase 3

排序。

E. Proposed File Changes

列出：

CREATE
MODIFY
DELETE / DISABLE

对应文件。

F. Risks

指出哪些修改可能破坏现有：

* Voice
* Streaming
* LLM
* State
* Routing

⸻

30. IMPORTANT — DO NOT IMPLEMENT EVERYTHING IMMEDIATELY

完成 repository analysis 后：

先输出迁移方案。

优先实施：

Phase 1:
Remove IELTS / Casual
+
My Missions
+
New Mission
+
Mission Parser
+
Training Plan

确认主流程正常后再实施：

Phase 2:
Coach
+
Customer Challenge
+
Evaluation

最后：

Phase 3:
Dynamic Plan
+
Final Simulation
+
Polish

目标不是重新开发一个产品。

目标是：

Transform the existing language-tutor into CloudTwin with minimum architectural disruption.

我建议你**不要只把这一大段扔给 Codex 然后说“开始改”**。最稳的做法是第一轮只让它读仓库和做 migration plan，尤其你们现在已经有能跑的 `language-tutor`，最怕 Codex 一上来把语音链路、路由和状态管理一起重构了。
第一轮最后一句你就再加：
> **Do not write code yet. Inspect the entire repository first, map the current architecture against this PRD, and give me a file-level migration plan. We will implement it phase by phase. Preserve all currently working voice, STT, TTS, streaming, and LLM capabilities unless modification is absolutely necessary.**
等它把**现有项目目录 + 修改计划**吐给你，你可以直接把 Codex 的回复发给我。到时候我能继续帮你判断**哪些该改、哪些别让它碰，然后给第二轮真正执行修改的 Prompt**。这样比直接让 Codex 一把梭安全得多。