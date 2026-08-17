const { ipcMain } = require('electron');

const SET_WIDTH_CHANNEL = 'sidebar:set-width';
const WIDTH_CHANGE_CHANNEL = 'sidebar:width-change';
const MIN_SIDEBAR_WIDTH = 240;
const MIN_BROWSER_WIDTH = 320;

function createSidebarLayout(mainWindow, browserView) {
  let sidebarWidth = 400;

  function layout() {
    if (mainWindow.isDestroyed() || browserView.webContents.isDestroyed()) {
      return;
    }

    const [windowWidth, windowHeight] = mainWindow.getContentSize();
    const maxSidebarWidth = Math.max(
      MIN_SIDEBAR_WIDTH,
      windowWidth - MIN_BROWSER_WIDTH
    );

    sidebarWidth = Math.min(
      Math.max(sidebarWidth, MIN_SIDEBAR_WIDTH),
      maxSidebarWidth
    );

    browserView.setBounds({
      x: sidebarWidth,
      y: 0,
      width: Math.max(0, windowWidth - sidebarWidth),
      height: windowHeight
    });

    mainWindow.webContents.send(WIDTH_CHANGE_CHANNEL, sidebarWidth);
  }

  function handleWidthChange(_event, width) {
    if (Number.isFinite(width)) {
      sidebarWidth = width;
      layout();
    }
  }

  ipcMain.on(SET_WIDTH_CHANNEL, handleWidthChange);
  mainWindow.on('resize', layout);
  mainWindow.webContents.once('did-finish-load', layout);
  layout();

  return () => {
    ipcMain.removeListener(SET_WIDTH_CHANNEL, handleWidthChange);
    mainWindow.removeListener('resize', layout);
  };
}

module.exports = { createSidebarLayout };
