# CloudTwin：AI 任务式语言训练

CloudTwin 是一个面向企业员工国际业务场景的 AI 任务式语言训练应用。当前 Phase 1 已支持把中英文工作需求解析为 Mission、人工确认结构化信息、生成 Training Plan，并在浏览器 Local Storage 中持久化。

## Phase 1–3 已实现

- `/`：My Missions，包含 Alex Wang / Indonesia Retail ECS demo。
- `/missions/new`：输入中文或英文工作需求，并调用百炼生成 Mission Draft。
- `/missions/new/confirm`：编辑并确认所有结构化字段，未知信息保持为空。
- `/missions/[missionId]`：查看 Training Plan 和 Module Map。
- `/missions/[missionId]/modules/[moduleId]`：查看学习目标与关键能力点。
- `/missions/[missionId]/modules/[moduleId]/coach`：AI Coach 教学、中文解释和实时语言反馈。
- `/missions/[missionId]/modules/[moduleId]/challenge`：不教学、不实时纠错的 AI Customer Challenge。
- `/missions/[missionId]/modules/[moduleId]/review`：Job Capability 与 Language 双层评价。
- `/api/cloudtwin/missions/analyze`：Mission Parser。
- `/api/cloudtwin/missions/plan`：Training Planner。
- `/api/cloudtwin/coach/turn`、`challenge/turn`、`challenge/evaluate`：语音训练与评价接口。
- Challenge 使用 3–6 轮状态规则；程序负责 pass/review、Module 解锁和 Mission Readiness。
- 低分能力会动态提高相关 Module 优先级，并在 Training Plan 展示更新通知。
- Full Mission Simulation 按 Opening、Discovery、Product、Technical、Pricing、Objection、Closing 推进。
- 最终综合模拟生成 Final Readiness Report，并由程序规则给出 READY / NEEDS REVIEW。
- Local Storage v2 支持旧 v1 数据迁移和演示数据重置。
- 旧 `/dashboard` 已重定向至 CloudTwin，旧 Tutor API 暂时保留兼容。

Omni、真正的 token streaming / dual-pass、数据库账号体系、RAG 和 HR Dashboard 尚未实现，不在 Phase 3 MVP 范围内。

## 功能亮点

- **任务式训练**：围绕真实 Mission 生成 Training Plan，通过 Coach、Customer Challenge 和完整会议模拟提升岗位能力。
- **语音驱动对话**：浏览器录音后，由 Qwen Audio 完成语音理解、转写和回复。
- **结构化学习反馈**：展示原文、修正句、语法解释、词汇替换和发音建议。
- **自然语音播放**：使用 Microsoft Edge TTS 合成教师回复，支持多种英语口音。
- **双阶段接口预留**：后端已有快速回复与异步反馈接口，但前端尚未接入完整 dual-pass 流程。
- **会话总结**：从流利度、词汇、语法和发音四个维度生成评分与改进建议。
- **自带密钥**：百炼 API Key 由用户在前端设置，不需要在服务端集中托管。

## 当前架构（Phase 3）

当前 CloudTwin Mission/Training Plan 主流程与旧语音回归链路并存：

```text
工作需求 → Qwen Mission Parser → 人工确认 → Qwen Training Planner → Local Storage

隐藏回归链路：用户语音 → Qwen Audio → Edge TTS → AI 语音播放
```

`TutorService` 负责旧模式的 prompt、history 和响应字段归一化；`QwenService` 实现中性的 `AiModelProvider`；`SpeechSynthesisService` 封装 Edge TTS。TTS 失败不会使聊天请求整体失败，前端仍可使用浏览器 SpeechSynthesis fallback。

详细调用流程：

```mermaid
sequenceDiagram
    autonumber
    actor User as 用户
    participant Web as Next.js 前端
    participant API as NestJS API
    participant Qwen as Qwen Audio
    participant TTS as Edge TTS

    User->>Web: 录制语音
    Web->>API: 提交音频、历史记录和练习模式
    API->>Qwen: 请求转写、纠错、反馈和教师回复
    Qwen-->>API: 返回结构化 JSON
    API->>TTS: 合成教师回复
    TTS-->>API: 返回 MP3 音频
    API-->>Web: 返回学习反馈和音频
    Web-->>User: 展示反馈并播放回复
```

## 规划架构（尚未接入）

```text
用户语音 → ASR / Omni → 文本 → 百炼智能体 API → 文本回复 → TTS / Omni → AI 语音
```

以下能力在 Phase 0 **尚未实现**：百炼智能体、Mission、Module、Customer Persona、Coach / Customer Challenge、Cloud Knowledge Base、RAG、Memory、HR Dashboard、CloudTwin 新信息架构和 Omni migration。当前 Qwen Audio 的临时回复仍是业务大脑。

## 技术栈

- **前端**：Next.js 16、React 19、Tailwind CSS 4
- **后端**：NestJS 11
- **AI**：阿里云百炼、`qwen-audio-turbo`
- **语音合成**：`msedge-tts`
- **工程化**：Nx、pnpm workspace、TypeScript、Jest

## 项目结构

```text
language-tutor/
├── apps/
│   ├── web/                 # Next.js 前端
│   └── api/                 # NestJS API 与 AI/TTS 集成
├── libs/
│   └── shared-types/        # 前后端共享的 DTO 和 TypeScript 类型
├── public/screenshots/      # README 截图
├── issues/                  # 功能任务说明
├── plans/                   # 技术方案记录
├── prd.md                   # 产品需求文档
├── nx.json                  # Nx 配置
└── pnpm-workspace.yaml      # pnpm workspace 配置
```

## 快速开始

### 环境要求

