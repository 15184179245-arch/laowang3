# multi-agent-orchestration-research - Work Plan

## TL;DR (For humans)
<!-- Fill this LAST, after the detailed plan below is written, so it summarizes the REAL plan. -->
<!-- Plain English for a non-engineer: NO file paths, NO todo numbers, NO wave/agent/tool names. -->

**What you'll get:** 一个接待员Agent作为统一入口，你只需与它对话，它会自动协调其他agent完成任务，无需监督底层系统。

**Why this approach:** 你只想和一个接待员对话，不想监督整个项目。基于现有opencode框架和MCP Server，无需引入新依赖。

**What it will NOT do:** 不重新设计数据库、不修改Web前端、不改变API接口、不破坏现有功能。

**Effort:** Medium
**Risk:** Low - 基于现有成熟框架，渐进式开发
**Decisions I made for you:** 接待员Agent作为统一入口、基于现有opencode框架、任务路由自动化、保持现有功能、简化用户界面

Your next move: 批准方案，开始执行。Full execution detail follows below.

---

> TL;DR (machine): Medium effort, Low risk, 7 todos across 3 waves. 接待员Agent作为统一入口，协调其他agent完成任务。

## Scope
### Must have
1. 接待员Agent作为统一入口
2. 任务路由逻辑
3. agent池管理
4. 响应聚合机制
5. 上下文管理
6. 与现有MCP Server集成

### Must NOT have (guardrails, anti-slop, scope boundaries)
1. 不重新设计现有数据库schema
2. 不修改现有Web前端界面
3. 不改变现有API接口
4. 不引入新的外部依赖（除非必要）
5. 不破坏现有功能
6. 不需要用户监督底层agent系统

## Verification strategy
> Zero human intervention - all verification is agent-executed.
- Test decision: tests-after + pytest
- Evidence: .omo/evidence/task-<N>-multi-agent-orchestration-research.txt

## Execution strategy
### Parallel execution waves
> Target 5-8 todos per wave. Fewer than 3 (except the final) means you under-split.

Wave 1: 创建接待员Agent基础框架、实现任务路由逻辑（并行）
Wave 2: 创建agent池管理、实现响应聚合机制、实现上下文管理（并行）
Wave 3: 集成现有MCP Server、测试和优化（并行）

### Dependency matrix
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1. 创建接待员Agent基础框架 | 无 | 2,3,4,5 | 2 |
| 2. 实现任务路由逻辑 | 无 | 3,4,5 | 1 |
| 3. 创建agent池管理 | 1,2 | 4,5 | 4,5 |
| 4. 实现响应聚合机制 | 1,2 | 5 | 3,5 |
| 5. 实现上下文管理 | 1,2 | 无 | 3,4 |
| 6. 集成现有MCP Server | 1,2,3,4,5 | 无 | 7 |
| 7. 测试和优化 | 1,2,3,4,5,6 | 无 | 6 |

## Todos
> Implementation + Test = ONE todo. Never separate.
<!-- APPEND TASK BATCHES BELOW THIS LINE WITH edit/apply_patch - never rewrite the headers above. -->
- [ ] 1. 创建接待员Agent基础框架
  What to do / Must NOT do: 创建receptionist-agent模块，实现基本的对话接口，不修改现有MCP Server
  Parallelization: Wave 1 | Blocked by: 无 | Blocks: 2,3,4,5
  References (executor has NO interview context - be exhaustive): /root/.opencode/oh-my-openagent.json（现有agent配置）, /root/.openclaw/workspace/laowang3/src/mcp_server.py（现有MCP工具）
  Acceptance criteria (agent-executable): 能够接收用户输入并返回响应
  QA scenarios (name the exact tool + invocation): happy: 输入"查询螺丝价格"返回查询结果; failure: 输入空字符串返回错误提示; Evidence .omo/evidence/task-1-multi-agent-orchestration-research.txt
  Commit: Y | feat(receptionist): 创建接待员Agent基础框架

- [ ] 2. 实现任务路由逻辑
  What to do / Must NOT do: 创建task-router模块，实现根据用户请求自动分配任务给合适的agent，不引入新的外部依赖
  Parallelization: Wave 1 | Blocked by: 无 | Blocks: 3,4,5
  References (executor has NO interview context - be exhaustive): /root/.openclaw/workspace/laowang3/src/mcp_server.py（31个MCP工具）, /root/.opencode/oh-my-openagent.json（10个agent类型）
  Acceptance criteria (agent-executable): 能够根据用户请求类型自动选择合适的agent
  QA scenarios (name the exact tool + invocation): happy: "查询库存"路由到产品查询agent; failure: 无法识别的请求返回默认处理; Evidence .omo/evidence/task-2-multi-agent-orchestration-research.txt
  Commit: Y | feat(router): 实现任务路由逻辑

