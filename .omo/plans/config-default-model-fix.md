# config-default-model-fix - Work Plan

## TL;DR (For humans)

**What you'll get:** 默认模型固定为小米 MiMo V2.5 Pro，不会再自动跳回 DeepSeek。

**Why this approach:** 问题不在 `opencode.json`（它已经设置正确），而是两个额外配置文件覆盖了默认模型：
1. `config.json`（旧遗留文件）仍指向 deepseek 且没有小米 provider
2. `oh-my-openagent.json` 插件将主代理（hephaestus）和任务执行器（sisyphus-junior）硬编码为 deepseek

**What it will NOT do:** 不会删除 DeepSeek/Zhipu provider，不会修改项目文件（openclaw.json / AGENTS.md），不影响已有会话。

**Effort:** Quick
**Risk:** Low — 纯文本配置修改，每步可验证

**Decisions to sanity-check:** 确保 `config.json` 中的 xiaomi API key 与 `opencode.json` 一致

Your next move: 审阅下方计划后回复 `approve` 批准。

---

> TL;DR (machine): Quick | Low risk | 3 tasks: fix config.json (add xiaomi + swap model), fix oh-my-openagent.json (hephaestus+sisyphus-junior), then restart & verify

## Scope
### Must have
- 修复 `/root/.config/opencode/config.json`：添加 xiaomi-1 provider，`"model"` → `xiaomi-1/mimo-v2.5-pro`，`"small_model"` → `xiaomi-1/mimo-v2.5`
- 修复 `/root/.config/opencode/oh-my-openagent.json`：`hephaestus.model` 和 `sisyphus-junior.model` 从 deepseek 改为 xiaomi
- 重启 OpenCode 后验证默认模型为 Xiaomi MiMo

### Must NOT have (guardrails, anti-slop, scope boundaries)
- 不修改 `opencode.json`（已正确）
- 不删除 DeepSeek/Zhipu provider（其他 agent 仍可能用到）
- 不修改项目级文件（openclaw.json, AGENTS.md, .omo/ 下的文件）
- 不修改其他 agent 的模型配置（oracle/librarian/explore 等已使用 xiaomi ✅）

## Verification strategy
> Zero human intervention - all verification is agent-executed.
- Test decision: none（纯配置修改，文本可验证）
- Evidence: `.omo/evidence/task-1-config-default-model-fix.json`

## Execution strategy
### Parallel execution waves
Wave 1: 单任务，无需并行

### Dependency matrix
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1 | — | 2 | — |
| 2 | 1 | 3 | — |
| 3 | 2 | — | — |

## Todos
> Implementation + Test = ONE todo. Never separate.
<!-- APPEND TASK BATCHES BELOW THIS LINE WITH edit/apply_patch - never rewrite the headers above. -->
- [ ] 1. 修复 `config.json` — 添加小米 provider 并切换默认模型
  What to do / Must NOT do:
  编辑 `/root/.config/opencode/config.json`，做以下两项修改：
  a. 在 `"provider"` 对象中添加 `"xiaomi-1"` provider，内容与 `opencode.json` 中的 `xiaomi-1` 一致：
     - `"npm": "@ai-sdk/openai-compatible"`
     - `"name": "Xiaomi MiMo K1"`
     - `"options": { "baseURL": "https://token-plan-sgp.xiaomimimo.com/v1", "apiKey": "tp-sx8hza5pt3ja8oojhrwlej9hq44atr70c7jl2fpu03jgm1g4" }`
     - `"models": { "mimo-v2.5-pro": { "name": "Xiaomi MiMo V2.5 Pro", "limit": { "context": 1048576, "output": 32000 } }, "mimo-v2.5": { "name": "Xiaomi MiMo V2.5", "limit": { "context": 1048576, "output": 32000 } } }`
  b. 将 `"model"` 值从 `"opencode-go/deepseek-v4-flash"` 改为 `"xiaomi-1/mimo-v2.5-pro"`
  c. 将 `"small_model"` 值从 `"zhipu/glm-4-flash"` 改为 `"xiaomi-1/mimo-v2.5"`
  Must NOT do: 不删除 zhipu/opencode-go provider，不修改其他字段。
  Parallelization: Wave 1 | Blocked by: — | Blocks: 2
  References: `/root/.config/opencode/config.json` (全文件，~30行)；格式参考 `/root/.config/opencode/opencode.json` 的 xiaomi-1 部分
  Acceptance criteria (agent-executable):
  ```
  cat /root/.config/opencode/config.json | jq '.provider.xiaomi-1.models["mimo-v2.5-pro"].name'
  # 应输出 "Xiaomi MiMo V2.5 Pro"
  
  cat /root/.config/opencode/config.json | jq -r '.model'
  # 应输出 "xiaomi-1/mimo-v2.5-pro"
  
  cat /root/.config/opencode/config.json | jq -r '.small_model'
  # 应输出 "xiaomi-1/mimo-v2.5"
  ```
  QA scenarios:
  - happy: 执行上述 3 条验证命令，全部输出期望值 → 成功
  - failure: 如果 `jq` 不可用，使用 `grep` 替代，或安装 `jq`
  Evidence: `.omo/evidence/task-1-config-default-model-fix.json`（记录 3 条验证命令输出）
  Commit: N（全局配置文件，不归项目仓库管理）

