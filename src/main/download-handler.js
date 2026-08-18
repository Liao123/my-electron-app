const { app } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');

// Electron 和 Nest 进程通过这个临时文件共享下载状态  关于下载的都在这里处理 包括位置状态
const STATUS_FILE = path.join(
  os.tmpdir(),
  'my-electron-app-download.json'
);

function writeStatus(status) {
  fs.writeFileSync(
    STATUS_FILE,
    JSON.stringify({
      ...status,
      updatedAt: Date.now()
    }),
    'utf8'
  );
}

function getFileInfo(filePath) {
  try {
    const stat = fs.statSync(filePath);

    return {
      exists: true,
      size: stat.size
    };
  } catch {
    return {
      exists: false,
      size: 0
    };
  }
}

function uniqueDownloadPath(directory, filename) {
  const extension = path.extname(filename);
  const name = path.basename(filename, extension);

  let number = 0;
  let filePath = path.join(directory, filename);

  while (fs.existsSync(filePath)) {
    number += 1;
    filePath = path.join(
      directory,
      `${name} (${number})${extension}`
    );
  }

  return filePath;
}

function enableSilentDownloads(webContents) {
  webContents.session.on('will-download', (_event, item) => {
    const filename = item.getFilename();

    const filePath = uniqueDownloadPath(
      app.getPath('downloads'),
      filename
    );

    // 先指定静默保存路径
    item.setSavePath(filePath);

    // 记录下载已经开始
    writeStatus({
      state: 'started',
      filename,
      path: filePath,
      exists: false,
      size: 0
    });

    // 下载结束后记录最终状态
    item.once('done', (_event, state) => {
      const fileInfo = getFileInfo(filePath);

      writeStatus({
        state,
        filename,
        path: filePath,
        exists: fileInfo.exists,
        size: fileInfo.size
      });
    });
  });
}

module.exports = {
  enableSilentDownloads,
  STATUS_FILE
};