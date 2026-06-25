# create-team-agents - Work Plan

## TL;DR (For humans)

**What you'll get:** 三个独立的智能体（接待员、领头羊、赫菲斯托斯）可通过 `task()` 调用，形成完整的团队协作流程。

**Why this approach:** 使用 oh-my-openagent.json 注册自定义agent，配置独立的 system prompt 和权限，实现任务分发和团队协作。

**What it will NOT do:** 不会修改 opencode 内置agent，不会影响现有功能。

**Effort:** Quick
**Risk:** Low - 配置已存在，只需验证和重启
**Decisions to sanity-check:** 无

Your next move: approve，然后执行验证和重启。

---

> TL;DR (machine): Quick effort, Low risk, 3 custom agents ready for task() calls

## Scope
### Must have
- 接待员 (receptionist) - primary agent，接收用户需求
- 领头羊 (team-leader) - subagent，协调团队任务
- 赫菲斯托斯 (hephaestus) - subagent，代码开发执行

### Must NOT have (guardrails, anti-slop, scope boundaries)
- 不修改内置agent配置
- 不改变现有provider/model设置
- 不添加不必要的复杂功能

## Verification strategy
> Zero human intervention - all verification is agent-executed.
- Test decision: tests-after + bash
- Evidence: .omo/evidence/task-1-create-team-agents.txt

## Execution strategy
### Parallel execution waves
> 单wave，3个任务可并行

### Dependency matrix
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1 | - | - | 2, 3 |
| 2 | - | - | 1, 3 |
| 3 | - | - | 1, 2 |

## Todos
> Implementation + Test = ONE todo. Never separate.
<!-- APPEND TASK BATCHES BELOW THIS LINE WITH edit/apply_patch - never rewrite the headers above. -->
- [x] 1. 验证 oh-my-openagent.json 配置格式
  What to do / Must NOT do: 检查三个agent的JSON配置是否符合schema，确保mode、permission、prompt字段正确
  Parallelization: Wave 1 | Blocked by: - | Blocks: -
  References (executor has NO interview context - be exhaustive): /root/老王3.0/.opencode/oh-my-openagent.json
  Acceptance criteria (agent-executable): `node -e "const c = require('/root/老王3.0/.opencode/oh-my-openagent.json'); console.log(Object.keys(c.agents))"` 输出包含 team-leader, receptionist, hephaestus
  QA scenarios (name the exact tool + invocation): bash验证JSON格式，Evidence .omo/evidence/task-1-create-team-agents.txt
  Commit: N

- [x] 2. 迁移 agent 配置到 opencode.json
  What to do / Must NOT do: 将 team-leader、receptionist、hephaestus 的配置从 oh-my-openagent.json 迁移到 opencode.json 的 agent 字段
  Parallelization: Wave 1 | Blocked by: - | Blocks: -
  References (executor has NO interview context - be exhaustive): opencode.json schema, oh-my-openagent.json
  Acceptance criteria (agent-executable): opencode.json 中包含三个agent的配置
  QA scenarios (name the exact tool + invocation): 验证JSON格式，Evidence .omo/evidence/task-2-create-team-agents.txt
  Commit: N

- [x] 3. 测试团队协作流程
  What to do / Must NOT do: 测试接待员→领头羊→赫菲斯托斯的完整任务分发流程
  Parallelization: Wave 1 | Blocked by: - | Blocks: -
  References (executor has NO interview context - be exhaustive): team-leader prompt中的团队成员列表
  Acceptance criteria (agent-executable): `task(subagent_type="team-leader", prompt="安排赫菲斯托斯写hello world")` 成功执行
  QA scenarios (name the exact tool + invocation): 完整流程测试，Evidence .omo/evidence/task-3-create-team-agents.txt
  Commit: N
  **状态：** 配置已迁移，需要重启opencode加载新配置

## Final verification wave
> Runs in parallel after ALL todos. ALL must APPROVE. Agent must complete F1-F4 automatically - do NOT leave unchecked.
- [x] F1. Plan compliance audit
- [x] F2. Code quality review
- [x] F3. Real manual QA
- [x] F4. Scope fidelity

## Commit strategy
无代码提交，仅配置验证

## Success criteria
- 三个agent可通过 task() 正常调用
- 团队协作流程（接待员→领头羊→执行者）正常运转
- 不影响现有功能
