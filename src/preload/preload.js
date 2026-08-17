const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('sidebarLayout', {
  setWidth: (width) => ipcRenderer.send('sidebar:set-width', width),
  onWidthChange: (callback) => {
    ipcRenderer.on('sidebar:width-change', (_event, width) => {
      callback(width);
    });
  }
});

contextBridge.exposeInMainWorld('agent', {
  getStatus: () => ipcRenderer.invoke('agent:get-status'),
  sendMessage: (message) => ipcRenderer.invoke('agent:send-message', message),
  onStatus: (callback) => {
    ipcRenderer.on('agent:status', (_event, status) => {
      callback(status);
    });
  }
});
