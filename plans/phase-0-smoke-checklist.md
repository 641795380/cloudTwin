# Phase 0 Smoke Checklist

本清单用于确认 Phase 0 没有改变 Language Tutor 的公共接口和主要语音行为。自动化结果与需要真实设备/密钥的人工检查应分开记录。

## 自动化验证

- [x] API 构建成功
- [x] Web 构建成功
- [x] API/Web Jest 测试通过
- [x] Qwen JSON、fence、空响应、非法 JSON、401、429、5xx 已覆盖
- [x] Tutor audio、history、API Key、voice、响应归一化和 SSE `complete` 已覆盖
- [x] Edge TTS 成功与失败 fallback 已覆盖
- [x] Landing 与设置页可通过生产构建渲染
- [x] 公共 Tutor endpoint、DTO 和 `x-api-key` contract 未改变

## 等待人工验证（真实浏览器 / API Key / 音频设备）

- [ ] 在设置页保存有效百炼 API Key
- [ ] 允许麦克风权限并录制 WebM/Opus
- [ ] 用户转写、Tutor 英文回复及语言反馈正常显示
- [ ] Edge TTS 播放正常
- [ ] Edge TTS 失败时浏览器 SpeechSynthesis fallback 正常
- [ ] 播放、暂停、继续、跳过均正常
- [ ] `/api/tutor/chat` 与 `/api/tutor/evaluate` 使用真实 Key 成功
- [ ] 无效 Key 显示中文鉴权错误
- [ ] 429、网络失败与 TTS 失败显示兼容的中文状态
- [ ] 会话结束后评价页与打印报告可用

## 已知边界

- `/api/tutor/chat-stream` 当前只发送一个 `complete` 事件，不是 token streaming。
- `chat-fast` / `chat-feedback` 尚未由前端组成完整 dual-pass 流程。
- 百炼智能体、RAG、知识库、Mission、Module、Memory 与 Omni 尚未接入。
