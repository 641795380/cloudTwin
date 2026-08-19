# Plan 006：Language Tutor → CloudTwin MVP 迁移计划

> 状态：PHASE 2 IMPLEMENTED（Coach、Customer Challenge、Evaluation 与 Readiness 闭环已完成）
> 依据：`PRD2.0.md` MVP v0.1，2026-08-19
> 原则：最小侵入、分阶段迁移；保留已工作的录音、STT、TTS、播放、会话历史、API 与错误处理能力。

## 1. 迁移目标与边界

目标是把当前通用英语陪练产品转换成以真实工作任务为中心的 CloudTwin：

```text
工作需求 → Mission 解析 → Training Plan → Coach 教学
→ Customer Challenge → Evaluation → 程序判定 → Mission Readiness
```

MVP 不包含：认证、数据库、HR Dashboard、复杂调度、多 Agent 框架、正式 RAG、跨设备同步和复杂员工画像。MVP 使用版本化 Local Storage；后端继续保持无状态。

本计划不实施产品代码，不删除现有功能，只规定后续实施顺序与文件范围。

## 2. A — Existing Architecture

### 2.1 工程结构

- Nx 22 + pnpm workspace monorepo。
- `apps/web`：Next.js 16 App Router、React 19、Tailwind CSS 4、Lucide、项目内 UI primitives。
- `apps/api`：NestJS 11，无数据库，无认证，HTTP API 默认运行在 `/api`。
- `libs/shared-types`：前后端共享 TypeScript DTO；目前只有通用 Tutor/Score 类型。
- 前端没有全局状态库；`/dashboard` 由页面级 `useState` 和 session `useReducer` 管理。

### 2.2 当前页面与路由

| 路由 | 当前职责 | CloudTwin 处理 |
| --- | --- | --- |
| `/` | Axiom Tutor 营销 Landing Page | Phase 1 替换为 My Missions |
| `/dashboard` | Setup → Session → Evaluation 三步内存状态机 | 迁移期间保留；CloudTwin 路由完成后重定向或删除 |
| `/api/health` | 健康检查 | 保留 |
| `/api/tutor/chat` | 同步完成语音理解、反馈、回复和 TTS | 抽取底层能力后由 Coach/Challenge 接口复用 |
| `/api/tutor/chat-fast` | 简化语音回复 | 当前前端未使用；暂不视为稳定能力 |
| `/api/tutor/chat-feedback` | 独立语言反馈 | 当前前端未使用；可供 Coach 反馈设计参考 |
| `/api/tutor/chat-stream` | SSE 包装 | 当前不是实际流式，只在全部完成后发一个事件 |
| `/api/tutor/evaluate` | IELTS 风格 0–9 语言评分 | Phase 2 替换为任务能力 Evaluation |

### 2.3 当前前端主流程

`apps/web/src/app/dashboard/page.tsx` 使用：

```text
SessionSetupContainer
  → TutorSessionContainer
    → EvaluationDashboardContainer
```

- `useSessionSetupContainer`：管理 mode、scenario、API Key、voice，并把部分设置写入 `localStorage`。
- `useSessionReducer`：管理单次会话的 idle/recording/processing/playing/error 和消息数组。
- `useTutorSessionContainer`：调用同步 `/api/tutor/chat`、播放 Base64 MP3、浏览器 TTS fallback、结束会话。
- `useEvaluationDashboardContainer`：调用 `/api/tutor/evaluate`。
- 页面刷新后 session、历史和评价均丢失。

### 2.4 当前 LLM、STT 和 TTS