- [ ] 3. 创建agent池管理
  What to do / Must NOT do: 创建agent-pool模块，管理现有10个agent类型，不修改现有agent配置
  Parallelization: Wave 2 | Blocked by: 1,2 | Blocks: 4,5
  References (executor has NO interview context - be exhaustive): /root/.opencode/oh-my-openagent.json（10个agent类型配置）
  Acceptance criteria (agent-executable): 能够动态加载和管理现有agent
  QA scenarios (name the exact tool + invocation): happy: 成功加载oracle agent; failure: agent不存在时返回错误; Evidence .omo/evidence/task-3-multi-agent-orchestration-research.txt
  Commit: Y | feat(pool): 创建agent池管理

- [ ] 4. 实现响应聚合机制
  What to do / Must NOT do: 创建response-aggregator模块，将多个agent结果整合为统一回复，不破坏现有响应格式
  Parallelization: Wave 2 | Blocked by: 1,2 | Blocks: 5
  References (executor has NO interview context - be exhaustive): /root/.openclaw/workspace/laowang3/src/mcp_server.py（现有响应格式）
  Acceptance criteria (agent-executable): 能够将多个agent结果合并为一个连贯回复
  QA scenarios (name the exact tool + invocation): happy: 产品查询+库存查询结果合并; failure: 单个agent失败时返回部分结果; Evidence .omo/evidence/task-4-multi-agent-orchestration-research.txt
  Commit: Y | feat(aggregator): 实现响应聚合机制

- [ ] 5. 实现上下文管理
  What to do / Must NOT do: 创建context-manager模块，维护对话历史和状态，不存储敏感信息
  Parallelization: Wave 2 | Blocked by: 1,2 | Blocks: 无
  References (executor has NO interview context - be exhaustive): /root/.openclaw/workspace/laowang3/src/mcp_server.py（现有记忆系统）
  Acceptance criteria (agent-executable): 能够维护多轮对话上下文
  QA scenarios (name the exact tool + invocation): happy: 多轮对话保持上下文; failure: 上下文超时自动清理; Evidence .omo/evidence/task-5-multi-agent-orchestration-research.txt
  Commit: Y | feat(context): 实现上下文管理

- [ ] 6. 集成现有MCP Server
  What to do / Must NOT do: 将接待员Agent与现有MCP Server集成，复用31个MCP工具，不修改现有工具接口
  Parallelization: Wave 3 | Blocked by: 1,2,3,4,5 | Blocks: 无
  References (executor has NO interview context - be exhaustive): /root/.openclaw/workspace/laowang3/src/mcp_server.py（31个MCP工具）
  Acceptance criteria (agent-executable): 接待员Agent能够调用现有MCP工具
  QA scenarios (name the exact tool + invocation): happy: 通过接待员查询产品信息; failure: MCP工具调用失败时返回友好错误; Evidence .omo/evidence/task-6-multi-agent-orchestration-research.txt
  Commit: Y | feat(integration): 集成现有MCP Server

- [ ] 7. 测试和优化
  What to do / Must NOT do: 对整个系统进行测试和优化，确保性能和稳定性，不引入新的外部依赖
  Parallelization: Wave 3 | Blocked by: 1,2,3,4,5,6 | Blocks: 无
  References (executor has NO interview context - be exhaustive): 无
  Acceptance criteria (agent-executable): 所有测试通过，性能达标
  QA scenarios (name the exact tool + invocation): happy: 完整业务流程测试; failure: 压力测试验证稳定性; Evidence .omo/evidence/task-7-multi-agent-orchestration-research.txt
  Commit: Y | test(all): 测试和优化

## Final verification wave
> Runs in parallel after ALL todos. ALL must APPROVE. Agent must complete F1-F4 automatically - do NOT leave unchecked.
- [x] F1. Plan compliance audit
- [x] F2. Code quality review
- [x] F3. Real manual QA
- [x] F4. Scope fidelity

## Commit strategy
每个todo完成后提交一次，使用语义化提交信息：
- feat(receptionist): 创建接待员Agent基础框架
- feat(router): 实现任务路由逻辑
- feat(pool): 创建agent池管理
- feat(aggregator): 实现响应聚合机制
- feat(context): 实现上下文管理
- feat(integration): 集成现有MCP Server
- test(all): 测试和优化

## Success criteria
1. 接待员Agent能够接收用户输入并返回响应
2. 任务路由能够根据用户请求类型自动选择合适的agent
3. agent池能够动态加载和管理现有agent
4. 响应聚合能够将多个agent结果合并为一个连贯回复
5. 上下文管理能够维护多轮对话上下文
6. 接待员Agent能够调用现有MCP工具
7. 所有测试通过，性能达标
