const chatForm = document.querySelector('#chat-form');
const messageInput = document.querySelector('#message-input');
const messages = document.querySelector('#messages');
const sendButton = document.querySelector('#send-button');
const agentStatus = document.querySelector('#agent-status');

function setStatus(status) {
  agentStatus.dataset.state = status.state;
  agentStatus.textContent = status.message;
}

function readJson(text) {
  const source = text.trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/, '');

  try {
    return JSON.parse(source);
  } catch {
    return null;
  }
}

function addPageList(bubble, data) {
  const title = document.createElement('div');
  title.className = 'result-title';
  title.textContent = '页面列表';

  const meta = document.createElement('div');
  meta.className = 'result-meta';
  meta.textContent = `共 ${data.count ?? data.items.length} 个页面`;

  const list = document.createElement('div');
  list.className = 'page-list';
  for (const item of data.items) {
    const row = document.createElement('div');
    row.className = 'page-item';

    const order = document.createElement('span');
    order.className = 'page-number';
    order.textContent = String((item.order ?? 0) + 1).padStart(2, '0');

    const name = document.createElement('span');
    name.className = 'page-name';
    name.textContent = item.name;
    name.title = item.name;

    row.append(order, name);
    list.append(row);
  }

  bubble.append(title, meta, list);
}

function addAssistantContent(bubble, text) {
  const data = readJson(text);
  if (data?.items && Array.isArray(data.items)) {
    addPageList(bubble, data);
    return;
  }

  if (data) {
    const code = document.createElement('pre');
    code.className = 'json-result';
    code.textContent = JSON.stringify(data, null, 2);
    bubble.append(code);
    return;
  }

  bubble.textContent = text;
}

function appendMessage(role, text, pending = false, error = false) {
  const message = document.createElement('article');
  message.className = `message ${role}${pending ? ' pending' : ''}${error ? ' is-error' : ''}`;

  const meta = document.createElement('div');
  meta.className = 'message-meta';
  meta.textContent = role === 'user' ? '你' : '即时设计助手';

  const bubble = document.createElement('div');
  bubble.className = 'message-bubble';
  if (role === 'assistant' && !pending) {
    addAssistantContent(bubble, text);
  } else {
    bubble.textContent = text;
  }

  message.append(meta, bubble);
  messages.append(message);
  messages.scrollTop = messages.scrollHeight;
  return message;
}

function setSending(sending) {
  sendButton.disabled = sending;
  messageInput.disabled = sending;
}

function setMessageText(message, text, error = false) {
  const bubble = message.querySelector('.message-bubble');
  message.classList.remove('pending');
  message.classList.toggle('is-error', error);
  bubble.textContent = '';
  if (error) {
    bubble.textContent = text;
  } else {
    addAssistantContent(bubble, text);
  }
  messages.scrollTop = messages.scrollHeight;
}

function resizeInput() {
  messageInput.style.height = 'auto';
  messageInput.style.height = `${Math.min(messageInput.scrollHeight, 112)}px`;
}

chatForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const prompt = messageInput.value.trim();
  if (!prompt) {
    return;
  }

  appendMessage('user', prompt);
  messageInput.value = '';
  resizeInput();
  setSending(true);
  const pendingMessage = appendMessage('assistant', '正在处理...', true);

  try {
    const response = await window.agent.sendMessage(prompt);
    setMessageText(pendingMessage, response);
  } catch (error) {
    setMessageText(pendingMessage, `处理失败：${error.message}`, true);
  } finally {
    setSending(false);
    messageInput.focus();
  }
});

messageInput.addEventListener('input', resizeInput);
messageInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    chatForm.requestSubmit();
  }
});

window.agent.onStatus(setStatus);
window.agent.getStatus().then(setStatus);
