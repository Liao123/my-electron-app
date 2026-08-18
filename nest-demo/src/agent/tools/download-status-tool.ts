import { DynamicStructuredTool } from "@langchain/core/tools";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { z } from "zod";
// Electron 和 Nest 进程通过这个临时文件共享下载状态 判读浏览器下载的文件 是否成功
// completed    下载成功
// cancelled    下载取消
// interrupted  下载中断
// timeout      超过 10 秒仍未完成
const statusFile = join(
  tmpdir(),
  "my-electron-app-download.json",
);

// 轮询间隔和最长等待时间，避免 Agent 过早读取下载状态。
const checkInterval = 200;
const maxWaitTime = 10000;

// 读取 Electron 下载处理器写入的最新状态。
function readDownloadStatus() {
  try {
    return JSON.parse(
      readFileSync(statusFile, "utf8"),
    );
  } catch {
    return {
      state: "none",
      filename: null,
      path: null,
      exists: false,
      size: 0,
      reason: "还没有下载记录",
    };
  }
}

// 异步等待不会阻塞 Node 的事件循环。
function sleep(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

// 等待本次下载进入最终状态，而不是误读上一次下载记录。
async function waitForDownload(afterUpdatedAt?: number) {
  const deadline = Date.now() + maxWaitTime;
  let status = readDownloadStatus();

  while (Date.now() < deadline) {
    const isNewDownload =
      afterUpdatedAt === undefined || status.updatedAt > afterUpdatedAt;

    // 只有时间戳更新后，才认为这是点击导出产生的新下载。
    if (
      isNewDownload &&
      status.state === "completed" &&
      status.exists === true &&
      status.size > 0
    ) {
      return status;
    }

    // 下载被取消或中断时立即结束等待。
    if (
      isNewDownload &&
      ["cancelled", "interrupted"].includes(status.state)
    ) {
      return status;
    }

    // 下载还没结束，稍后再读取一次 JSON。
    await sleep(checkInterval);
    status = readDownloadStatus();
  }

  return {
    ...status,
    state: "timeout",
    reason: `等待下载超过 ${maxWaitTime / 1000} 秒`,
  };
}

export function createDownloadStatusTool() {
  return new DynamicStructuredTool({
    // 这是 Agent 使用的本地工具，不会操作浏览器。
    name: "get_latest_download",
    description:
      "读取最近一次 Electron 下载结果。只读取下载状态，不操作网页。导出前先不等待地读取一次并记录 updatedAt；点击导出后，传入 waitForCompletion=true 和之前的 afterUpdatedAt，让工具内部等待本次下载完成。",
    // 不等待时只读取一次；等待时使用点击前的时间戳过滤旧记录。
    schema: z.object({
      waitForCompletion: z.boolean().optional(),
      afterUpdatedAt: z.number().optional(),
    }),
    func: async ({ waitForCompletion, afterUpdatedAt }) => {
      const status = waitForCompletion
        ? await waitForDownload(afterUpdatedAt)
        : readDownloadStatus();

      return JSON.stringify(status);
    },
  });
}
