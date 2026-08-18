# AI陪练

AI 角色扮演对话训练 + 智能学习报告生成，参考 [北森 AI陪练](https://www.beisen.com/res/2111.html) 实现的简化版本。

三个核心能力：
1. **AI 生成角色** — 选择行业和场景，AI 自动生成一个拟真的对话训练角色（身份、性格、隐藏诉求、训练目标）
2. **AI 对话** — 与生成的角色进行沉浸式多轮对话训练（流式响应）
3. **学习报告** — 对话结束后自动生成结构化评估报告（多维度打分、优缺点、金牌话术建议）

## 技术栈

- 后端：Node.js + Express，通过 [通义千问 (DashScope)](https://bailian.console.aliyun.com/) 的 OpenAI 兼容接口调用大模型
- 前端：原生 HTML/CSS/JS，无构建步骤

## 快速开始

```bash
npm install
cp .env.example .env
# 编辑 .env，填入你的 DASHSCOPE_API_KEY
npm start
```

打开 http://localhost:3210

## 环境变量

| 变量 | 说明 |
|---|---|
| `DASHSCOPE_API_KEY` | 阿里云百炼(DashScope) API Key，[控制台获取](https://bailian.console.aliyun.com/) |
| `QWEN_MODEL` | 使用的模型，默认 `qwen-plus`，可选 `qwen-max`/`qwen-turbo` 等 |
| `PORT` | 本地服务端口，默认 `3210` |

## 目录结构

```
server.js          # 后端入口：三个接口 /api/generate-role /api/chat /api/report
public/
  index.html        # 页面结构（设置 / 角色 / 对话 / 报告 四个视图）
  style.css          # 样式
  app.js             # 前端逻辑与状态管理
```

## 协作说明

- **不要提交 `.env`**（已在 `.gitignore` 中排除），每个人使用自己的 API Key 本地开发
- 新功能建议开分支 + PR 的方式合入，避免直接推 `main`
- 已知未实现项：多轮训练模式（固定对话/PPT演讲/话术考核）、实时对话建议、剧本库、账号体系、历史记录持久化（当前对话状态只存在浏览器内存中，刷新会丢失）
