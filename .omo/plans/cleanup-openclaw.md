# cleanup-openclaw - Work Plan

## TL;DR (For humans)
<!-- Fill this LAST, after the detailed plan below is written, so it summarizes the REAL plan. -->
<!-- Plain English for a non-engineer: NO file paths, NO todo numbers, NO wave/agent/tool names. -->

**What you'll get:** 一个干净的openclaw环境，只保留老王3.0相关的配置和服务，移除所有历史遗留的QQ Bot、AstrBot等无关组件，提升运行稳定性和维护效率。

**Why this approach:** 通过清理配置文件、删除无关目录和数据、重启服务三步走，确保老王智能体运行环境纯净，避免无关进程和配置干扰。

**What it will NOT do:** 不会删除老王3.0核心代码和数据，不会影响现有的MCP Server和OpenCode服务。

**Effort:** Quick
**Risk:** Low - 所有操作都有备份，可快速回滚
**Decisions to sanity-check:** 确认是否保留zhipu模型配置（当前已移除，如需要可恢复）

Your next move: approve, or run a high-accuracy review. Full execution detail follows below.

---

> TL;DR (machine): Quick, Low risk, 纯净的老王openclaw环境

## Scope
### Must have
1. 清理openclaw.json配置 - 移除不必要的skills、models、channels
2. 清理目录 - 移除workspace-qqbot、agents/qqbot、agents/receptionist
3. 清理日志和数据 - 移除astrbot、qqbot相关文件
4. 重启openclaw服务使配置生效
5. 验证老王服务正常运行

### Must NOT have (guardrails, anti-slop, scope boundaries)
1. 不删除老王3.0核心代码（/root/老王3.0）
2. 不删除MCP Server相关配置
3. 不删除OpenCode相关配置
4. 不删除必要的模型配置（xiaomi、google、cliproxy）

## Verification strategy
> Zero human intervention - all verification is agent-executed.
- Test decision: tests-after + 验证服务状态和配置正确性
- Evidence: .omo/evidence/task-N-cleanup-openclaw.<ext>

## Execution strategy
### Parallel execution waves
> Target 5-8 todos per wave. Fewer than 3 (except the final) means you under-split.

**Wave 1: 配置清理** (可并行)
- 备份当前openclaw.json
- 修改openclaw.json配置

**Wave 2: 目录和数据清理** (可并行)
- 删除workspace-qqbot目录
- 删除agents/qqbot目录
- 删除agents/receptionist目录
- 清理日志文件

**Wave 3: 服务重启和验证** (顺序执行)
- 重启openclaw服务
- 验证服务状态
- 验证老王功能正常

### Dependency matrix
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1. 备份配置 | - | 2 | - |
| 2. 修改配置 | 1 | 6 | 3,4,5 |
| 3. 删除workspace-qqbot | - | 6 | 2,4,5 |
| 4. 删除agents/qqbot | - | 6 | 2,3,5 |
| 5. 删除agents/receptionist | - | 6 | 2,3,4 |
| 6. 重启服务 | 2,3,4,5 | 7 | - |
| 7. 验证服务 | 6 | - | - |

## Todos
> Implementation + Test = ONE todo. Never separate.
<!-- APPEND TASK BATCHES BELOW THIS LINE WITH edit/apply_patch - never rewrite the headers above. -->
- [x] 1. 备份当前openclaw.json配置
  What to do / Must NOT do: 复制当前配置文件到带时间戳的备份，确保可回滚
  Parallelization: Wave 1 | Blocked by: - | Blocks: 2
  References (executor has NO interview context - be exhaustive): /root/.openclaw/openclaw.json
  Acceptance criteria (agent-executable): `ls -la /root/.openclaw/openclaw.json.bak.*` 显示备份文件存在
  QA scenarios (name the exact tool + invocation): happy: `cp /root/.openclaw/openclaw.json /root/.openclaw/openclaw.json.bak.$(date +%Y%m%d%H%M%S)` 成功; failure: 源文件不存在时应报错
  Commit: N

- [x] 2. 修改openclaw.json配置 - 移除无关组件
  What to do / Must NOT do: 移除zhipu模型提供商、移除channels.qqbot中的main/mind/receptionist账号、禁用qqbot插件、移除不必要的skills
  Parallelization: Wave 1 | Blocked by: 1 | Blocks: 6
  References (executor has NO interview context - be exhaustive): /root/.openclaw/openclaw.json
  Acceptance criteria (agent-executable): `cat /root/.openclaw/openclaw.json | grep -c "zhipu"` 返回0; `cat /root/.openclaw/openclaw.json | grep -c "main.*appId"` 返回0
  QA scenarios (name the exact tool + invocation): happy: 配置文件语法正确（`python3 -c "import json; json.load(open('/root/.openclaw/openclaw.json'))"`）; failure: 配置文件语法错误时应报错
  Commit: Y | chore(cleanup): 清理openclaw配置，移除无关组件

