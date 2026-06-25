# fix-default-model - Work Plan

## TL;DR (For humans)

**What you'll get:** OpenCode 默认使用小米 1M 上下文模型，不会再自动跳回 DeepSeek。

**Why this approach:** 只需修改 `opencode.json` 中的两行配置，不改动任何其他文件，风险极低、立竿见影。

**What it will NOT do:** 不修改任何其他 provider 配置、不删除 DeepSeek provider、不影响已有会话。

**Effort:** Quick
**Risk:** Low - 仅修改两行文本配置
**Decisions to sanity-check:** 确认选择 xiaomi-1 账号而非 xiaomi-2~5

Your next move: 审阅下方计划，回复 `approve` 批准执行。执行只需 10 秒。

---

> **TL;DR (machine):** Quick | Low risk | 1 todo: edit 2 lines in opencode.json to swap default model from deepseek-v4-flash (128K) to mimo-v2.5-pro (1M)

## Scope
### Must have
- 将 `opencode.json` 的 `"model"` 从 `"opencode-go/deepseek-v4-flash"` 改为 `"xiaomi-1/mimo-v2.5-pro"`
- 将 `"small_model"` 从 `"zhipu/glm-4-flash"` 改为 `"xiaomi-1/mimo-v2.5"`

### Must NOT have
- 不修改任何其他配置行
- 不删除 DeepSeek 或其他 provider
- 不修改 `~/.config/opencode/config.json`（那是另一个配置层）

## Verification strategy
- Test decision: 无（纯配置修改，工具可验证）
- Evidence: `.omo/evidence/task-1-fix-default-model.json`

## Execution strategy
### Parallel execution waves
Wave 1: 单任务，无并行需要

### Dependency matrix
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1 | — | — | — |

## Todos
- [x] 1. 修改 opencode.json 默认模型为 Xiaomi MiMo
  What to do / Must NOT do: 编辑 `/root/.config/opencode/opencode.json`，将第 126 行 `"opencode-go/deepseek-v4-flash"` 改为 `"xiaomi-1/mimo-v2.5-pro"`，将第 127 行 `"zhipu/glm-4-flash"` 改为 `"xiaomi-1/mimo-v2.5"`。
  使用 Edit 工具进行精确替换。
  Parallelization: Wave 1 | Blocked by: — | Blocks: —
  References: `/root/.config/opencode/opencode.json` lines 126-127
  Acceptance criteria: 执行 `cat /root/.config/opencode/opencode.json | grep '"model"'` 输出应为 `"model": "xiaomi-1/mimo-v2.5-pro"`，`cat /root/.config/opencode/opencode.json | grep '"small_model"'` 输出应为 `"small_model": "xiaomi-1/mimo-v2.5"`
  QA scenarios: 验证命令：`cat /root/.config/opencode/opencode.json` 确认第 126-127 行已修改。Evidence `.omo/evidence/task-1-fix-default-model.json`
  Commit: N（这是用户全局配置，不归项目仓库管理）

## Final verification wave
- [x] F1. 验证 `"model"` 值已改为 `xiaomi-1/mimo-v2.5-pro`
- [x] F2. 验证 `"small_model"` 值已改为 `xiaomi-1/mimo-v2.5`
- [x] F3. 验证 DeepSeek 和 GLM 的 provider 配置依然存在（未被误删）

## Commit strategy
全局配置文件，不需要 commit。

## Success criteria
重启 OpenCode 后，默认模型为 "Xiaomi MiMo V2.5 Pro"，不再自动跳回 DeepSeek。