- LLM：`apps/api/src/tutor/tutor.service.ts` 直接调用阿里云百炼原生多模态 HTTP API，模型为 `qwen-audio-turbo`。
- Prompt：IELTS、Business、Casual 三类角色集中在 `getSystemInstruction()`。
- 结构化输出：依赖 Prompt 要求 JSON，再手工 `JSON.parse`；没有真正的 Schema 校验或字段级错误报告。
- 录音：`useAudioRecorder` 使用 `MediaRecorder`，支持 WebM/Opus、WebM、MP4、WAV，并转 Base64。
- 实时预览：`useAudioRecorderContainer` 使用浏览器 Web Speech API；它只用于预览，不是最终转写来源。
- TTS：后端 `msedge-tts` 返回 Base64 MP3；失败时前端用 `speechSynthesis`。
- 播放：`useTutorSessionContainer` 使用 Blob URL 和 HTML Audio。

### 2.5 三种旧模式位置

| 模式 | 前端 | 类型 | 后端 Prompt |
| --- | --- | --- | --- |
| IELTS | `SessionSetupContainer.tsx` 的 mode card、Part 1/2/3 selector；Landing 文案 | `ConversationMode`、`IELTSScenario` | `TutorService.getSystemInstruction()` 的 IELTS 分支；`evaluateSession()` 的 Band 逻辑 |
| Casual | `SessionSetupContainer.tsx` 的 mode card、topic input；Landing 文案 | `ConversationMode` | `getSystemInstruction()` 默认分支 |
| Business | `SessionSetupContainer.tsx` 的 job interview/client presentation/team meeting | `BusinessScenario` | `getSystemInstruction()` 的 Business 分支和少量正式语域兜底 |

Business 不能直接改名即完成迁移：它目前只有固定 scenario，没有 Mission、Module、能力点、Coach/Customer 角色切换或任务评价。

## 3. B — Reusable Components

### 3.1 可直接保留

- `apps/web/src/components/ui/*`：按钮、卡片、表单、Tabs、Dialog、Alert、Skeleton 等。
- `ThemeProvider`、`globals.css` 中的主题与基础 token（品牌色后续调整）。
- `useAudioRecorder.ts`：录音、格式探测、Base64 编码。
- `AudioRecorderContainer.tsx` 与 `useAudioRecorderContainer.ts`：波形、录音交互、预览文本；仅需去学习 App 文案。
- API bootstrap、CORS、body limit、健康检查。
- `RateLimitGuard`：按 API Key 的本地限流机制，可暂时保留。
- Edge TTS 与浏览器 SpeechSynthesis fallback。
- Conversation message 的基本角色/文本结构和自动滚动机制。

### 3.2 修改后复用

- `ConversationPaneContainer`：拆出通用 transcript，再按 `coach` 与 `challenge` 控制反馈显隐；Challenge 禁止实时纠错。
- `useTutorSessionContainer`：拆成可复用的 `useVoiceConversation`（录音、请求、播放）和产品状态 orchestration；不能继续携带 `ConversationMode`。
- `TutorSessionContainer`：复用双栏会话布局和录音控制，分别包装成 Coach 与 Customer Challenge 页面。
- `EvaluationDashboardContainer`：保留卡片/进度条视觉组件，数据改为 Job Capability + Language 两层。
- API 中的 `callQwen` 与 `synthesizeSpeech`：应先抽成 provider/service，再供五类 Prompt 使用。
- `TutorResponse` 中的语言反馈结构：Coach 模式继续使用；Challenge 模式只在结束后评价。

### 3.3 不应被当作已完成能力

- SSE：接口存在，但不是 token/audio streaming，前端也未消费。
- 双阶段反馈：后端接口存在，但当前前端仍调用 `/chat` 单次同步接口。
- 服务端持久化、认证、Employee Profile：仓库内不存在。
- PRD 1.0 描述仍写 Gemini，实际代码已是 Qwen；实施应以代码为准。

## 4. C — Remove / Disable 清单

先禁用入口、完成 CloudTwin 闭环后再物理删除，避免一次改动破坏语音链路。

### Phase 1 禁用

- `/` 的旧 Landing 组合和所有 IELTS/Casual/通用英语文案。
- `SessionSetupContainer` 的 IELTS、Casual 和固定 Business mode selector。
- `ConversationMode`、`IELTSScenario`、`BusinessScenario` 在新 CloudTwin DTO 中的使用。
- 新入口不再导航到 `/dashboard`。

