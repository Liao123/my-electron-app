const { app, BrowserWindow, ipcMain } = require('electron');
const { createMainWindow } = require('./app-window');
const { createNestAgentProcess } = require('./nest-agent-process');

let agentProcess;

// Nest Agent 通过这个端口连接右侧 WebContentsView。
app.commandLine.appendSwitch('remote-debugging-port', '9223');

app.whenReady().then(() => {
  createMainWindow();

  agentProcess = createNestAgentProcess((status) => {
    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send('agent:status', status);
    }
  });

  ipcMain.handle('agent:get-status', () => agentProcess.getStatus());
  ipcMain.handle('agent:send-message', async (_event, message) => {
    if (typeof message !== 'string' || !message.trim()) {
      throw new Error('消息不能为空。');
    }
    return agentProcess.chat(message.trim());
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('before-quit', () => {
  agentProcess?.stop();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
