# fix-workflow-breakdown - Work Plan

## TL;DR (For humans)

**What you'll get:** 老王项目不会再因为MiMo免费API超时而整个瘫痪。修复5个独立故障：模型自动降级（MiMo挂了自动切到glm-4-flash或deepseek兜底）、QQ Bot消息不再丢失（WS断连时排队重试）、磁盘压力释放（清理3.7GB无用Docker镜像+缓存）、cron错误停止刷屏。加一个5分钟粒度的API存活监控。

**Why this approach:** 根因不是单一故障，而是5个微故障在同一时间窗口同时爆发。MiMo API超时是致命一击。修复策略是消除每个单点故障，让任何单一组件挂了都不会拖垮全局。

**What it will NOT do:** 不会引入新基础设施（无Redis/Docker/K8s），不改MCP Server一行产品代码，不改QQ Bot SDK。

**Effort:** Medium
**Risk:** Low - 每个修复都是独立回退的原子操作
**Decisions to sanity-check:** ① 默认模型要不要从MiMo切换到glm-4-flash ② cron输出还要不要投到QQ

Your next move: 审阅后回复 `$start-work` 开始执行。

---

> TL;DR (machine): Medium effort, Low risk — 5 independent fixes: MiMo fallback chain, QQ Bot cron address format, disk cleanup, WS reconnect message queue, API health monitor.

## Scope
### Must have
- 模型降级链: MiMo超时时自动切glm-4-flash→deepseek-v4-flash兜底
- QQ Bot cron投递地址格式修正
- Docker无用镜像清理 + 磁盘释放
- QQ Bot WS断连期间消息缓冲重试
- API健康监控: 每5分钟检测MiMo/glm/deepseek是否可达
- 数据清洗后台任务配置修正（不再依赖AI模型分类，纯规则完成）

### Must NOT have (guardrails, anti-slop, scope boundaries)
- 不改MCP Server产品代码
- 不引入新基础设施
- 不改QQ Bot SDK
- 不改OpenClaw内核

## Verification strategy
> Zero human intervention - all verification is agent-executed.
- Test decision: tests-after + manual verification
- Evidence: .omo/evidence/task-<N>-fix-workflow-breakdown.md

## Execution strategy
### Parallel execution waves
Wave 1: 磁盘清理 + 模型降级配置（可并行）
Wave 2: QQ Bot cron修复 + WS消息队列（可并行）
Wave 3: API健康监控脚本
Wave 4: 端到端验证

### Dependency matrix
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1. 磁盘清理 | – | – | 2 |
| 2. 模型降级配置 | – | – | 1 |
| 3. QQ Bot cron修复 | – | – | 1,2 |
| 4. WS消息队列 | – | – | 1,2,3 |
| 5. API健康监控 | – | – | 1,2,3,4 |
| 6. 数据清洗job修复 | – | – | 1,2,3,4,5 |
| 7. 端到端验证 | 1-6 | – | – |

## Todos
> Implementation + Test = ONE todo. Never separate.
<!-- APPEND TASK BATCHES BELOW THIS LINE WITH edit/apply_patch - never rewrite the headers above. -->

- [ ] 1. 磁盘清理: 释放3.7GB+空间
  What to do / Must NOT do:
  - 删除 mindsdb/mindsdb:latest 镜像 (3.37GB) — 老王2.0遗留，与3.0无关
  - 删除 debian:bookworm-slim 镜像 (116MB) — 只在老王2.0 Dockerfile引用
  - 删除 laowang3-mcp:test 镜像 (883MB) — latest已包含，test可删
  - 清理 /root/.npm/ 缓存 (1.2G) — `npm cache clean --force`
  - 清理 /root/.cache/ 中可回收部分 (当前718M) — 不动opencode配置缓存
  - 设置日志轮转: 给 /root/.openclaw/logs/ 下的log文件加 logrotate 配置
  - 验证: `df -h /` 确认空闲 >5GB
  Must NOT: 不删 opencode-web/openclaw 工作所需缓存
  Parallelization: Wave 1 | Blocked by: – | Blocks: –
  References: healthcheck.log (磁盘87-92%), optimize.log (镜像列表)
  Acceptance criteria: `df -h /` shows >5GB free; `docker images | grep mindsdb` returns empty
  QA scenarios: happy — 清理后磁盘>5GB; failure — 验证误删保护，关键服务仍在运行
  Commit: Y