### Phase 2 替换

- `TutorService.getSystemInstruction()` 的 IELTS/Casual/Business 总 Prompt。
- `/api/tutor/evaluate` 的 IELTS Band 风格 schema 与 UI。
- Challenge 页面上的 Grammar Feedback toggle 和实时 corrections。

### Phase 3 删除

- `apps/web/src/components/landing/*`（如果不再需要企业版营销页）。
- `apps/web/src/components/session-setup/*`。
- 旧 `/dashboard` 三步页面及只服务旧流程的 hook/test。
- 旧 tutor mode types、旧 prompt 分支、旧 ScoreReport。
- 删除前必须完成 CloudTwin E2E 冒烟测试，并确认没有 import/reference。

## 5. 目标领域模型

在 `libs/shared-types` 新增而不是立即覆盖旧类型：

```typescript
type ModuleStatus = 'locked' | 'available' | 'learning' | 'passed' | 'review';
type ModulePriority = 'normal' | 'recommended' | 'high';

interface EmployeeProfile {
  id: string;
  name: string;
  role: string;
  department?: string;
  englishBaseline: string;
  strengths: string[];
  weaknesses: string[];
}

interface Mission {
  id: string;
  title: string;
  deadline: string | null;
  userRole: string;
  meetingType: string;
  customerCompany: string | null;
  customerRegion: string | null;
  customerIndustry: string | null;
  customerRole: string | null;
  products: string[];
  topics: string[];
  rawRequirement: string;
  status: 'active' | 'completed';
  progress: number;
  createdAt: string;
  updatedAt: string;
}

interface TrainingModule {
  id: string;
  missionId: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  status: ModuleStatus;
  priority: ModulePriority;
  learningObjectives: string[];
  keyPoints: string[];
  order: number;
  kind: 'standard' | 'full-simulation';
}

interface ChallengeEvaluation {
  taskCompletion: number;
  professionalAccuracy: number;
  professionalVocabulary: number;
  fluency: number;
  grammar: number;
  customerHandling: number;
  keyPoints: { covered: string[]; missing: string[] };
  strengths: string[];
  improvements: string[];
  betterExpressions: Array<{ original: string; better: string; reason: string }>;
}
```

另需 `MissionDraft`、`TrainingPlanResponse`、`CoachTurnRequest/Response`、`ChallengeTurnRequest/Response`、`EvaluationRequest`、`ModuleAttempt`、`CloudTwinStoreV1`。所有 AI response 在 API 边界做运行时校验和默认值归一化，不能仅用 TypeScript assertion。

程序规则集中为纯函数：

```typescript
passed =
  taskCompletion >= 80 &&
  professionalAccuracy >= 75 &&
  professionalVocabulary >= 70;

readiness = passedModules / totalModules * 100;
```

LLM 不得输出或覆盖最终 `passed`、Module 状态和 Mission progress。

## 6. 目标路由与 API

### 6.1 Web 路由

| 路由 | 页面 |
| --- | --- |
| `/` | My Missions |
| `/missions/new` | 自然语言输入 |
| `/missions/new/confirm` | Mission Analysis / Confirmation |
| `/missions/[missionId]` | Training Plan / Module Map |
| `/missions/[missionId]/modules/[moduleId]` | Module Detail |
| `/missions/[missionId]/modules/[moduleId]/coach` | Learn with Coach |
| `/missions/[missionId]/modules/[moduleId]/challenge` | AI Customer Challenge |
| `/missions/[missionId]/modules/[moduleId]/review` | Session Review |

MVP 可以把 Final Readiness Report 合并到 full-simulation Module 的 review 页面。

### 6.2 API

新建独立 CloudTwin 模块，不直接继续扩张 `TutorController`：

