const {
  BrowserWindow,
  WebContentsView
} = require('electron');
const path = require('path');
const { createSidebarLayout } = require('./sidebar-layout');
const { enableSilentDownloads } = require('./download-handler');

const DESIGN_URL =
  'https://js.design/f/I9IiJQ?mode=design&p=VcE4OCP821';

function createMainWindow() {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  const browserView = new WebContentsView();
  mainWindow.contentView.addChildView(browserView);
  enableSilentDownloads(browserView.webContents);

  const disposeSidebarLayout = createSidebarLayout(
    mainWindow,
    browserView
  );

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  browserView.webContents.loadURL(DESIGN_URL);

  mainWindow.on('closed', () => {
    disposeSidebarLayout();

    if (!browserView.webContents.isDestroyed()) {
      browserView.webContents.close();
    }
  });

  return mainWindow;
}

module.exports = { createMainWindow };