- Node.js 22（基线验证版本：22.22.0）
- pnpm 11（基线验证版本：11.22.0）
- 可用的[阿里云百炼 API Key](https://bailian.console.aliyun.com/)
- 支持 `MediaRecorder` 的现代浏览器，建议使用 Chrome、Edge 或 Firefox

### 1. 安装依赖

```bash
git clone https://github.com/rakib-siddiki/language-tutor.git
cd language-tutor
pnpm install
```

### 2. 配置环境变量

在 `apps/api/.env` 中配置后端端口及允许访问的前端地址：

```env
PORT=3001
CORS_ORIGIN=http://localhost:3000
```

如前端和后端分别运行在不同地址，可在 `apps/web/.env.local` 中指定 API 地址：

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

文本业务能力通过百炼智能体应用提供，语音转写仍使用 `qwen-audio-turbo`。在 `apps/api/.env` 配置智能体应用 ID：

```env
BAILIAN_APP_ID=YOUR_BAILIAN_APP_ID
# 子业务空间应用需要时再配置：
# BAILIAN_WORKSPACE_ID=YOUR_WORKSPACE_ID
QWEN_MODEL_AUDIO=qwen-audio-turbo
```

API Key 可继续由前端设置页通过 `x-api-key` 传递。部署环境也可以使用仅存在于服务端的 `BAILIAN_API_KEY` 或 `DASHSCOPE_API_KEY`，不要把真实密钥提交到 Git。

也可以通过 `NEXT_PUBLIC_QWEN_API_KEY` 为前端预设百炼 API Key，但更推荐启动后在页面设置中填写。密钥会通过 `x-api-key` 请求头发送到后端，请勿将真实密钥提交到 Git 仓库。

### 3. 启动开发服务

```bash
pnpm dev
```

启动后访问：

- 前端：<http://localhost:3000>
- 后端 API：<http://localhost:3001/api>

也可以分别执行 `pnpm dev:web` 和 `pnpm dev:api`。进入应用后，在设置页填写百炼 API Key、选择练习模式与语音，即可开始录音对话。首次录音时需要允许浏览器使用麦克风。

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 同时启动前端与后端开发服务 |
| `pnpm dev:web` | 仅启动 Next.js 前端 |
| `pnpm dev:api` | 仅启动 NestJS 后端 |
| `pnpm build:web` | 构建前端生产版本 |
| `pnpm build:api` | 构建后端生产版本 |
| `pnpm lint` | 检查所有应用和库的代码 |
| `pnpm test` | 运行全部 Jest 测试 |
| `pnpm nx graph` | 查看 monorepo 项目依赖图 |

运行单个项目的测试：

```bash
pnpm nx test web
pnpm nx test api
```

## API 概览

所有接口均以 `/api` 为全局前缀。Tutor 接口需要携带请求头 `x-api-key: YOUR_QWEN_API_KEY`。

| 方法 | 接口 | 说明 |
| --- | --- | --- |
| `GET` | `/api/health` | 服务健康检查 |
| `POST` | `/api/tutor/chat` | 完整处理一次对话，返回详细反馈和合成音频 |
| `POST` | `/api/tutor/chat-fast` | 快速返回转写、教师回复和音频 |
| `POST` | `/api/tutor/chat-feedback` | 异步生成纠错、词汇和发音反馈 |
| `POST` | `/api/tutor/chat-stream` | 使用 SSE transport 返回单个 `complete` 事件；当前不是真实 token streaming |
| `POST` | `/api/tutor/evaluate` | 根据会话历史生成综合评分 |

### 对话请求示例

```json
{
  "audioBase64": "UklGRiSDAABXQVZFZm10IBIA...",
  "mimeType": "audio/webm;codecs=opus",
  "history": [{ "role": "tutor", "text": "Where are you from?" }],
  "mode": "ielts",
  "scenario": "ielts-part-1",
  "voice": "en-GB-SoniaNeural"
}
```

`mode` 可取 `ielts`、`business` 或 `casual`。浏览器会根据支持情况录制 WebM/Opus 或 MP4/AAC，并通过 `mimeType` 告知后端音频格式。

### 完整对话响应示例

```json
{
  "userTranscript": "I am coming from Shanghai.",
  "correctedTranscript": "I come from Shanghai.",
  "corrections": [
    {
      "original": "I am coming from Shanghai",
      "corrected": "I come from Shanghai",
      "explanation": "描述籍贯或长期事实时使用一般现在时。"
    }
  ],
  "vocabularySuggestions": [],
  "pronunciationTips": [],
  "tutorText": "What do you like most about your hometown?",
  "audioBase64": "//uQxAAMwUBAAAAA..."
}
```

## 测试

项目使用 Jest 和 Testing Library，覆盖后端 Tutor 服务、录音组件、对话与反馈面板、会话状态管理和评估面板。

```bash
pnpm test
```

完整的 Phase 0 浏览器检查项见 [Phase 0 Smoke Checklist](plans/phase-0-smoke-checklist.md)。需要真实 API Key、麦克风或扬声器的项目必须在本地浏览器中人工确认。

## 注意事项

- 录音功能要求页面运行在 `localhost` 或 HTTPS 环境中。
- Qwen Audio 和 Edge TTS 都依赖网络连接；代理或防火墙可能导致请求失败。
- API Key 属于敏感信息，仅应在受信任的本地环境中使用。
- 千问模型的免费额度及限流规则可能调整，请以阿里云百炼的最新说明为准。

## 相关文档

- [产品需求文档](prd.md)
- [技术方案记录](plans/README.md)

## License

本项目采用 [MIT License](package.json)（以仓库中的许可声明为准）。