| 方法 | 接口 | Prompt 职责 |
| --- | --- | --- |
| POST | `/api/cloudtwin/missions/analyze` | Prompt A：Mission Parser |
| POST | `/api/cloudtwin/missions/plan` | Prompt B：Training Planner |
| POST | `/api/cloudtwin/coach/turn` | Prompt C：Coach + 语言反馈 + 可选 TTS |
| POST | `/api/cloudtwin/challenge/turn` | Prompt D：Customer，仅模拟与追问 |
| POST | `/api/cloudtwin/challenge/evaluate` | Prompt E：Evaluator，返回评分事实，不返回 pass/fail |

接口继续使用 `x-api-key`，前端传完整上下文，后端无状态。Challenge response 应包含 `coverageSignals` 或 `shouldEvaluate`，但是否结束仍由程序结合最小轮数、最大轮数和能力点覆盖决定。

## 7. D — 分阶段 Migration Plan

## Phase 0 — 建立安全基线（必须先做）

目标：在产品迁移前锁定当前能工作的语音链路，避免“改页面时顺手重写底层”。

1. 保存当前 Qwen 适配改动为独立基线提交；当前 worktree 有多处未提交修改，不能直接开始大范围删除。
2. 修复 Jest ESM config，使现有测试能运行；当前 `apps/api/jest.config.ts` 因 ESM 下 `__dirname` 报错。
3. 为录音 → `/chat` → TTS/fallback 增加最小契约测试和手工 smoke checklist。
4. 明确性能能力现状：将 plans 003/004 标记为“backend partial / frontend not integrated”，不要按 DONE 假设。
5. 将 Qwen 调用、JSON 解析和 TTS 从 `TutorService` 抽为小型基础服务，但不改变外部行为。

退出标准：API/Web build 通过；关键语音 smoke 通过；迁移基线可回滚。

## Phase 1 — Mission 与 Training Plan 闭环

> **完成于 2026-08-19**：已实现版本化 Local Storage、Alex Wang demo、My Missions、自然语言 Mission 创建、AI Parser、可编辑确认、Training Planner、Module Map 与 Module Detail。旧 `/dashboard` 仅作为隐藏回归入口保留。

目标：完成 PRD 指定的第一批页面，不触碰 Coach/Challenge 语音主链路。

1. 新增 CloudTwin domain types 和版本化 Local Storage repository。
2. 内置 Alex Wang + Indonesia Retail ECS demo fixture；首次启动无数据时注入。
3. 将 `/` 替换为 My Missions；实现 active/other Mission cards、deadline、readiness、next training。
4. 新建 `/missions/new`，支持中英文原始需求。
5. 实现 Mission Parser API：严格返回 draft；缺失值使用 null/空数组，禁止虚构。
6. 实现确认页，允许编辑每个结构化字段；刷新后可恢复 draft。
7. 实现 Training Planner API；验证至少包含 objectives、keyPoints、priority、order 和最后的 full simulation。
8. 实现 Mission detail / Module Map、Module Detail；允许直接进入 Challenge，但 Phase 1 可先显示“Phase 2 available”。
9. 由前端 repository 负责保存确认后的 Mission/Modules，并计算初始 readiness。
10. 禁用旧 IELTS/Casual 入口，但保留旧 `/dashboard` 作为隐藏回归入口直到 Phase 2 验收。

Phase 1 验收链路：中文需求 → AI 解析 → 可编辑确认 → 生成 10 个左右 Modules → My Missions/Training Plan 刷新后仍存在。

## Phase 2 — Coach、Customer Challenge 与 Evaluation

> **完成于 2026-08-19**：已实现复用语音基础设施的 Coach/Challenge、3–6 轮 Challenge 状态规则、任务能力评价、程序 pass/review 判定、attempt 持久化、下一 Module 解锁和 Mission Readiness 更新。`/dashboard` 已重定向至 CloudTwin；旧 Tutor API 暂保留兼容，但不再有产品入口。

目标：打通 MVP 核心闭环并复用语音能力。

