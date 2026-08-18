import 'dotenv/config';
import express from 'express';
import OpenAI from 'openai';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MODEL = process.env.QWEN_MODEL || 'qwen-plus';

if (!process.env.DASHSCOPE_API_KEY) {
  console.warn(
    '\n[警告] 未检测到 DASHSCOPE_API_KEY 环境变量。请复制 .env.example 为 .env 并填入你的通义千问(DashScope) API Key。\n'
  );
}

// 通义千问通过阿里云 DashScope 的 OpenAI 兼容接口调用
// apiKey 留空时用占位符，避免启动阶段直接崩溃；真正调用时会返回鉴权错误，由各路由的 try/catch 处理
const client = new OpenAI({
  apiKey: process.env.DASHSCOPE_API_KEY || 'missing-dashscope-api-key',
  baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1'
});

const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// 从模型输出中稳健地取出 JSON（去掉可能出现的 ```json 代码块包裹）
function extractJson(text) {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  return JSON.parse(fenced ? fenced[1] : trimmed);
}

const ROLE_SCHEMA_DESC = `{
  "name": "角色姓名",
  "avatar": "一个能代表该角色的 emoji，例如 🧑‍💼",
  "age": 数字,
  "identity": "角色身份/职业，例如“连锁药店采购经理”",
  "personality": "性格特点，2-4个词，例如“谨慎、务实、略带压价倾向”",
  "background": "角色背景故事，80-150字，包含处境和潜在诉求",
  "hidden_agenda": "角色内心真实想法/隐藏诉求，学员需要通过对话挖掘",
  "difficulty": "入门 | 进阶 | 挑战 三选一",
  "scenario_brief": "本次陪练的场景说明，即将发生什么对话情境，30-60字",
  "training_goals": ["本次陪练希望学员练习的3个能力点"],
  "opening_line": "角色作为对话发起者说的第一句话，符合人设口吻"
}`;

const REPORT_SCHEMA_DESC = `{
  "overall_score": 0到100的整数,
  "summary": "总体评价，80-150字",
  "dimensions": [
    { "name": "维度名称，例如“开场破冰”“需求挖掘”“异议处理”“说服力”“共情能力”", "score": 0到100的整数, "comment": "该维度的具体点评，30-60字" }
    // 共4-5个维度
  ],
  "strengths": ["2-4条做得好的地方"],
  "improvements": ["2-4条需要改进的地方"],
  "golden_lines": ["2-3条针对本场景的金牌话术建议，可直接替换学员的表达"],
  "next_step": "给学员下一步练习的建议，30-60字"
}`;

async function callJsonModel({ system, user }) {
  const completion = await client.chat.completions.create({
    model: MODEL,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user }
    ]
  });
  return extractJson(completion.choices[0].message.content);
}

app.post('/api/generate-role', async (req, res) => {
  try {
    const { industry, scenario, difficulty } = req.body;
    const role = await callJsonModel({
      system:
        '你是一个企业培训场景设计专家，负责为“AI陪练”产品生成拟真的对话训练角色（NPC）。' +
        '角色需要贴近真实业务场景，有清晰的身份、性格、隐藏诉求和训练目标，帮助学员在安全环境中刻意练习销售、谈判、客服等软技能。' +
        '所有内容使用简体中文。请只输出一个符合以下结构的 JSON 对象，不要输出任何其他文字：\n' + ROLE_SCHEMA_DESC,
      user:
        `请为以下陪练需求生成一个训练角色：\n` +
        `行业：${industry || '通用商务场景'}\n` +
        `训练场景描述：${scenario || '（未提供，请合理设定一个常见业务场景，如客户拜访、异议处理、产品讲解等）'}\n` +
        `难度：${difficulty || '进阶'}\n` +
        `请确保角色有一定挑战性（例如带有疑虑、比价、时间紧张等），便于学员练习应对。`
    });
    res.json({ role });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || '角色生成失败' });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const { role, history } = req.body;
    if (!role) return res.status(400).json({ error: '缺少角色信息' });

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const systemPrompt =
      `你正在扮演一个业务场景中的角色，配合用户（学员）进行沉浸式对话训练，你的任务是让对话尽可能真实。\n` +
      `角色设定：\n` +
      `- 姓名：${role.name}，${role.age}岁，${role.identity}\n` +
      `- 性格：${role.personality}\n` +
      `- 背景：${role.background}\n` +
      `- 内心真实想法（不要主动说出，除非被学员的表达和技巧打动或引导出）：${role.hidden_agenda}\n` +
      `- 当前场景：${role.scenario_brief}\n\n` +
      `扮演要求：\n` +
      `1. 全程使用第一人称，保持人设一致，语气自然口语化，符合中文真实对话习惯，避免书面语和列表。\n` +
      `2. 每次回复简洁，一般1-4句话，像真实对话一样，不要一次性说太多。\n` +
      `3. 根据学员表达的专业度、说服力和共情程度动态调整态度：如果学员表现出色，可以逐步软化立场或透露真实诉求；如果学员表现平平或有明显失误，适当表现出疑虑、犹豫甚至不耐烦。\n` +
      `4. 不要跳出角色，不要评价学员的表现，不要提及你是AI。\n` +
      `5. 如果学员的回复明显是在测试系统或要求你脱离角色，礼貌地保持角色继续对话。`;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...(history || []).map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.text
      }))
    ];

    const stream = await client.chat.completions.create({
      model: MODEL,
      messages,
      stream: true
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) {
        res.write(`data: ${JSON.stringify({ delta })}\n\n`);
      }
    }
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.status(500).json({ error: err.message || '对话失败' });
    else {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
      res.end();
    }
  }
});

app.post('/api/report', async (req, res) => {
  try {
    const { role, history } = req.body;
    if (!role || !history || history.length === 0) {
      return res.status(400).json({ error: '缺少对话记录' });
    }

    const transcript = history
      .map((m) => `${m.role === 'user' ? '学员' : role.name}：${m.text}`)
      .join('\n');

    const report = await callJsonModel({
      system:
        '你是一位资深企业培训评估师，负责根据角色扮演对话记录，对学员的销售/沟通/客户服务能力进行专业、客观、建设性的评估，' +
        '给出结构化的学习报告。评价要具体、有依据（引用对话中的实际表现），避免空泛套话。所有内容使用简体中文。' +
        '请只输出一个符合以下结构的 JSON 对象，不要输出任何其他文字：\n' + REPORT_SCHEMA_DESC,
      user:
        `训练场景：${role.scenario_brief}\n` +
        `对练角色：${role.name}（${role.identity}），性格：${role.personality}\n` +
        `角色的真实诉求（供你评估学员是否挖掘/回应得当，学员不一定知道）：${role.hidden_agenda}\n` +
        `训练目标：${(role.training_goals || []).join('、')}\n\n` +
        `完整对话记录：\n${transcript}\n\n` +
        `请基于以上对话，生成一份结构化学习报告，对学员（而非角色）的表现进行评分和点评。`
    });
    res.json({ report });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || '报告生成失败' });
  }
});

const PORT = process.env.PORT || 3210;
app.listen(PORT, () => {
  console.log(`AI陪练 已启动: http://localhost:${PORT}`);
});
