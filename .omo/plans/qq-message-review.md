# qq-message-review - Work Plan

## TL;DR (For humans)
<!-- Fill this LAST, after the detailed plan below is written, so it summarizes the REAL plan. -->
<!-- Plain English for a non-engineer: NO file paths, NO todo numbers, NO wave/agent/tool names. -->

**What you'll get:** 一份详细的对话分析报告，包含问题诊断、改进建议和优化方案，帮助老王QQ助手更好地响应用户需求。

**Why this approach:** 通过分析实际对话日志和代码实现，找出消息处理中的瓶颈和问题，提供针对性的改进方案。

**What it will NOT do:** 不会修改核心架构，不会添加复杂新功能，不会改变现有团队协作模式。

**Effort:** Medium
**Risk:** Low - 基于现有日志和代码分析，不涉及重大改动
**Decisions I made for you:** 优先解决消息回复及时性问题，添加基本语音消息处理，改善错误处理和用户反馈。

Your next move: approve, or run a high-accuracy review. Full execution detail follows below.

---

> TL;DR (machine): Medium effort, Low risk - 对话分析报告、问题诊断、改进建议

## Scope
### Must have
1. 对话记录分析报告
2. 问题诊断和根因分析
3. 改进建议和优化方案
4. 实施优先级建议

### Must NOT have (guardrails, anti-slop, scope boundaries)
1. 不修改QQ桥接服务核心代码
2. 不添加复杂的新功能（如完整语音识别系统）
3. 不改变现有团队协作模式
4. 不涉及底层网络配置修改

## Verification strategy
> Zero human intervention - all verification is agent-executed.
- Test decision: tests-after + 分析报告验证
- Evidence: .omo/evidence/task-1-qq-message-review.md

## Execution strategy
### Parallel execution waves
> Target 5-8 todos per wave. Fewer than 3 (except the final) means you under-split.

Wave 1: 数据收集和分析
- Todo 1: 收集和分析今天的对话日志
- Todo 2: 分析QQ桥接服务代码实现
- Todo 3: 识别消息处理中的问题

Wave 2: 问题诊断和解决方案
- Todo 4: 诊断消息回复不及时的原因
- Todo 5: 分析语音消息处理缺失问题
- Todo 6: 评估OpenCode连接稳定性

Wave 3: 改进建议和报告
- Todo 7: 制定改进建议和优化方案
- Todo 8: 编写最终分析报告

### Dependency matrix
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1 | - | 4,5,6 | 2,3 |
| 2 | - | 4,5,6 | 1,3 |
| 3 | - | 4,5,6 | 1,2 |
| 4 | 1,2,3 | 7 | 5,6 |
| 5 | 1,2,3 | 7 | 4,6 |
| 6 | 1,2,3 | 7 | 4,5 |
| 7 | 4,5,6 | 8 | - |
| 8 | 7 | - | - |

## Todos
> Implementation + Test = ONE todo. Never separate.
<!-- APPEND TASK BATCHES BELOW THIS LINE WITH edit/apply_patch - never rewrite the headers above. -->
- [ ] 1. 收集和分析今天的对话日志
  What to do / Must NOT do: 分析logs/qq_bridge.log中今天的对话记录，识别用户消息和系统回复的模式，找出未回复或延迟回复的消息
  Parallelization: Wave 1 | Blocked by: - | Blocks: 4,5,6
  References (executor has NO interview context - be exhaustive): logs/qq_bridge.log:164-271
  Acceptance criteria (agent-executable): 生成对话分析报告，包含消息统计、问题识别和模式分析
  QA scenarios (name the exact tool + invocation): happy: 分析日志生成报告; failure: 验证报告完整性; Evidence .omo/evidence/task-1-qq-message-review.md
  Commit: N | 分析报告

- [ ] 2. 分析QQ桥接服务代码实现
  What to do / Must NOT do: 分析scripts/qq_bridge.py的消息处理逻辑，理解意图判断、消息路由和回复机制
  Parallelization: Wave 1 | Blocked by: - | Blocks: 4,5,6
  References (executor has NO interview context - be exhaustive): scripts/qq_bridge.py:683-765
  Acceptance criteria (agent-executable): 生成代码分析报告，包含消息处理流程、关键组件和潜在问题
  QA scenarios (name the exact tool + invocation): happy: 分析代码生成报告; failure: 验证报告准确性; Evidence .omo/evidence/task-2-qq-message-review.md
  Commit: N | 分析报告