1. 抽取 `useVoiceConversation`：负责录音、请求、Base64 音频播放、暂停、跳过、TTS fallback；产品页面只提供 endpoint 和上下文。
2. Coach 页面复用 ConversationPane + AudioRecorder；允许中英文解释、Hint、语言纠错和重新表达。
3. Challenge 页面使用独立 Customer prompt；默认英语、不教学、不实时纠错、不显示 Grammar toggle。
4. Challenge 程序状态机记录：轮数、已覆盖 key points、最小/最大轮数、结束原因和 history。
5. Evaluator 读取 Mission + Module objectives/keyPoints + Challenge history，返回 PRD schema。
6. 在纯函数中计算 pass/review；保存 `ModuleAttempt`，更新 Module status。
7. Session Review 分 Job Capability 与 Language 两层展示。
8. 通过后解锁下一 Module；未通过提供 Practice Again / Back to Coach。
9. 计算并持久化 Mission Readiness；回到 My Missions 可见变化。
10. Phase 2 完成后再删除旧 `/dashboard` 和旧模式 prompt。

Phase 2 验收链路：Explain Elastic Scaling → Coach → I’m Ready → Customer 追问 → Evaluation → 程序判定 → readiness 增长。

## Phase 3 — 动态计划、Full Simulation 与产品化

**状态：DONE（2026-08-19）**。已实现动态优先级与通知、七阶段 Full Mission Simulation、Final Readiness Report、Local Storage v1→v2 migration 与 demo reset。Streaming/dual-pass 因无明确延迟指标继续保持 PARTIAL；真实麦克风、Qwen 与 TTS 链路需使用真实 Key 人工 smoke。

1. 按评价阈值只调整 priority/order/recommended practice，不重新生成整个计划。
2. Full Mission Simulation 使用综合场景状态机，覆盖 Opening、Discovery、Product、Technical、Pricing、Objection、Closing。
3. 生成 Final Readiness Report 与 READY/NEEDS REVIEW（状态仍由程序规则决定）。
4. 完成企业化视觉与 CloudTwin 品牌替换，删除 Axiom/IELTS/Casual 残留。
5. 增加 Local Storage schema migration、导入/重置 demo data、错误恢复和空状态。
6. 决定是否真正实现 streaming/dual-pass；若没有明确延迟指标，不在 MVP 主链路中强行引入。
7. 补齐 E2E、可访问性和移动端验证。

## 8. E — Proposed File Changes

以下是建议文件级方案；实现时每 Phase 独立 PR/提交。

### CREATE

```text
libs/shared-types/src/cloudtwin.ts
apps/web/src/lib/cloudtwin/pass-rules.ts
apps/web/src/lib/cloudtwin/storage.ts
apps/web/src/lib/cloudtwin/fixtures.ts
apps/web/src/hooks/useCloudTwinStore.ts
apps/web/src/hooks/useVoiceConversation.ts
apps/web/src/components/missions/MissionListContainer.tsx
apps/web/src/components/missions/NewMissionContainer.tsx
apps/web/src/components/missions/MissionConfirmationContainer.tsx
apps/web/src/components/training/TrainingPlanContainer.tsx
apps/web/src/components/training/ModuleDetailContainer.tsx
apps/web/src/components/coach/CoachSessionContainer.tsx
apps/web/src/components/challenge/ChallengeSessionContainer.tsx
apps/web/src/components/review/SessionReviewContainer.tsx
apps/web/src/app/missions/new/page.tsx
apps/web/src/app/missions/new/confirm/page.tsx
apps/web/src/app/missions/[missionId]/page.tsx
apps/web/src/app/missions/[missionId]/modules/[moduleId]/page.tsx
apps/web/src/app/missions/[missionId]/modules/[moduleId]/coach/page.tsx
apps/web/src/app/missions/[missionId]/modules/[moduleId]/challenge/page.tsx
apps/web/src/app/missions/[missionId]/modules/[moduleId]/review/page.tsx
apps/api/src/ai/qwen.service.ts
apps/api/src/speech/speech.service.ts
apps/api/src/cloudtwin/cloudtwin.module.ts
apps/api/src/cloudtwin/cloudtwin.controller.ts
apps/api/src/cloudtwin/mission.service.ts
apps/api/src/cloudtwin/training.service.ts
apps/api/src/cloudtwin/prompts/mission-parser.prompt.ts
apps/api/src/cloudtwin/prompts/training-planner.prompt.ts
apps/api/src/cloudtwin/prompts/coach.prompt.ts
apps/api/src/cloudtwin/prompts/customer.prompt.ts
apps/api/src/cloudtwin/prompts/evaluator.prompt.ts
apps/api/src/cloudtwin/validators.ts
```

