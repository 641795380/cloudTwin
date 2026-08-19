# 🎙️ Language Tutor：AI 英语口语陪练

Language Tutor 是一个可在本地运行的实时 AI 英语口语练习应用。你只需提供自己的阿里云百炼 API Key，即可通过通义千问进行雅思口语、商务英语和日常对话练习，并获得转写、语法纠正、词汇升级、发音建议及阶段性评分。

## 功能亮点

- **三种练习模式**
  - 雅思口语：覆盖 Part 1、Part 2 和 Part 3，并按雅思维度提供反馈。
  - 商务英语：支持求职面试、客户演示和团队会议等场景。
  - 日常对话：围绕生活、旅行等话题进行开放式交流。
- **语音驱动对话**：浏览器录音后，由 Qwen Audio 完成语音理解、转写和回复。
- **结构化学习反馈**：展示原文、修正句、语法解释、词汇替换和发音建议。
- **自然语音播放**：使用 Microsoft Edge TTS 合成教师回复，支持多种英语口音。
- **双阶段响应**：可先返回转写和教师回复，再异步加载详细反馈，减少等待感。
- **会话总结**：从流利度、词汇、语法和发音四个维度生成评分与改进建议。
- **自带密钥**：百炼 API Key 由用户在前端设置，不需要在服务端集中托管。

## 界面预览

### 首页

![Language Tutor 首页](public/screenshots/landing.png)

### 雅思口语设置

![雅思口语设置](public/screenshots/dashboard-setup.png)

### 商务英语模式

![商务英语模式](public/screenshots/dashboard-business-mode.png)

### 日常对话模式

![日常对话模式](public/screenshots/dashboard-casual-mode.png)

## 工作流程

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

- Node.js 22 或更高版本
- pnpm 10 或更高版本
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

所有接口均以 `/api` 为全局前缀。Tutor 接口需要携带请求头 `x-api-key: YOUR_GEMINI_API_KEY`。

| 方法 | 接口 | 说明 |
| --- | --- | --- |
| `GET` | `/api/health` | 服务健康检查 |
| `POST` | `/api/tutor/chat` | 完整处理一次对话，返回详细反馈和合成音频 |
| `POST` | `/api/tutor/chat-fast` | 快速返回转写、教师回复和音频 |
| `POST` | `/api/tutor/chat-feedback` | 异步生成纠错、词汇和发音反馈 |
| `POST` | `/api/tutor/chat-stream` | 通过 SSE 流式返回对话结果 |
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