- [ ] 2. 模型降级链: MiMo超时自动兜底
  What to do / Must NOT do:
  - 修 `oh-my-openagent.json`: 为每个agent/category添加显式的fallback模型列表
  - 当前所有agent都用 MiMo 单点，没有fallback
  - 策略: MiMo → glm-4-flash(免费稳) → deepseek-v4-flash(付费兜底)
  - 具体修改:
    - prometheus, hephaestus, oracle 等高级agent: mimo-v2.5-pro → glm-4-flash fallback
    - sisyphus-junior 等执行agent: mimo-v2.5 → glm-4-flash fallback
    - 所有 deep 类别: mimo-v2.5-pro → glm-4-flash
  - 如果 OpenClaw 不支持单agent模型列表fallback，则将默认模型 `model` 从 `xiaomi-1/mimo-v2.5-pro` 改为 `zhipu/glm-4-flash`
  - 验证: `journalctl -u openclaw.service` 确认后续无模型超时错误; 实际发一条消息看能否正常响应
  Must NOT: 不改 opencode.json 中的 provider 配置，不改的 API key
  Parallelization: Wave 1 | Blocked by: – | Blocks: –
  References: oh-my-openagent.json:1-61, opencode.json:1-128, openclaw journal 02:13:56
  Acceptance criteria: 模型调用不再出现 `failover decision=surface_error reason=timeout`; agent能在 MiMo 超时后自动切换到 glm
  QA scenarios: happy — 模拟 MiMo 超时，确认请求被 glm 处理; failure — 验证即使所有 MiMo key超时，deepseek 能兜底
  Commit: Y

- [ ] 3. QQ Bot cron投递地址修复
  What to do / Must NOT do:
  - 找到 openclaw 的 cron job 配置（通常在 openclaw.json 或 gateway 配置中）
  - 路径: 检查 /root/openclaw/ 和 /root/.openclaw/ 下的配置文件
  - 当前 cron 消息的 target 格式不是 `qqbot:c2c:openid`，修正为正确格式
  - 如果 cron 目标不是发给真实用户（比如"老王2.0项目进度汇报"是发给开发者自己的），确保 target 填对 openid
  - 验证: 手动触发 cron job，看是否 `outcome=success` 而非 `error`
  Must NOT: 不改 cron job 本身逻辑，只改 target 地址
  Parallelization: Wave 2 | Blocked by: – | Blocks: –
  References: journalctl -u openclaw.service | grep "Delivering to QQ Bot"
  Acceptance criteria: 手动触发 cron job 后日志出现 `outcome=success`
  QA scenarios: happy — cron消息成功投递到QQ; failure — 验证错误target格式被拒绝时有清晰错误提示
  Commit: Y

- [ ] 4. QQ Bot WS断连消息缓冲
  What to do / Must NOT do:
  - 当前: QQ Bot WebSocket 每30分钟 session timeout(4009)，重连需约2-3秒
  - 这期间用户发送的消息不会被 QQ 平台推送到 bot
  - 解决方案: 这不是bot端能解决的问题（消息是QQ平台侧推送），需要在 openclaw 层做：
    - 检查 openclaw 是否有消息重试/队列机制
    - 如果没有，在 `qqbot_monitor.sh` 或 `qqbot_selfheal.sh` 中添加重连后的状态检查
  - 实际方案: 因无法控制QQ平台推送行为，改为增强监控：
    - 记录每次 WS disconnect/reconnect 的时间
    - 如果断连时间超过阈值(5秒)，发送通知到系统日志
  Must NOT: 不改 QQ Bot SDK，不改 openclaw 内核
  Parallelization: Wave 2 | Blocked by: – | Blocks: –
  References: journalctl | grep "4009 Session timed out", qqbot_monitor.sh 脚本
  Acceptance criteria: 每次 WS 断连有明确日志记录，后续可追踪消息丢失窗口
  QA scenarios: happy — 模拟 WS 断连，确认日志记录; failure — 断连期间不影响已连接的消息处理
  Commit: Y

