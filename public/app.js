const state = {
  industry: '医药',
  difficulty: '进阶',
  scenario: '',
  role: null,
  history: [] // { role: 'user'|'assistant', text }
};

const $ = (sel) => document.querySelector(sel);
const views = {
  setup: $('#view-setup'),
  role: $('#view-role'),
  chat: $('#view-chat'),
  report: $('#view-report')
};

function showView(name) {
  Object.values(views).forEach((v) => v.classList.add('hidden'));
  views[name].classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setLoading(on, text) {
  const overlay = $('#loading-overlay');
  if (text) $('#loading-text').textContent = text;
  overlay.classList.toggle('hidden', !on);
}

function chipGroup(containerId, onChange) {
  const container = document.getElementById(containerId);
  container.querySelectorAll('.chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      onChange(btn.dataset.value);
    });
  });
}

chipGroup('industry-chips', (v) => (state.industry = v));
chipGroup('difficulty-chips', (v) => (state.difficulty = v));

$('#scenario-input').addEventListener('input', (e) => {
  state.scenario = e.target.value;
});

// ---------- 生成角色 ----------
async function generateRole() {
  setLoading(true, 'AI 正在生成陪练角色…');
  try {
    const res = await fetch('/api/generate-role', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        industry: state.industry,
        scenario: state.scenario,
        difficulty: state.difficulty
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '生成失败');
    state.role = data.role;
    state.history = [];
    renderRoleCard();
    showView('role');
  } catch (err) {
    alert('角色生成失败：' + err.message);
  } finally {
    setLoading(false);
  }
}

function renderRoleCard() {
  const r = state.role;
  $('#role-card').innerHTML = `
    <div class="role-head">
      <div class="role-avatar">${r.avatar || '🙂'}</div>
      <div>
        <div class="role-name">${r.name}<span class="role-badge">${r.difficulty}</span></div>
        <div class="role-sub">${r.age}岁 · ${r.identity}</div>
      </div>
    </div>
    <div class="role-section">
      <h4>性格特点</h4>
      <p>${r.personality}</p>
    </div>
    <div class="role-section">
      <h4>背景故事</h4>
      <p>${r.background}</p>
    </div>
    <div class="role-section">
      <h4>本次场景</h4>
      <p>${r.scenario_brief}</p>
    </div>
    <div class="role-section">
      <h4>训练目标</h4>
      <div class="role-goals">${(r.training_goals || []).map((g) => `<span>${escapeHtml(g)}</span>`).join('')}</div>
    </div>
    <div class="opening-quote">“${r.opening_line}”</div>
  `;

  $('#side-role').innerHTML = `
    <div class="role-avatar">${r.avatar || '🙂'}</div>
    <div>
      <div class="role-name">${r.name}</div>
      <div class="role-sub">${r.identity}</div>
    </div>
  `;
  $('#side-goals-list').innerHTML = (r.training_goals || [])
    .map((g) => `<li>${escapeHtml(g)}</li>`)
    .join('');
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

$('#btn-generate-role').addEventListener('click', generateRole);
$('#btn-regenerate').addEventListener('click', generateRole);

// ---------- 开始对话 ----------
$('#btn-start-chat').addEventListener('click', () => {
  $('#chat-messages').innerHTML = '';
  state.history = [];
  showView('chat');
  // 角色开场白
  appendMessage('assistant', state.role.opening_line);
  state.history.push({ role: 'assistant', text: state.role.opening_line });
});

function appendMessage(role, text) {
  const wrap = document.createElement('div');
  wrap.className = `msg ${role === 'user' ? 'user' : 'assistant'}`;
  wrap.innerHTML = `
    <div class="msg-avatar">${role === 'user' ? '🧑‍💻' : (state.role.avatar || '🙂')}</div>
    <div class="msg-bubble">${escapeHtml(text)}</div>
  `;
  $('#chat-messages').appendChild(wrap);
  $('#chat-messages').scrollTop = $('#chat-messages').scrollHeight;
  return wrap.querySelector('.msg-bubble');
}

const chatInput = $('#chat-input');
chatInput.addEventListener('input', () => {
  chatInput.style.height = 'auto';
  chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
});
chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});
$('#btn-send').addEventListener('click', sendMessage);

