# 获取即时设计页面列表

## 任务

读取当前即时设计左侧可滚动的文件/页面列表完整内容。

只读，不修改设计稿，不下载文件，不展开、折叠、重命名、隐藏或锁定页面/图层。

## 执行要求

1. 先读取当前页面 DOM 或无障碍树，确认左侧页面列表可见。
2. 优先定位 `#fileMenuList[role="grid"]`；如果网站更新，再根据实际 DOM 定位列表容器。
3. 记录初始 `scrollTop`，采集完成后必须恢复并确认已恢复。
4. 检查搜索或筛选是否生效；若生效，结果必须说明 `filtered: true`。
5. 这是虚拟列表，不能只读取当前可见项。先滚到顶部，再分段向下滚动完整采集。
6. 每项至少读取 `name`、`rowTop`、`rowHeight`。`rowTop` 优先使用行元素的 `style.top`。
7. 用 `rowTop` 去重，不要用 `name` 去重，因为可能存在同名页面。
8. 每次滚动距离不超过 `clientHeight * 0.75`，等待列表重新渲染后再读取。
9. 到达底部且没有新增行时停止。按 `rowTop` 升序排序并补充 `order`。
10. 若采集期间 `scrollHeight` 改变，丢弃本次结果并最多重试一次。
11. 无法确认完整性时，`complete` 必须为 `false`，不能假设缺失页面不存在。

## 返回格式

```json
{
  "filtered": false,
  "restoredScrollTop": true,
  "complete": true,
  "count": 0,
  "items": [
    { "order": 0, "name": "页面名称", "rowTop": 0, "rowHeight": 32 }
  ]
}
```