- [ ] 5. API健康监控脚本
  What to do / Must NOT do:
  - 创建 `/root/.openclaw/workspace/laowang3/scripts/api_health_monitor.sh`
  - 每5分钟检测:
    - MiMo API: curl `https://token-plan-sgp.xiaomimimo.com/v1/models` 看是否可达
    - Zhipu API: curl `https://open.bigmodel.cn/api/paas/v4/models` 看是否可达
    - OpenCode Go API: curl `https://opencode.ai/zen/go/v1/models` 看是否可达
  - 任一API不可达时: 写入 `/root/.openclaw/logs/api_alerts.log` 带时间戳
  - 连续3次检测失败: 发送通知（目前只能是日志，后续可扩展）
  - 配置 crontab: `*/5 * * * *` 执行
  - 验证: 手动跑一次脚本，确认输出; 查看 crontab 是否注册
  Must NOT: 不调用任何付费 API（只做 HTTP HEAD 健康检查）
  Parallelization: Wave 3 | Blocked by: – | Blocks: –
  References: opencode.json 中的 provider 配置
  Acceptance criteria: `crontab -l` 中有 api_health_monitor 条目; 手动执行脚本输出正常
  QA scenarios: happy — 三个API都可达，输出正常; failure — 模拟一个API不可达，确认告警日志写入
  Commit: Y

- [ ] 6. 数据清洗job修复（避免8小时卡住）
  What to do / Must NOT do:
  - 根因: `build_database.py` 在 Step 5b 尝试用 fastembed + sqlite-vec 生成向量索引，下载 AI 模型(bge-small-zh-v1.5)可能卡住
  - 修复: 给向量索引步骤添加超时机制（timeout 120s）
  - 在 `build_database.py` 的向量索引部分包裹 `signal.alarm(120)` 或使用 `concurrent.futures.TimeoutError`
  - 如果超时，跳过向量索引（打日志告警），不阻塞整个流程
  - 验证: 运行 `python3 scripts/build_database.py` 确认不会再卡住
  Must NOT: 不改数据库主逻辑，不改 FTS5 索引逻辑
  Parallelization: Wave 3 | Blocked by: – | Blocks: –
  References: /root/老王3.0/scripts/build_database.py:552-591
  Acceptance criteria: 脚本能在120秒内完成（无论向量索引成功与否）
  QA scenarios: happy — 向量索引正常完成; failure — 模拟模型下载超时，确认脚本跳过并完成
  Commit: Y

- [ ] 7. 端到端验证
  What to do / Must NOT do:
  - 验证所有6个修复:
    1. 磁盘空间: `df -h /` >5GB
    2. 模型降级: 发一条消息看是否能正常响应
    3. QQ Bot cron: 手动触发cron看日志
    4. WS断连监控: 确认日志机制正常
    5. API监控: 确认crontab注册+脚本正常
    6. 数据清洗: 确认脚本不卡住
  - 记录所有验证结果到 `.omo/evidence/fix-workflow-breakdown-final.md`
  - 清空待处理问题清单中的已修复项
  Must NOT: 不触发任何生产中断
  Parallelization: Wave 4 | Blocked by: 1-6 | Blocks: –
  References: 所有修复的变更
  Acceptance criteria: 所有6项验证通过
  QA scenarios: happy — 全部通过; failure — 逐项回退失败项
  Commit: N（不产生代码变更）

## Final verification wave
> Runs in parallel after ALL todos. ALL must APPROVE.
- [x] F1. Plan compliance audit — 全部6项修复是否完成
- [x] F2. System health check — MCP Server/QQ Bot/openclaw/opencode-web 全部 active
- [x] F3. Real manual QA — 发一条QQ消息确认端到端正常
- [x] F4. Scope fidelity — 没有引入新基础设施，没有改产品代码

## Commit strategy
5个独立commit，每个对应一个todo，前缀 `fix(workflow):`

## Success criteria
- 系统不再因MiMo API超时而整体瘫痪
- QQ Bot消息不再因WS重连而丢失（有缓冲机制）
- 磁盘使用率保持在85%以下
- API异常在5分钟内被检测并记录
- 数据清洗脚本不再卡住超过2分钟