### MODIFY

```text
libs/shared-types/src/index.ts                 # 导出 CloudTwin types
apps/api/src/app.module.ts                    # 注册 CloudTwin/AI/Speech modules
apps/api/src/tutor/tutor.service.ts           # Phase 0 改为调用基础服务；Phase 2 后退役
apps/web/src/app/page.tsx                     # 改为 My Missions
apps/web/src/app/layout.tsx                   # CloudTwin metadata/branding
apps/web/src/components/header.tsx            # Mission navigation / profile / key settings
apps/web/src/components/conversation-pane/*   # Coach/Challenge 展示策略
apps/web/src/components/audio-recorder/*      # 文案与通用 props，不改 MediaRecorder 核心
apps/web/src/components/evaluation-dashboard/*# 拆成或迁移为 Session Review
apps/web/src/app/globals.css                   # 企业化 token 与少量布局样式
README.md                                     # CloudTwin setup、MVP flow、Qwen 配置
```

### DELETE / DISABLE

```text
apps/web/src/components/landing/*             # Phase 1 禁用，Phase 3 视需要删除
apps/web/src/components/session-setup/*       # Phase 1 禁用，Phase 2 后删除
apps/web/src/app/dashboard/page.tsx            # Phase 2 闭环稳定后删除/重定向
apps/web/src/hooks/useSessionSetupContainer.ts # 同上
旧 IELTS/Casual types、prompt 和测试 fixture   # Phase 2 后删除
```

## 9. Phase 1 建议任务切片

不要把 Phase 1 做成一个巨型变更，建议按以下顺序：

1. `006A-domain-storage`：types、fixtures、storage、pass/readiness pure functions 和测试。
2. `006B-ai-foundation`：Qwen/Speech 抽取，保持旧 `/tutor` contract 不变。
3. `006C-mission-parser`：API、validator、契约测试。
4. `006D-mission-create-ui`：New Mission + Confirmation。
5. `006E-training-planner`：API、validator、demo contract tests。
6. `006F-missions-ui`：My Missions + Training Plan + Module Detail。
7. `006G-phase1-cutover`：根路由切换、旧入口隐藏、README/E2E smoke。

每个切片都必须保持 API/Web build 通过，不允许在中间提交中破坏旧语音回归入口。

## 10. F — Risks 与缓解措施

