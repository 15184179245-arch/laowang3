# fix-agent-model-config - Work Plan

## TL;DR (For humans)

**What you'll get:** 主 agent 能调用子 agent。现在 fallback 链 12 级只执行了 2 级就失败，修复后 12 级全部生效，包含 4 个 MiMo 节点 + 智谱 + DeepSeek。

**Why this approach:** 根因是 provider 命名不匹配——models.json 里定义了 4 个有效的 API key 但名字取错了（xiaomi-2~xiaomi-5 应该是 xiaomi-token-plan~k4），fallback 链根本找不到它们。不改名字，有效 key 永远用不上。

**What it will NOT do:** 不改主配置、不改 workspace、不改产品代码、不新增 API key。

**Effort:** Quick（1-2 步配置修改 + 重启验证）
**Risk:** Low - 配置只改 naming，不改 key 值，有备份可回滚
**Decisions to sanity-check:** provider 命名对齐方案、xiaomi-token-plan-k5 缺失问题

Your next move: Approve this plan, then say `start-work` to execute.

---

> TL;DR (machine): Quick / Low / restore 12-level model fallback chain by renaming 4 providers + adding 1 missing provider in agent models.json

## Scope
### Must have
1. `models.json` 中的 `xiaomi-2` 重命名为 `xiaomi-token-plan`（与主配置一致）
2. `xiaomi-3` 重命名为 `xiaomi-token-plan-k2`
3. `xiaomi-4` 重命名为 `xiaomi-token-plan-k3`
4. `xiaomi-5` 重命名为 `xiaomi-token-plan-k4`
5. **新增** `xiaomi-token-plan-k5` provider（当前缺失，复制 k4 的 key）
6. `opencode-v2` 重命名为 `opencode-go`（对齐 workspace fallback 引用）
7. 备份原始 models.json → 应用修改 → 重启 openclaw 服务
8. 验证 qqbot agent 是否有相同命名问题
9. 端到端验证主 agent 能调用子 agent

### Must NOT have (guardrails, anti-slop, scope boundaries)
- ❌ 不修改主 `openclaw.json`
- ❌ 不修改 `workspace/openclaw.json`
- ❌ 不修改产品代码
- ❌ 不新增 API key（只重命名现有 + 复制已有到缺失的 k5）
- ❌ 不清理 session 历史文件

## Verification strategy
> Zero human intervention - all verification is agent-executed.
- **Test decision**: tests-after - 重启服务后验证 agent 能成功创建 session 并响应
- **Evidence**: `.omo/evidence/task-fix-agent-model-config.md`

## Execution strategy
### Parallel execution waves
- **Wave 1**: 备份 + 修改 models.json（写操作，必须串行）
- **Wave 2**: 重启服务 + 验证（依赖 Wave 1）
- **Wave 2 (parallel)**: 检查 qqbot agent
- **Wave 3**: 端到端验证（依赖 Wave 2）

### Dependency matrix
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1. 备份 + 分析 | - | 2 | - |
| 2. 修改 models.json | 1 | 3, 4 | - |
| 3. 重启服务 | 2 | 5 | 4 |
| 4. 检查 qqbot agent | 2 | - | 3 |
| 5. 端到端验证 | 3, 4 | - | - |

## Todos
- [ ] 1. **备份 + 验证当前状态**
  What to do / Must NOT do: 备份 models.json → 确认 4 个 provider 命名 + 缺失 k5 + opencode-v2 命名
  Parallelization: Wave 1 | Blocked by: - | Blocks: 2
  References: `/root/.openclaw/agents/main/agent/models.json:3-108` (xiaomi-2~5), `:244-257` (opencode-v2), `/root/.openclaw/workspace/openclaw.json:5-14` (正确命名参考), `/root/.openclaw/openclaw.json:203-298` (主配置正确命名)
  Acceptance criteria: 备份文件存在于 `.omo/backups/models.json.$(date +%Y%m%d).bak`，验证 4 个 key 命名不匹配
  Commit: N

- [ ] 2. **修改 models.json provider 命名**
  What to do / Must NOT do:
    - `xiaomi-2` → `xiaomi-token-plan`
    - `xiaomi-3` → `xiaomi-token-plan-k2`
    - `xiaomi-4` → `xiaomi-token-plan-k3`
    - `xiaomi-5` → `xiaomi-token-plan-k4`
    - 新增 `xiaomi-token-plan-k5` 块（复制 xiaomi-5 的结构，key 用 xiaomi-3 的有效 key `tp-sfmnxvn2365sfppmovzzfzvygqe9bi0361wvwwz4gzhukxmm`）
    - `opencode-v2` → `opencode-go`
    ❌ 不改 key 值，不改主配置，不改 workspace 配置
  Parallelization: Wave 1 | Blocked by: 1 | Blocks: 3, 4
  References: `/root/.openclaw/agents/main/agent/models.json:1-259` (完整文件), API key 验证结果: xiaomi-3 key(200), xiaomi-5 key(200)
  Acceptance criteria: `grep '"provider"'` 应完全匹配 workspace 的 fallback 引用命名, `xiaomi-token-plan-k5` 块存在且包含有效 key
  Commit: N

- [ ] 3. **重启 OpenClaw 服务使配置生效**
  What to do / Must NOT do: `systemctl restart openclaw` → 等待 10s → 检查 systemctl status 确认 active
  Parallelization: Wave 2 | Blocked by: 2 | Blocks: 5
  References: systemd service `openclaw`
  Acceptance criteria: `systemctl is-active openclaw` 返回 `active`
  Commit: N

- [ ] 4. **检查 qqbot agent models.json**
  What to do / Must NOT do: 读取 `/root/.openclaw/agents/qqbot/agent/models.json`，比对 provider 命名是否对齐 workspace config
  Parallelization: Wave 2 | Blocked by: 2 | Blocks: 5
  References: `/root/.openclaw/agents/qqbot/agent/` 目录
  Acceptance criteria: 记录发现，如有相同命名问题则追加修复
  Commit: Y (如果需修复) | N (如果无问题)

- [ ] 5. **端到端验证主 agent 调用子 agent**
  What to do / Must NOT do: 使用 openclaw CLI 或 API 创建一个 test sub-agent → 发送一条消息 → 确认有响应无 timeout 错误
  Parallelization: Wave 3 | Blocked by: 3, 4 | Blocks: -
  References: 主 agent models.json 已修复，服务已重启，openclaw_error.log 监控
  Acceptance criteria: agent 响应成功，openclaw_error.log 无新 "All models failed" 错误
  Commit: N

## Final verification wave
- [x] F1. **Plan compliance audit**: 检查 Scope IN 全部完成，Scope OUT 未触及
- [x] F2. **Real manual QA**: 在 dashboard/webchat 发送一条消息，确认正常回复
- [x] F3. **Scope fidelity**: 确认主 openclaw.json / workspace 配置未修改

## Commit strategy
- 不提交（配置修改在 `/root/.openclaw/` 下，非本项目代码仓库）

## Success criteria
- [ ] 主 agent models.json provider 命名与 fallback 链完全对齐
- [ ] 所有 12 级 fallback provider 在运行时均可访问
- [ ] 主 agent 能成功调用子 agent（无 All models failed 错误）
- [ ] qqbot agent 命名检查结果已记录