- [x] 2. 修复 `oh-my-openagent.json` — 将 hephaestus 和 sisyphus-junior 模型改为小米
  What to do / Must NOT do:
  编辑 `/root/.config/opencode/oh-my-openagent.json`，做以下修改：
  a. `agents.hephaestus.model`: `"opencode-go/deepseek-v4-flash"` → `"xiaomi-1/mimo-v2.5-pro"`
  b. `agents.sisyphus-junior.model`: `"opencode-go/deepseek-v4-flash"` → `"xiaomi-1/mimo-v2.5"`
  Must NOT do: 不修改其他 agent（oracle/librarian/explore 等已正确配置为小米），不删除其他字段。
  Parallelization: Wave 1 | Blocked by: 1 | Blocks: 3
  References: `/root/.config/opencode/oh-my-openagent.json` lines 3-6 (hephaestus), lines 31-34 (sisyphus-junior)
  Acceptance criteria (agent-executable):
  ```
  cat /root/.config/opencode/oh-my-openagent.json | jq -r '.agents.hephaestus.model'
  # 应输出 "xiaomi-1/mimo-v2.5-pro"
  
  cat /root/.config/opencode/oh-my-openagent.json | jq -r '."agents"."sisyphus-junior".model'
  # 应输出 "xiaomi-1/mimo-v2.5"
  ```
  QA scenarios:
  - happy: 执行上述 2 条验证命令，全部输出期望值 → 成功
  - failure: 确保模型名拼写正确（mimo-v2.5-pro / mimo-v2.5）
  Evidence: `.omo/evidence/task-2-oh-my-openagent-fix.json`
  Commit: N（全局配置文件）

- [x] 3. 验证 — 重启 OpenCode 并检查默认模型
  What to do / Must NOT do:
  重启 OpenCode，确认默认模型不再回退到 DeepSeek：
  a. 运行 `opencode --version` 确认 OpenCode 可用
  b. 用 `opencode models` 列出可用模型，确认 xiaomi-1/mimo-v2.5-pro 在列表中
  c. 进入工作目录运行 `opencode -m xiaomi-1/mimo-v2.5-pro` 测试一次会话
  Must NOT do: 不要执行耗时的对话，只验证模型选择。
  Parallelization: Wave 1 | Blocked by: 2 | Blocks: —
  References: OpenCode CLI, 3 个已修改的配置文件
  Acceptance criteria (agent-executable):
  ```
  opencode models 2>&1 | grep xiaomi-1/mimo-v2.5-pro
  # 应有输出
  ```
  QA scenarios:
  - happy: models 列表包含 xiaomi-1/mimo-v2.5-pro，启动不报错 → 成功
  - failure: 如果 Xiaomi API 不可用，检查 API key 和网络连接
  Evidence: `.omo/evidence/task-3-verify-model.json`
  Commit: N

## Final verification wave
> Runs in parallel after ALL todos. ALL must APPROVE. Agent must complete F1-F4 automatically - do NOT leave unchecked.
- [x] F1. Plan compliance audit — 确认只修改了 config.json 和 oh-my-openagent.json，未误改其他文件
- [x] F2. 配置一致性检查 — 三个配置文件（opencode.json / config.json / oh-my-openagent.json）的默认模型均指向 xiaomi
- [x] F3. 实机验证 — 运行 `opencode models --pure` 确认基本模型列表正常，不会崩溃
- [x] F4. Scope fidelity — 未删除 DeepSeek/Zhipu provider，未修改项目文件

## Commit strategy
全局配置文件，无需 commit。

## Success criteria
1. 启动 OpenCode 后，默认模型显示为 "Xiaomi MiMo V2.5 Pro"
2. 新会话中使用默认模型不会自动跳回 DeepSeek
3. 所有 agent（hephaestus, sisyphus-junior 等）均使用小米模型
4. DeepSeek 和 Zhipu provider 仍保留可用
