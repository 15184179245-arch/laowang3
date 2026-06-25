# switch-to-mimo25 - Work Plan

## TL;DR (For humans)
<!-- Fill this LAST, after the detailed plan below is written, so it summarizes the REAL plan. -->
<!-- Plain English for a non-engineer: NO file paths, NO todo numbers, NO wave/agent/tool names. -->

**What you'll get:** 将老王QQ助手的快模型从GLM-4-Flash切换到小米MiMo 2.5，提升模型响应速度和质量。

**Why this approach:** 用户反馈模型响应有问题，小米MiMo 2.5可能提供更好的响应性能，且项目中已有可用配置。

**What it will NOT do:** 不会修改主模型配置，不会改变其他服务架构，不会添加新功能。

**Effort:** Quick
**Risk:** Low - 只修改模型配置，不涉及代码逻辑变更
**Decisions to sanity-check:** 假设切换小模型到mimo-v2.5，用户可在批准时修改。

Your next move: approve, or run a high-accuracy review. Full execution detail follows below.

---

> TL;DR (machine): Quick effort, Low risk - 模型配置切换、测试验证、文档更新

## Scope
### Must have
1. 修改QQ桥接服务中的模型配置
2. 将快模型从GLM-4-Flash切换到MiMo 2.5
3. 验证模型切换后的响应效果
4. 更新相关配置文档

### Must NOT have (guardrails, anti-slop, scope boundaries)
1. 不修改主模型配置（保持mimo-v2.5-pro）
2. 不改变QQ桥接服务的核心逻辑
3. 不添加新的模型提供商
4. 不修改其他服务的模型配置

## Verification strategy
> Zero human intervention - all verification is agent-executed.
- Test decision: tests-after + 模型响应验证
- Evidence: .omo/evidence/task-1-switch-to-mimo25.md

## Execution strategy
### Parallel execution waves
> Target 5-8 todos per wave. Fewer than 3 (except the final) means you under-split.

Wave 1: 模型配置切换
- Todo 1: 修改QQ桥接服务中的模型配置
- Todo 2: 更新opencode.json中的小模型配置
- Todo 3: 验证模型切换后的配置正确性

Wave 2: 测试和验证
- Todo 4: 测试模型响应效果
- Todo 5: 验证多模态模型兼容性
- Todo 6: 更新相关文档

### Dependency matrix
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1 | - | 4,5 | 2,3 |
| 2 | - | 4,5 | 1,3 |
| 3 | - | 4,5 | 1,2 |
| 4 | 1,2,3 | 6 | 5 |
| 5 | 1,2,3 | 6 | 4 |
| 6 | 4,5 | - | - |

## Todos
> Implementation + Test = ONE todo. Never separate.
<!-- APPEND TASK BATCHES BELOW THIS LINE WITH edit/apply_patch - never rewrite the headers above. -->
- [ ] 1. 修改QQ桥接服务中的模型配置
  What to do / Must NOT do: 将scripts/qq_bridge.py中的glm-4-flash模型切换到mimo-v2.5，保持其他配置不变
  Parallelization: Wave 1 | Blocked by: - | Blocks: 4,5
  References (executor has NO interview context - be exhaustive): scripts/qq_bridge.py:274,317,346
  Acceptance criteria (agent-executable): 模型配置已更改为mimo-v2.5，代码语法正确
  QA scenarios (name the exact tool + invocation): happy: 验证模型配置更改; failure: 检查语法错误; Evidence .omo/evidence/task-1-switch-to-mimo25.md
  Commit: Y | config(qq-bridge): 切换快模型到MiMo 2.5

- [ ] 2. 更新opencode.json中的小模型配置
  What to do / Must NOT do: 将opencode.json中的small_model从zhipu/glm-4-flash切换到cliproxy/mimo-v2.5
  Parallelization: Wave 1 | Blocked by: - | Blocks: 4,5
  References (executor has NO interview context - be exhaustive): opencode.json:26
  Acceptance criteria (agent-executable): small_model配置已更改为cliproxy/mimo-v2.5
  QA scenarios (name the exact tool + invocation): happy: 验证配置更改; failure: 检查JSON格式; Evidence .omo/evidence/task-2-switch-to-mimo25.md
  Commit: Y | config(opencode): 切换小模型到MiMo 2.5

- [ ] 3. 验证模型切换后的配置正确性
  What to do / Must NOT do: 检查所有配置文件的一致性，确保模型名称正确，没有语法错误
  Parallelization: Wave 1 | Blocked by: - | Blocks: 4,5
  References (executor has NO interview context - be exhaustive): opencode.json, scripts/qq_bridge.py
  Acceptance criteria (agent-executable): 所有配置文件语法正确，模型名称一致
  QA scenarios (name the exact tool + invocation): happy: 验证配置一致性; failure: 检查语法错误; Evidence .omo/evidence/task-3-switch-to-mimo25.md
  Commit: N | 验证报告

- [ ] 4. 测试模型响应效果
  What to do / Must NOT do: 启动QQ桥接服务，测试模型响应速度和质量，与之前进行对比
  Parallelization: Wave 2 | Blocked by: 1,2,3 | Blocks: 6
  References (executor has NO interview context - be exhaustive): scripts/qq_bridge.py
  Acceptance criteria (agent-executable): 模型响应正常，速度有所提升
  QA scenarios (name the exact tool + invocation): happy: 测试模型响应; failure: 验证响应质量; Evidence .omo/evidence/task-4-switch-to-mimo25.md
  Commit: N | 测试报告

- [ ] 5. 验证多模态模型兼容性
  What to do / Must NOT do: 测试图片处理功能是否正常，确保多模态模型兼容性
  Parallelization: Wave 2 | Blocked by: 1,2,3 | Blocks: 6
  References (executor has NO interview context - be exhaustive): scripts/qq_bridge.py:390
  Acceptance criteria (agent-executable): 图片处理功能正常，多模态模型兼容
  QA scenarios (name the exact tool + invocation): happy: 测试图片处理; failure: 验证兼容性; Evidence .omo/evidence/task-5-switch-to-mimo25.md
  Commit: N | 测试报告

- [ ] 6. 更新相关文档
  What to do / Must NOT do: 更新README、配置说明等文档，记录模型切换信息
  Parallelization: Wave 2 | Blocked by: 4,5 | Blocks: -
  References (executor has NO interview context - be exhaustive): README.md, docs/
  Acceptance criteria (agent-executable): 文档已更新，包含模型切换说明
  QA scenarios (name the exact tool + invocation): happy: 验证文档更新; failure: 检查文档完整性; Evidence .omo/evidence/task-6-switch-to-mimo25.md
  Commit: Y | docs: 更新模型切换文档

## Final verification wave
> Runs in parallel after ALL todos. ALL must APPROVE. Surface results and wait for the user's explicit okay before declaring complete.
- [ ] F1. Plan compliance audit
- [ ] F2. Code quality review
- [ ] F3. Real manual QA
- [ ] F4. Scope fidelity

## Commit strategy

## Success criteria

1. 成功将快模型从GLM-4-Flash切换到MiMo 2.5
2. 模型响应速度有所提升
3. 所有配置文件语法正确
4. 多模态模型兼容性正常
5. 相关文档已更新