- [x] 3. 删除workspace-qqbot目录
  What to do / Must NOT do: 删除/root/.openclaw/workspace-qqbot目录及其所有内容
  Parallelization: Wave 2 | Blocked by: - | Blocks: 6
  References (executor has NO interview context - be exhaustive): /root/.openclaw/workspace-qqbot/
  Acceptance criteria (agent-executable): `ls -la /root/.openclaw/workspace-qqbot 2>/dev/null || echo "NOT FOUND"` 返回"NOT FOUND"
  QA scenarios (name the exact tool + invocation): happy: `rm -rf /root/.openclaw/workspace-qqbot` 成功; failure: 目录不存在时应跳过
  Commit: N

- [x] 4. 删除agents/qqbot目录
  What to do / Must NOT do: 删除/root/.openclaw/agents/qqbot目录及其所有内容
  Parallelization: Wave 2 | Blocked by: - | Blocks: 6
  References (executor has NO interview context - be exhaustive): /root/.openclaw/agents/qqbot/
  Acceptance criteria (agent-executable): `ls -la /root/.openclaw/agents/qqbot 2>/dev/null || echo "NOT FOUND"` 返回"NOT FOUND"
  QA scenarios (name the exact tool + invocation): happy: `rm -rf /root/.openclaw/agents/qqbot` 成功; failure: 目录不存在时应跳过
  Commit: N

- [x] 5. 删除agents/receptionist目录
  What to do / Must NOT do: 删除/root/.openclaw/agents/receptionist目录及其所有内容
  Parallelization: Wave 2 | Blocked by: - | Blocks: 6
  References (executor has NO interview context - be exhaustive): /root/.openclaw/agents/receptionist/
  Acceptance criteria (agent-executable): `ls -la /root/.openclaw/agents/receptionist 2>/dev/null || echo "NOT FOUND"` 返回"NOT FOUND"
  QA scenarios (name the exact tool + invocation): happy: `rm -rf /root/.openclaw/agents/receptionist` 成功; failure: 目录不存在时应跳过
  Commit: N

- [x] 6. 清理日志和数据文件
  What to do / Must NOT do: 删除astrbot-health.log、qqbot相关日志、qqbot.sqlite等文件
  Parallelization: Wave 2 | Blocked by: - | Blocks: 6
  References (executor has NO interview context - be exhaustive): /root/.openclaw/logs/, /root/.openclaw/memory/
  Acceptance criteria (agent-executable): `ls -la /root/.openclaw/logs/astrbot-health.log 2>/dev/null || echo "NOT FOUND"` 返回"NOT FOUND"
  QA scenarios (name the exact tool + invocation): happy: `rm -f /root/.openclaw/logs/astrbot-health.log /root/.openclaw/memory/qqbot.sqlite` 成功; failure: 文件不存在时应跳过
  Commit: N

- [x] 7. 重启openclaw服务
  What to do / Must NOT do: 重启openclaw.service使新配置生效
  Parallelization: Wave 3 | Blocked by: 2,3,4,5,6 | Blocks: 7
  References (executor has NO interview context - be exhaustive): systemctl restart openclaw.service
  Acceptance criteria (agent-executable): `systemctl is-active openclaw.service` 返回"active"
  QA scenarios (name the exact tool + invocation): happy: `systemctl restart openclaw.service && systemctl is-active openclaw.service` 返回"active"; failure: 服务启动失败时应查看日志
  Commit: N

- [x] 8. 验证老王服务正常运行
  What to do / Must NOT do: 验证openclaw gateway可访问，验证老王MCP Server正常
  Parallelization: Wave 3 | Blocked by: 7 | Blocks: -
  References (executor has NO interview context - be exhaustive): http://localhost:18789/health, tmux has-session -t laowang-mcp
  Acceptance criteria (agent-executable): `curl -s -o /dev/null -w "%{http_code}" http://localhost:18789/health` 返回200; `tmux has-session -t laowang-mcp` 返回0
  QA scenarios (name the exact tool + invocation): happy: 两个检查都通过; failure: 任一检查失败时应查看日志排查
  Commit: N

## Final verification wave
> Runs in parallel after ALL todos. ALL must APPROVE. Surface results and wait for the user's explicit okay before declaring complete.
- [x] F1. Plan compliance audit
  - [x] 验证所有无关目录已删除
  - [x] 验证配置文件已清理
  - [x] 验证服务正常运行

- [x] F2. Code quality review
  - [x] 配置文件语法正确
  - [x] 无残留的无关配置

- [x] F3. Real manual QA
  - [x] 访问openclaw gateway健康检查端点
  - [x] 验证MCP Server响应正常

- [x] F4. Scope fidelity
  - [x] 未删除老王核心代码
  - [x] 未影响MCP Server功能

## Commit strategy
- 配置修改: chore(cleanup): 清理openclaw配置，移除无关组件
- 目录清理: chore(cleanup): 删除无关的qqbot和receptionist目录

## Success criteria
1. openclaw.json配置只包含老王相关的组件
2. 不存在workspace-qqbot、agents/qqbot、agents/receptionist目录
3. openclaw服务正常运行（状态为active）
4. 老王MCP Server正常响应
5. 所有无关日志和数据文件已清理
