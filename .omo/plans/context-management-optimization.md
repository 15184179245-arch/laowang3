# context-management-optimization - Work Plan

## TL;DR (For humans)
<!-- Fill this LAST, after the detailed plan below is written, so it summarizes the REAL plan. -->
<!-- Plain English for a non-engineer: NO file paths, NO todo numbers, NO wave/agent/tool names. -->

**What you'll get:** 全面的上下文管理优化，包括会话历史智能管理、持久化层增强、缓存失效系统、客户画像持久化、知识库版本控制和反重复状态持久化。系统将更可靠、更智能、更能跨会话学习。

**Why this approach:** 基于对现有架构的深入分析，采用增量优化策略，在保持现有功能的同时显著提升上下文管理能力。所有决策基于研究和最佳实践默认值。

**What it will NOT do:** 不会进行重大架构重构，不会引入新的编程语言或框架，不会破坏现有API，不会牺牲正确性换取性能。

**Effort:** Medium
**Risk:** Low - 基于现有模式的增量改进，最小化破坏性变更风险
**Decisions I made for you:** 
1. 会话历史保持100条消息限制，添加智能摘要
2. 搜索缓存TTL保持10分钟，添加事件驱动失效
3. Trie索引每5分钟刷新一次
4. 客户画像存储在新的SQLite表中
5. 知识库保持TypeScript格式，添加DB加载能力
6. 反重复状态持久化到SQLite

Your next move: 批准计划，或运行高准确性审查。完整执行细节如下。

---

> TL;DR (machine): Medium effort, low risk, 6-component context management optimization for improved persistence, caching, and state management.

## Scope
### Must have
1. 会话历史智能管理（摘要、跨会话上下文）
2. 持久化层增强（迁移、WAL、连接池）
3. 缓存失效系统（事件驱动更新）
4. 客户画像持久化（SQLite存储）
5. 知识库版本控制（DB加载能力）
6. 反重复状态持久化（SQLite存储）

### Must NOT have (guardrails, anti-slop, scope boundaries)
1. 重大架构变更（保持现有模式）
2. 新的编程语言或框架
3. 外部服务依赖（保持SQLite为中心）
4. 破坏现有API
5. 牺牲正确性的性能优化

## Verification strategy
> Zero human intervention - all verification is agent-executed.
- Test decision: tests-after + vitest框架
- Evidence: .omo/evidence/task-<N>-context-management-optimization.<ext>
- 验证方法：每个任务完成后运行相关测试，确保功能正常
- 回归测试：确保现有功能不受影响
- 性能测试：验证优化后的性能提升

## Execution strategy
### Parallel execution waves
> Target 5-8 todos per wave. Fewer than 3 (except the final) means you under-split.

Wave 1: 基础设施准备（数据库迁移、缓存失效基础）
Wave 2: 核心组件优化（会话管理、客户画像、知识库）
Wave 3: 集成和测试（反重复持久化、集成测试）
Wave 4: 验证和文档（最终验证、文档更新）

### Dependency matrix
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1. 数据库迁移系统 | - | 2, 3, 4, 5, 6 | - |
| 2. 缓存失效系统 | 1 | 3, 4 | - |
| 3. 会话历史优化 | 1, 2 | 5 | 4 |
| 4. 客户画像持久化 | 1 | 5 | 3 |
| 5. 知识库版本控制 | 1, 3, 4 | 6 | - |
| 6. 反重复状态持久化 | 1, 5 | - | - |

## Todos
> Implementation + Test = ONE todo. Never separate.
<!-- APPEND TASK BATCHES BELOW THIS LINE WITH edit/apply_patch - never rewrite the headers above. -->
- [ ] 1. 数据库迁移系统实现
  What to do / Must NOT do: 实现SQLite数据库迁移系统，支持版本控制和增量更新。不破坏现有数据。
  Parallelization: Wave 1 | Blocked by: - | Blocks: 2, 3, 4, 5, 6
  References (executor has NO interview context - be exhaustive): receptionist/persistence/database.ts, receptionist/persistence/schema.ts
  Acceptance criteria (agent-executable): 运行`npm test`确保迁移系统正常工作，现有数据完整
  QA scenarios (name the exact tool + invocation): happy: 创建新迁移并应用；failure: 尝试应用重复迁移 | Evidence .omo/evidence/task-1-context-management-optimization.test.ts
  Commit: Y | feat(persistence): add database migration system

