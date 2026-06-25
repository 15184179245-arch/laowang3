# 子任务完成通知音效方案

## 调查结论
- OpenCode Web UI（端口 3080）使用 **SSE**（Server-Sent Events，`GET /api/event`）推送事件，**不是** WebSocket
- 认证方式：Basic Auth，密码来自环境变量 `OPENCODE_SERVER_PASSWORD`
- 音效通过 SSE 事件触发，非 REST API

## 已知触发音效的 SSE 事件

| 事件 | 触发音效 | 默认状态 |
|------|----------|----------|
| `turn-complete` | Agent 音效（`staplebops-01`） | 已开启 |
| `permission.asked` | 权限音效（`staplebops-02`） | 已开启 |
| 含 `error` 字段的事件 | 错误音效（`nope-03`） | 默认关闭 |

## 未知项（需执行者调查）
1. 后台子任务（background task）完成时，SSE 是否推送 `turn-complete` 事件？还是其他事件？还是不推送？
2. 如果后台任务不触发 `turn-complete`，如何让它在完成时推送一个音效事件？

## 建议方案
1. **第一步：确认事件** — 连接 SSE `/api/event`，在跑后台任务时实时监听，精确捕获子任务完成时收到什么事件
2. **第二步：选择策略** — 根据第一步结果决定：
   - 若后台任务已触发 `turn-complete` → 无需额外工作，音效已自动生效
   - 若后台任务触发了其他事件但未发声 → 看能否通过 OpenCode 配置开启该事件的音效
   - 若后台任务完全不推送事件 → 放弃，或改方案（见备选）
3. **第三步：实施** — 执行所选策略

## 备选方案
如果 SSE 方案走不通：
- 用 `question` 工具在子任务完成后提问用户——这也会触发通知
- 不做自动音效，只靠聊天窗口的文字通知

## 前置条件
- 需要能稳定运行 SSE 监听脚本
- 需要跑一次真实后台任务来触发事件