| 风险 | 影响 | 缓解 |
| --- | --- | --- |
| 当前 worktree 有未提交 Qwen/UI 改动 | 迁移中难以区分回归来源 | Phase 0 先形成可回滚基线；不覆盖用户改动 |
| `TutorService` 职责过多 | 修改 Prompt 时破坏 TTS/JSON/会话 | 先抽 Qwen 与 Speech service，保持旧 contract |
| 当前 JSON 仅 `JSON.parse` | Parser/Planner/Evaluator 缺字段导致坏状态落盘 | 每个结构化 response 做运行时 validator + normalize；失败不持久化 |
| `qwen-audio-turbo` 同时承担文本规划 | 成本、质量和结构稳定性可能不合适 | AI provider 支持按任务配置 model；Phase 1 用固定 demo contract 测试后决定文本模型 |
| Local Storage schema 演进 | 开发迭代后旧数据导致页面崩溃 | `CloudTwinStoreV1` + version + migration + reset demo |
| Next 动态路由刷新 | 仅靠页面内存会丢失上下文 | 路由只携带 ID，页面从 repository 恢复实体 |
| Challenge 意外显示实时纠错 | 破坏真实客户模拟 | conversation UI 用显式 `experience='coach'|'challenge'`，Challenge 禁止 feedback props |
| LLM 自己决定 pass | 评价不稳定且违反 PRD | 只接受评分与事实，pass/readiness 使用纯函数并测试边界值 |
| LLM 虚构客户信息 | Mission 错误 | null/空数组策略、确认页可编辑、parser validator、Prompt 禁止推断 |
| 能力点覆盖完全依赖模型 | Challenge 提前或永不结束 | 程序设置 min/max turns，并保存 coverage signals；用户可手动结束 |
| Edge TTS 是非官方接口 | Coach/Challenge 无声音 | 保留 browser SpeechSynthesis fallback，文字永远可用 |
| Web Speech API 浏览器差异 | 实时预览缺失 | 只作为 progressive enhancement，不作为最终 transcript |
| SSE/双阶段名义完成但实际未接通 | 错估延迟与实施范围 | Phase 0 更新状态；MVP 先用稳定同步路径，性能优化单独验收 |
| Jest 当前 ESM 配置失败 | 缺少回归保护 | Phase 0 先修测试基础设施，再迁移领域状态 |
| API Key 只在前端传递 | 多页面需要重复配置/泄露风险 | 集中 Key settings service；不把 Key 存入 Mission export 或日志 |

## 11. 验证策略与完成标准

### 每个 Phase 的自动验证

- API 和 Web production build。
- Shared types TypeScript check。
- 领域纯函数、Local Storage migration、AI validator 单测。
- API controller/service contract tests（mock Qwen 和 TTS，不访问真实密钥）。
- 关键组件测试：确认页编辑、Module unlock、Challenge 隐藏实时反馈、Review 分层。

### 手工 smoke（必须使用真实浏览器）

1. 麦克风授权、录音、停止和波形。
2. WebM/Opus 与 Safari MP4 路径至少记录验证结果。
3. Coach 文字/语音回复、暂停、跳过、TTS fallback。
4. Challenge 不显示实时纠错，结束后 Review 显示完整反馈。
5. 页面刷新后 Mission、Module、attempt 和 readiness 不丢失。
6. API Key 无效、LLM JSON 非法、TTS 失败时可恢复。

### MVP Done

- PRD 2.0 第 27 节的完整闭环可演示。
- Demo scenario 从中文输入到 Module Passed、readiness 增长全程无需手改 Local Storage。
- IELTS/Casual 不再出现在主产品入口、Prompt 或评价文案中。
- Voice/STT/TTS 能力没有相对迁移基线退化。

## 12. 明确的非目标

- Phase 1 不实现 Coach/Challenge。
- Phase 2 不引入数据库、账号、真正多 Agent 或 RAG。
- 不为了复用而保留 `ConversationMode` 抽象。
- 不在同一个提交中同时替换路由、状态、LLM provider 和语音录制。
- 不直接相信旧 plans 的 DONE 状态；以 live code 和测试为准。

## 13. 实施前待确认决策

以下决策会改变 UI 或长期数据格式，应在 Phase 1 编码前确认：

1. `/` 是否直接进入 My Missions，还是保留一个企业产品 Landing 后将 Missions 放在 `/app`。
2. MVP 是否只支持浏览器 Local Storage，还是一开始就预留后端 persistence interface（仍不接数据库）。
3. API Key 设置放在全局 Header/Settings，还是首次 New Mission 时引导；建议全局 Settings。
4. Mission Confirmation 中 deadline 的自然语言相对日期以浏览器时区还是服务器时区解析；建议浏览器确认、最终存 ISO date。
5. CloudTwin MVP 的 UI 语言：全英文、中文，还是中英双语；PRD 要求中文输入，但未规定 UI 语言。
