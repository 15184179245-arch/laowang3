# optimize-qq-bridge - Work Plan

## TL;DR (For humans)
<!-- Fill this LAST, after the detailed plan below is written, so it summarizes the REAL plan. -->
<!-- Plain English for a non-engineer: NO file paths, NO todo numbers, NO wave/agent/tool names. -->

**What you'll get:** 优化后的QQ桥接服务，响应速度显著提升，减少用户等待时间。

**Why this approach:** 通过减少不必要的模型调用、优化重试机制和改善异步处理，从根本上解决响应延迟问题。

**What it will NOT do:** 不会改变现有的意图判断逻辑，不会添加新功能，不会修改核心通信协议。

**Effort:** Medium
**Risk:** Low - 只优化现有代码逻辑，不改变核心功能
**Decisions to sanity-check:** 对于简单消息直接回复不调用模型，重试等待时间从2秒减少到1秒。

Your next move: approve, or run a high-accuracy review. Full execution detail follows below.

---

> TL;DR (machine): Medium effort, Low risk - 消息处理优化、重试机制改进、并发处理支持

## Scope
### Must have
1. 优化消息处理流程，减少不必要的模型调用
2. 改善重试机制，减少等待时间
3. 添加简单消息的快速回复逻辑
4. 优化异步处理，支持并发消息处理

### Must NOT have (guardrails, anti-slop, scope boundaries)
1. 不改变现有的意图判断逻辑
2. 不添加新的模型提供商
3. 不修改OpenCode的核心通信协议
4. 不改变现有的团队协作模式

## Verification strategy
> Zero human intervention - all verification is agent-executed.
- Test decision: tests-after + 性能测试验证
- Evidence: .omo/evidence/task-1-optimize-qq-bridge.md

## Execution strategy
### Parallel execution waves
> Target 5-8 todos per wave. Fewer than 3 (except the final) means you under-split.

Wave 1: 核心优化
- Todo 1: 添加简单消息快速回复逻辑
- Todo 2: 优化重试机制，减少等待时间
- Todo 3: 改善异步处理，支持并发消息处理

Wave 2: 测试和验证
- Todo 4: 测试优化后的响应速度
- Todo 5: 验证功能完整性
- Todo 6: 性能基准测试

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
- [x] 1. 添加简单消息快速回复逻辑
  What to do / Must NOT do: 对于"在吗"、"你好"等简单消息，直接回复预设内容，不调用快模型
  Parallelization: Wave 1 | Blocked by: - | Blocks: 4,5
  References (executor has NO interview context - be exhaustive): scripts/qq_bridge.py:712-720
  Acceptance criteria (agent-executable): 简单消息直接回复，不调用模型API
  QA scenarios (name the exact tool + invocation): happy: 测试简单消息响应; failure: 验证不调用模型; Evidence .omo/evidence/task-1-optimize-qq-bridge.md
  Commit: Y | perf(qq-bridge): 添加简单消息快速回复

- [x] 2. 优化重试机制，减少等待时间
  What to do / Must NOT do: 将重试等待时间从2秒减少到1秒，优化重试逻辑
  Parallelization: Wave 1 | Blocked by: - | Blocks: 4,5
  References (executor has NO interview context - be exhaustive): scripts/qq_bridge.py:748-761
  Acceptance criteria (agent-executable): 重试等待时间减少到1秒
  QA scenarios (name the exact tool + invocation): happy: 测试重试机制; failure: 验证等待时间; Evidence .omo/evidence/task-2-optimize-qq-bridge.md
  Commit: Y | perf(qq-bridge): 优化重试等待时间

- [x] 3. 改善异步处理，支持并发消息处理
  What to do / Must NOT do: 使用asyncio.create_task实现消息并发处理，避免消息排队等待
  Parallelization: Wave 1 | Blocked by: - | Blocks: 4,5
  References (executor has NO interview context - be exhaustive): scripts/qq_bridge.py:683-765
  Acceptance criteria (agent-executable): 消息处理支持并发，不阻塞其他消息
  QA scenarios (name the exact tool + invocation): happy: 测试并发消息处理; failure: 验证非阻塞处理; Evidence .omo/evidence/task-3-optimize-qq-bridge.md
  Commit: Y | perf(qq-bridge): 支持并发消息处理

- [x] 4. 测试优化后的响应速度
  What to do / Must NOT do: 测试各种类型消息的响应速度，与优化前进行对比
  Parallelization: Wave 2 | Blocked by: 1,2,3 | Blocks: 6
  References (executor has NO interview context - be exhaustive): scripts/qq_bridge.py
  Acceptance criteria (agent-executable): 响应速度提升50%以上
  QA scenarios (name the exact tool + invocation): happy: 测试响应速度; failure: 验证速度提升; Evidence .omo/evidence/task-4-optimize-qq-bridge.md
  Commit: N | 测试报告

- [x] 5. 验证功能完整性
  What to do / Must NOT do: 验证所有消息类型处理正常，功能没有退化
  Parallelization: Wave 2 | Blocked by: 1,2,3 | Blocks: 6
  References (executor has NO interview context - be exhaustive): scripts/qq_bridge.py
  Acceptance criteria (agent-executable): 所有消息类型处理正常
  QA scenarios (name the exact tool + invocation): happy: 测试功能完整性; failure: 验证功能正常; Evidence .omo/evidence/task-5-optimize-qq-bridge.md
  Commit: N | 测试报告

- [x] 6. 性能基准测试
  What to do / Must NOT do: 建立性能基准，记录优化前后的性能指标
  Parallelization: Wave 2 | Blocked by: 4,5 | Blocks: -
  References (executor has NO interview context - be exhaustive): scripts/qq_bridge.py
  Acceptance criteria (agent-executable): 建立性能基准报告
  QA scenarios (name the exact tool + invocation): happy: 建立性能基准; failure: 验证基准准确性; Evidence .omo/evidence/task-6-optimize-qq-bridge.md
  Commit: N | 性能报告

## Final verification wave
> Runs in parallel after ALL todos. ALL must APPROVE. Surface results and wait for the user's explicit okay before declaring complete.
- [x] F1. Plan compliance audit
- [x] F2. Code quality review
- [x] F3. Real manual QA
- [x] F4. Scope fidelity

## Commit strategy

## Success criteria

1. 简单消息响应时间减少到1秒以内
2. 重试等待时间从2秒减少到1秒
3. 支持并发消息处理，不阻塞其他消息
4. 所有消息类型处理正常，功能没有退化
5. 响应速度提升50%以上