let sending = false;
async function sendMessage() {
  const text = chatInput.value.trim();
  if (!text || sending) return;
  sending = true;
  chatInput.value = '';
  chatInput.style.height = 'auto';
  $('#btn-send').disabled = true;

  appendMessage('user', text);
  state.history.push({ role: 'user', text });

  const bubble = appendMessage('assistant', '');
  bubble.parentElement.classList.add('typing');
  let full = '';

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: state.role, history: state.history })
    });
    if (!res.ok || !res.body) throw new Error('对话请求失败');

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop();
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const payload = line.slice(6);
        if (payload === '[DONE]') continue;
        try {
          const obj = JSON.parse(payload);
          if (obj.delta) {
            full += obj.delta;
            bubble.textContent = full;
            $('#chat-messages').scrollTop = $('#chat-messages').scrollHeight;
          }
          if (obj.error) throw new Error(obj.error);
        } catch (e) {
          if (e.message && e.message !== payload) console.error(e);
        }
      }
    }
  } catch (err) {
    bubble.textContent = '（对话出现问题：' + err.message + '）';
  } finally {
    bubble.parentElement.classList.remove('typing');
    state.history.push({ role: 'assistant', text: full });
    sending = false;
    $('#btn-send').disabled = false;
  }
}

// ---------- 生成报告 ----------
$('#btn-finish').addEventListener('click', generateReport);
$('#btn-retry-scenario').addEventListener('click', () => {
  showView('role');
});
$('#btn-restart').addEventListener('click', () => {
  showView('setup');
});

async function generateReport() {
  const userTurns = state.history.filter((h) => h.role === 'user');
  if (userTurns.length === 0) {
    alert('还没有开始对话哦，先和角色聊几句吧～');
    return;
  }
  setLoading(true, 'AI 正在生成学习报告…');
  try {
    const res = await fetch('/api/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: state.role, history: state.history })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '生成失败');
    renderReport(data.report);
    showView('report');
  } catch (err) {
    alert('报告生成失败：' + err.message);
  } finally {
    setLoading(false);
  }
}

function renderReport(report) {
  const dimHtml = report.dimensions
    .map(
      (d) => `
      <div class="dim-row">
        <div class="dim-row-head"><b>${escapeHtml(d.name)}</b><span>${d.score}分</span></div>
        <div class="dim-bar-track"><div class="dim-bar-fill" style="width:${d.score}%"></div></div>
        <div class="dim-comment">${escapeHtml(d.comment)}</div>
      </div>`
    )
    .join('');

  $('#report-card').innerHTML = `
    <div class="report-score-head">
      <div class="score-circle" style="--pct:${report.overall_score}">
        <div class="score-circle-inner"><b>${report.overall_score}</b><span>综合得分</span></div>
      </div>
      <div class="report-summary">
        <h2>本次陪练评估</h2>
        <p>${escapeHtml(report.summary)}</p>
      </div>
    </div>

    <div class="dim-list">${dimHtml}</div>

    <div class="report-grid">
      <div class="report-block strengths">
        <h4>👍 做得好的地方</h4>
        <ul>${report.strengths.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
      </div>
      <div class="report-block improve">
        <h4>🎯 可以改进的地方</h4>
        <ul>${report.improvements.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
      </div>
    </div>

    <div class="golden-lines">
      <h4>🏆 金牌话术建议</h4>
      <ul>${report.golden_lines.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
    </div>

    <div class="next-step"><b>下一步建议：</b>${escapeHtml(report.next_step)}</div>
  `;
}