- [ ] 3. 识别消息处理中的问题
  What to do / Must NOT do: 基于对话日志和代码分析，识别消息处理中的具体问题，如回复延迟、消息丢失、功能缺失等
  Parallelization: Wave 1 | Blocked by: - | Blocks: 4,5,6
  References (executor has NO interview context - be exhaustive): logs/qq_bridge.log, scripts/qq_bridge.py
  Acceptance criteria (agent-executable): 生成问题清单，包含问题描述、影响范围和严重程度
  QA scenarios (name the exact tool + invocation): happy: 识别问题生成清单; failure: 验证问题完整性; Evidence .omo/evidence/task-3-qq-message-review.md
  Commit: N | 分析报告

- [ ] 4. 诊断消息回复不及时的原因
  What to do / Must NOT do: 分析消息处理流程中的延迟点，包括快模型调用、OpenCode通信、消息发送等环节
  Parallelization: Wave 2 | Blocked by: 1,2,3 | Blocks: 7
  References (executor has NO interview context - be exhaustive): scripts/qq_bridge.py:744-765, logs/qq_bridge.log
  Acceptance criteria (agent-executable): 生成延迟分析报告，包含各环节耗时和优化建议
  QA scenarios (name the exact tool + invocation): happy: 分析延迟生成报告; failure: 验证分析准确性; Evidence .omo/evidence/task-4-qq-message-review.md
  Commit: N | 分析报告

- [ ] 5. 分析语音消息处理缺失问题
  What to do / Must NOT do: 检查代码中对语音消息的处理逻辑，分析缺失原因和添加可行性
  Parallelization: Wave 2 | Blocked by: 1,2,3 | Blocks: 7
  References (executor has NO interview context - be exhaustive): scripts/qq_bridge.py:683-710
  Acceptance criteria (agent-executable): 生成语音处理分析报告，包含现状、问题和改进建议
  QA scenarios (name the exact tool + invocation): happy: 分析语音处理生成报告; failure: 验证分析完整性; Evidence .omo/evidence/task-5-qq-message-review.md
  Commit: N | 分析报告

- [ ] 6. 评估OpenCode连接稳定性
  What to do / Must NOT do: 分析OpenCode连接问题，包括网络错误、重连机制、错误处理等
  Parallelization: Wave 2 | Blocked by: 1,2,3 | Blocks: 7
  References (executor has NO interview context - be exhaustive): logs/qq_bridge.log:33,62, scripts/qq_bridge.py:531-566
  Acceptance criteria (agent-executable): 生成连接稳定性评估报告，包含问题分析和改进建议
  QA scenarios (name the exact tool + invocation): happy: 评估连接稳定性生成报告; failure: 验证评估准确性; Evidence .omo/evidence/task-6-qq-message-review.md
  Commit: N | 分析报告

- [ ] 7. 制定改进建议和优化方案
  What to do / Must NOT do: 基于前面的分析结果，制定具体的改进建议和优化方案，包括优先级排序
  Parallelization: Wave 3 | Blocked by: 4,5,6 | Blocks: 8
  References (executor has NO interview context - be exhaustive): 前面所有分析报告
  Acceptance criteria (agent-executable): 生成改进建议报告，包含具体措施、优先级和预期效果
  QA scenarios (name the exact tool + invocation): happy: 制定建议生成报告; failure: 验证建议可行性; Evidence .omo/evidence/task-7-qq-message-review.md
  Commit: N | 分析报告

- [ ] 8. 编写最终分析报告
  What to do / Must NOT do: 整合所有分析结果，编写最终的分析报告，包含问题总结、改进建议和实施计划
  Parallelization: Wave 3 | Blocked by: 7 | Blocks: -
  References (executor has NO interview context - be exhaustive): 前面所有报告
  Acceptance criteria (agent-executable): 生成最终分析报告，包含完整的问题分析和解决方案
  QA scenarios (name the exact tool + invocation): happy: 编写报告生成文档; failure: 验证报告完整性; Evidence .omo/evidence/task-8-qq-message-review.md
  Commit: N | 分析报告

## Final verification wave
> Runs in parallel after ALL todos. ALL must APPROVE. Surface results and wait for the user's explicit okay before declaring complete.
- [ ] F1. Plan compliance audit
- [ ] F2. Code quality review
- [ ] F3. Real manual QA
- [ ] F4. Scope fidelity

## Commit strategy

## Success criteria

1. 完成对今天对话记录的全面分析
2. 识别出消息处理中的主要问题
3. 提供具体可行的改进建议
4. 生成清晰易懂的分析报告
5. 所有分析任务都有明确的验证标准
