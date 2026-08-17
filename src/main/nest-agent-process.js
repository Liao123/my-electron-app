const { spawn } = require('child_process');
const path = require('path');

function createNestAgentProcess(onStatus) {
  const nestDir = path.join(__dirname, '../../nest-demo');
  let status = { state: 'starting', message: '正在连接 Agent' };
  const setStatus = (next) => {
    status = next;
    onStatus(status);
  };

  // 直接启动编译后的 Nest 入口，避免 Windows 下 npm.cmd 的兼容问题。
  const nodeCommand = process.env.npm_node_execpath || 'node';
  const child = spawn(nodeCommand, [path.join(nestDir, 'dist', 'main.js')], {
    cwd: nestDir,
    stdio: 'inherit',
    windowsHide: true
  });

  child.on('error', (error) => {
    setStatus({ state: 'error', message: `Nest 启动失败：${error.message}` });
  });

  // Nest 启动后由 /agent/status 告诉 Electron Agent 是否已准备好。
  async function readStatus() {
    if (status.state !== 'starting') return;

    try {
      const response = await fetch('http://127.0.0.1:3000/agent/status');
      if (response.ok) {
        setStatus(await response.json());
      }
    } catch {
      // 服务仍在启动，下一轮继续读取状态。
    }
    setTimeout(readStatus, 300);
  }

  readStatus();
  child.on('exit', () => setStatus({ state: 'error', message: 'Agent 已退出' }));

  return {
    getStatus: () => status,
    async chat(message) {
      if (status.state !== 'ready') throw new Error(status.message);

      const response = await fetch('http://127.0.0.1:3000/agent/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Agent 请求失败。');
      return data.answer;
    },
    stop: () => child.kill()
  };
}

module.exports = { createNestAgentProcess };