- [ ] 2. 缓存失效系统实现
  What to do / Must NOT do: 实现事件驱动的缓存失效系统，支持搜索缓存和Trie索引的实时更新。不影响现有缓存性能。
  Parallelization: Wave 1 | Blocked by: 1 | Blocks: 3, 4
  References (executor has NO interview context - be exhaustive): receptionist/search-cache.ts, receptionist/trie-search.ts
  Acceptance criteria (agent-executable): 运行`npm test`确保缓存失效正常工作，缓存命中率保持稳定
  QA scenarios (name the exact tool + invocation): happy: 更新产品数据后缓存自动失效；failure: 验证缓存不失效时的回退机制 | Evidence .omo/evidence/task-2-context-management-optimization.test.ts
  Commit: Y | feat(cache): add event-driven cache invalidation

- [ ] 3. 会话历史智能管理
  What to do / Must NOT do: 实现会话历史摘要功能，支持跨会话上下文保持。不丢失重要对话信息。
  Parallelization: Wave 2 | Blocked by: 1, 2 | Blocks: 5
  References (executor has NO interview context - be exhaustive): receptionist/receptionist.ts:298-388
  Acceptance criteria (agent-executable): 运行`npm test`确保会话摘要正常工作，长对话能自动摘要
  QA scenarios (name the exact tool + invocation): happy: 长对话自动生成摘要；failure: 验证摘要失败时的回退机制 | Evidence .omo/evidence/task-3-context-management-optimization.test.ts
  Commit: Y | feat(session): add conversation summarization

- [ ] 4. 客户画像持久化实现
  What to do / Must NOT do: 将客户画像从内存Map迁移到SQLite存储，支持跨会话学习。不破坏现有客户数据。
  Parallelization: Wave 2 | Blocked by: 1 | Blocks: 5
  References (executor has NO interview context - be exhaustive): receptionist/recommendation-rules.ts:1507
  Acceptance criteria (agent-executable): 运行`npm test`确保客户画像持久化正常工作，重启后数据不丢失
  QA scenarios (name the exact tool + invocation): happy: 保存客户画像后重启验证；failure: 验证数据库写入失败时的回退机制 | Evidence .omo/evidence/task-4-context-management-optimization.test.ts
  Commit: Y | feat(customer): persist customer profiles to SQLite

- [ ] 5. 知识库版本控制实现
  What to do / Must NOT do: 实现知识库的DB加载能力，支持动态更新。不破坏现有静态知识库。
  Parallelization: Wave 2 | Blocked by: 1, 3, 4 | Blocks: 6
  References (executor has NO interview context - be exhaustive): receptionist/knowledge-base.ts
  Acceptance criteria (agent-executable): 运行`npm test`确保知识库DB加载正常工作，支持热更新
  QA scenarios (name the exact tool + invocation): happy: 从DB加载知识库并验证；failure: 验证DB加载失败时的回退机制 | Evidence .omo/evidence/task-5-context-management-optimization.test.ts
  Commit: Y | feat(knowledge): add DB loading for knowledge base

- [ ] 6. 反重复状态持久化实现
  What to do / Must NOT do: 将反重复状态持久化到SQLite，支持进程重启后恢复。不破坏现有反重复逻辑。
  Parallelization: Wave 3 | Blocked by: 1, 5 | Blocks: -
  References (executor has NO interview context - be exhaustive): receptionist/anti-repetition.ts
  Acceptance criteria (agent-executable): 运行`npm test`确保反重复状态持久化正常工作，重启后状态恢复
  QA scenarios (name the exact tool + invocation): happy: 保存反重复状态后重启验证；failure: 验证状态恢复失败时的回退机制 | Evidence .omo/evidence/task-6-context-management-optimization.test.ts
  Commit: Y | feat(anti-repetition): persist state to SQLite

## Final verification wave
> Runs in parallel after ALL todos. ALL must APPROVE. Surface results and wait for the user's explicit okay before declaring complete.
- [ ] F1. Plan compliance audit
- [ ] F2. Code quality review
- [ ] F3. Real manual QA
- [ ] F4. Scope fidelity

## Commit strategy
- 每个TODO完成后提交一次
- 使用语义化提交信息：feat(scope): description
- 确保每次提交都能通过测试
- 提交前运行`npm run lint`和`npm test`
- 提交信息使用中文描述

## Success criteria
1. 所有6个组件优化完成并通过测试
2. 现有功能不受影响，回归测试通过
3. 性能指标保持稳定或提升
4. 代码质量符合项目标准
5. 文档更新完整
6. 用户验收测试通过
