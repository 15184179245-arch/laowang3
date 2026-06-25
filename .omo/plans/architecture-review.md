# architecture-review - Work Plan

## TL;DR (For humans)
<!-- Fill this LAST, after the detailed plan below is written, so it summarizes the REAL plan. -->
<!-- Plain English for a non-engineer: NO file paths, NO todo numbers, NO wave/agent/tool names. -->

**What you'll get:** 一个更安全、更可靠、更易维护的五金店AI助手系统，消除所有安全漏洞，统一代码质量，提高测试覆盖率。

**Why this approach:** 采用渐进式改进策略，优先处理安全问题，然后逐步优化代码质量和架构。这样可以最小化风险，同时确保系统稳定性。

**What it will NOT do:** 不会改变核心业务流程，不会引入新框架（断路器模式除外），不会破坏现有API，不会过度工程化。

**Effort:** Medium（4-6周）
**Risk:** Medium - 主要风险是代码重构可能引入新问题
**Decisions I made for you:** 
1. 优先处理安全问题（硬编码凭据、调试模式、动态代码执行）
2. 统一实体提取逻辑（消除代码重复）
3. 实施分层错误处理（使用已定义的错误类）
4. 建立测试金字塔（单元测试 → 集成测试 → E2E测试）
5. 使用环境变量管理配置（符合12因素应用原则）
6. 断路器模式在范围内（但仅限简单实现，不引入新框架）

Your next move: 批准计划，或运行高准确性审查。完整执行细节如下。

---

> TL;DR (machine): Medium effort, Medium risk, 6 components: security fixes, code quality, architecture optimization, performance, testing, documentation

## Scope
### Must have
1. **安全修复**: 消除所有安全漏洞
   - 修复硬编码凭据（qq_bridge.py:33-36）
   - 禁用Flask调试模式（server.py:178）
   - 修复动态代码执行（receptionist.py:65-90）
   - 修复SQL注入（build_database.py:650）

2. **代码去重**: 统一实体提取逻辑
   - 合并receptionist.ts和input-processor.ts中的重复代码
   - 统一产品名称、规格、品牌等常量
   - 确保向后兼容性

3. **错误处理**: 实施统一的错误处理策略
   - 使用已定义的ValidationError和SystemError类
   - 实施分层错误处理
   - 添加断路器模式（如适用）

4. **核心测试**: 为MCP客户端和重试机制添加测试
   - MCP客户端测试（578行代码）
   - 重试机制测试（403行代码）
   - 意图处理集成测试

### Must NOT have (guardrails, anti-slop, scope boundaries)
1. **不改变核心业务流程**: 保持五金店助手的核心功能不变（输入→意图→响应）
2. **不引入新框架**: 避免增加技术栈复杂度（断路器模式除外）
3. **不破坏现有API**: 保持向后兼容性
4. **不过度工程化**: 避免不必要的抽象和复杂度

## Verification strategy
> Zero human intervention - all verification is agent-executed.
- Test decision: tests-after + vitest (TypeScript), pytest (Python)
- Evidence: .omo/evidence/task-<N>-architecture-review.<ext>

## Execution strategy
### Parallel execution waves
> Target 5-8 todos per wave. Fewer than 3 (except the final) means you under-split.

**Wave 1: 安全修复 (Critical)**
- T1: 修复硬编码凭据
- T2: 禁用Flask调试模式
- T3: 修复动态代码执行
- T4: 修复SQL注入
- **风险**: HIGH - 安全修复可能破坏现有功能
- **缓解**: 每个任务完成后运行完整测试套件，如果失败则回滚

**Wave 2: 代码质量改进 (High)**
- T5: 统一实体提取逻辑
- T6: 修复模拟执行
- T7: 实施错误处理
- **风险**: MEDIUM - 重构可能引入回归
- **缓解**: 保持100%测试通过率后再继续

**Wave 3: 测试覆盖 (High)**
- T8: MCP客户端测试
- T9: 重试机制测试
- T10: 意图处理集成测试
- **风险**: LOW - 添加测试不应破坏现有功能
- **缓解**: 测试使用模拟，不要求运行中的服务器

**Wave 4: 架构优化 (Medium)**
- T11: 验证Python MCP服务器
- T12: 优化数据库配置
- T13: 外部化配置
- **风险**: MEDIUM - 配置变更可能影响系统行为
- **缓解**: 验证sql.js支持PRAGMA，如不支持则移除

**Wave 5: 文档和配置 (Low)**
- T14: 更新README
- T15: 创建配置文档
- **风险**: LOW - 文档变更不应影响功能
- **缓解**: 验证文档准确性

### Dependency matrix
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| T1: 修复硬编码凭据 | 无 | T5, T6, T7 | T2, T3, T4 |
| T2: 禁用Flask调试模式 | 无 | T5, T6, T7 | T1, T3, T4 |
| T3: 修复动态代码执行 | 无 | T5, T6, T7 | T1, T2, T4 |
| T4: 修复SQL注入 | 无 | T5, T6, T7 | T1, T2, T3 |
| T5: 统一实体提取逻辑 | T1, T2, T3, T4 | T8, T9, T10 | T6, T7 |
| T6: 修复模拟执行 | T1, T2, T3, T4 | T8, T9, T10 | T5, T7 |
| T7: 实施错误处理 | T1, T2, T3, T4 | T8, T9, T10 | T5, T6 |
| T8: MCP客户端测试 | T5, T6, T7 | T11, T12, T13 | T9, T10 |
| T9: 重试机制测试 | T5, T6, T7 | T11, T12, T13 | T8, T10 |
| T10: 意图处理集成测试 | T5, T6, T7 | T11, T12, T13 | T8, T9 |
| T11: 验证Python MCP服务器 | T8, T9, T10 | T14, T15 | T12, T13 |
| T12: 优化数据库配置 | T8, T9, T10 | T14, T15 | T11, T13 |
| T13: 外部化配置 | T8, T9, T10 | T14, T15 | T11, T12 |
| T14: 更新README | T11, T12, T13 | 无 | T15 |
| T15: 创建配置文档 | T11, T12, T13 | 无 | T14 |

## Todos
> Implementation + Test = ONE todo. Never separate.
<!-- APPEND TASK BATCHES BELOW THIS LINE WITH edit/apply_patch - never rewrite the headers above. -->

- [ ] 1. 修复硬编码凭据
  What to do / Must NOT do: 
  - 将qq_bridge.py中的QQ_APP_SECRET和OPENCODE_PASSWORD移至环境变量
  - 将demo_workflow.py中的API_KEY移至环境变量
  - 创建.env.example文件记录所有必需的环境变量
  - 不要删除环境变量检查，只移除硬编码的默认值
  Parallelization: Wave 1 | Blocked by: 无 | Blocks: T5, T6, T7
  References (executor has NO interview context - be exhaustive): 
  - scripts/qq_bridge.py:33-36 - QQ_APP_SECRET, OPENCODE_PASSWORD硬编码
  - scripts/qq_bridge.py:281 - API_KEY硬编码
  - scripts/demo_workflow.py:9-10 - API_KEY硬编码
  Acceptance criteria (agent-executable): 
  - 运行 `grep -rn "QQ_APP_SECRET\|OPENCODE_PASSWORD" scripts/ | grep -v "os.getenv"` 返回0匹配
  - 运行 `grep -rn "API_KEY" scripts/ | grep -v "os.getenv"` 返回0匹配
  - 创建.env.example文件包含所有必需的环境变量
  QA scenarios (name the exact tool + invocation): 
  - happy: 运行 `python scripts/qq_bridge.py --help` 成功，无硬编码凭据泄露
  - failure: 删除.env文件后运行，应显示清晰的错误信息
  Evidence: .omo/evidence/task-1-architecture-review.txt
  Commit: Y | fix(security): remove hardcoded credentials

- [ ] 2. 禁用Flask调试模式
  What to do / Must NOT do: 
  - 将server.py中的debug=True改为debug=False
  - 添加环境变量FLASK_DEBUG控制调试模式
  - 不要删除调试功能，只禁用默认启用
  Parallelization: Wave 1 | Blocked by: 无 | Blocks: T5, T6, T7
  References (executor has NO interview context - be exhaustive): 
  - .omo/server.py:178 - app.run(..., debug=True)
  Acceptance criteria (agent-executable): 
  - 运行 `grep -rn "debug=True" .omo/` 返回0匹配
  - 运行 `grep -rn "debug=False" .omo/server.py` 返回至少1匹配
  - 运行 `grep -rn "FLASK_DEBUG" .omo/` 返回至少1匹配
  QA scenarios (name the exact tool + invocation): 
  - happy: 运行 `python .omo/server.py` 启动服务器，访问http://localhost:5000/debug应返回404
  - failure: 设置FLASK_DEBUG=true后运行，应启用调试模式
  Evidence: .omo/evidence/task-2-architecture-review.txt
  Commit: Y | fix(security): disable Flask debug mode by default

- [ ] 3. 修复动态代码执行
  What to do / Must NOT do: 
  - 重构receptionist.py中的call_mcp函数
  - 使用调度字典映射工具名到实际函数引用
  - 不要使用字符串构建Python代码
  Parallelization: Wave 1 | Blocked by: 无 | Blocks: T5, T6, T7
  References (executor has NO interview context - be exhaustive): 
  - .omo/receptionist.py:65-90 - 动态代码执行
  Acceptance criteria (agent-executable): 
  - 运行 `grep -rn "from mcp_server import" .omo/` 返回0匹配
  - 运行 `grep -rn "tempfile.NamedTemporaryFile" .omo/` 返回0匹配
  QA scenarios (name the exact tool + invocation): 
  - happy: 运行 `python .omo/receptionist.py "搜索扳手"` 成功返回结果
  - failure: 传入无效工具名，应返回清晰的错误信息
  Evidence: .omo/evidence/task-3-architecture-review.txt
  Commit: Y | fix(security): refactor dynamic code execution

- [ ] 4. 修复SQL注入
  What to do / Must NOT do: 
  - 修复build_database.py中的SQL注入
  - 使用参数化查询替代字符串拼接
  - 扫描整个文件，不仅仅是第650行
  - 不要改变查询逻辑
  Parallelization: Wave 1 | Blocked by: 无 | Blocks: T5, T6, T7
  References (executor has NO interview context - be exhaustive): 
  - scripts/build_database.py:650 - f-string SQL注入
  - 整个build_database.py文件 - 扫描所有f-string SQL
  Acceptance criteria (agent-executable): 
  - 运行 `grep -rn "f\".*SELECT\|f\".*INSERT\|f\".*UPDATE\|f\".*DELETE" .omo/` 返回0匹配
  - 运行 `grep -rn "f\".*SELECT\|f\".*INSERT\|f\".*UPDATE\|f\".*DELETE" scripts/` 返回0匹配
  QA scenarios (name the exact tool + invocation): 
  - happy: 运行 `python scripts/build_database.py` 成功构建数据库
  - failure: 传入特殊字符，应安全处理
  Evidence: .omo/evidence/task-4-architecture-review.txt
  Commit: Y | fix(security): use parameterized queries

- [ ] 5. 统一实体提取逻辑
  What to do / Must NOT do: 
  - 合并receptionist.ts和input-processor.ts中的重复代码
  - 统一产品名称、规格、品牌等常量
  - 确保向后兼容性
  - 不要改变实体提取逻辑
  Parallelization: Wave 2 | Blocked by: T1, T2, T3, T4 | Blocks: T8, T9, T10
  References (executor has NO interview context - be exhaustive): 
  - receptionist/receptionist.ts:156-244 - 重复的实体提取
  - receptionist/input-processor.ts:26-235 - 重复的实体提取
  Acceptance criteria (agent-executable): 
  - 运行 `grep -rn "PRODUCT_NAMES\|SPECIFICATIONS\|BRANDS" receptionist/receptionist.ts` 返回0匹配（常量应只存在于input-processor.ts或共享常量文件）
  - 运行 `grep -rn "PRODUCT_NAMES\|SPECIFICATIONS\|BRANDS" receptionist/input-processor.ts` 返回至少1匹配
  - 运行 `npx vitest run test/receptionist/receptionist.test.ts` 所有测试通过
  - 运行 `npx vitest run test/receptionist/input-processor.test.ts` 所有测试通过
  QA scenarios (name the exact tool + invocation): 
  - happy: 运行 `npx vitest run test/receptionist/receptionist.test.ts` 所有测试通过
  - failure: 修改产品名称列表，测试应失败
  Evidence: .omo/evidence/task-5-architecture-review.txt
  Commit: Y | refactor(code): unify entity extraction logic

- [ ] 6. 修复模拟执行
  What to do / Must NOT do: 
  - 重构task-dispatcher.ts中的simulateTaskExecution函数
  - 移除模拟代码，返回明确的"未实现"错误
  - 不要改变任务调度逻辑
  Parallelization: Wave 2 | Blocked by: T1, T2, T3, T4 | Blocks: T8, T9, T10
  References (executor has NO interview context - be exhaustive): 
  - receptionist/task-dispatcher.ts:356-379 - 模拟执行
  Acceptance criteria (agent-executable): 
  - 运行 `grep -rn "simulateTaskExecution" receptionist/` 返回0匹配
  - 运行 `grep -rn "setTimeout" receptionist/task-dispatcher.ts` 返回0匹配
  - 运行 `grep -rn "未实现\|not implemented" receptionist/task-dispatcher.ts` 返回至少1匹配
  QA scenarios (name the exact tool + invocation): 
  - happy: 运行 `grep -rn "simulateTaskExecution" receptionist/task-dispatcher.ts` 返回0匹配
  - failure: 运行 `grep -rn "setTimeout" receptionist/task-dispatcher.ts` 返回0匹配
  Evidence: .omo/evidence/task-6-architecture-review.txt
  Commit: Y | refactor(code): remove simulated task execution

- [ ] 7. 实施错误处理
  What to do / Must NOT do: 
  - 使用已定义的ValidationError和SystemError类
  - 实施分层错误处理
  - 不要引入新框架或库
  Parallelization: Wave 2 | Blocked by: T1, T2, T3, T4 | Blocks: T8, T9, T10
  References (executor has NO interview context - be exhaustive): 
  - receptionist/errors.ts - ValidationError, SystemError定义
  - receptionist/receptionist.ts - 错误处理逻辑
  Acceptance criteria (agent-executable): 
  - 运行 `grep -rn "ValidationError\|SystemError" receptionist/ | grep -v "errors.ts"` 返回至少1匹配
  - 运行 `grep -rn "import.*ValidationError\|import.*SystemError" receptionist/receptionist.ts` 返回至少1匹配
  - 运行 `npx vitest run test/receptionist/errors.test.ts` 所有测试通过
  QA scenarios (name the exact tool + invocation): 
  - happy: 传入无效输入，应返回ValidationError
  - failure: MCP调用失败，应返回SystemError
  Evidence: .omo/evidence/task-7-architecture-review.txt
  Commit: Y | feat(errors): implement unified error handling

- [ ] 8. MCP客户端测试
  What to do / Must NOT do: 
  - 为MCP客户端添加单元测试
  - 测试连接、重连、错误处理
  - 模拟传输层，不要求运行中的服务器
  - 不要改变MCP客户端逻辑
  - 创建测试文件 test/receptionist/mcp-client.test.ts
  Parallelization: Wave 3 | Blocked by: T5, T6, T7 | Blocks: T11, T12, T13
  References (executor has NO interview context - be exhaustive): 
  - receptionist/mcp-client.ts - MCP客户端实现
  Acceptance criteria (agent-executable): 
  - 创建测试文件 test/receptionist/mcp-client.test.ts
  - 运行 `npx vitest run test/receptionist/mcp-client.test.ts` 所有测试通过
  - 运行 `npx vitest run --coverage` 显示MCP客户端覆盖率≥80%
  - 测试使用模拟传输，不要求运行中的Python服务器
  QA scenarios (name the exact tool + invocation): 
  - happy: 运行MCP客户端测试，所有测试通过
  - failure: 模拟连接失败，应正确处理错误
  Evidence: .omo/evidence/task-8-architecture-review.txt
  Commit: Y | test(mcp): add MCP client tests

- [ ] 9. 重试机制测试
  What to do / Must NOT do: 
  - 为重试机制添加单元测试
  - 测试四种退避策略
  - 不要改变重试逻辑
  - 创建测试文件 test/receptionist/retry.test.ts
  Parallelization: Wave 3 | Blocked by: T5, T6, T7 | Blocks: T11, T12, T13
  References (executor has NO interview context - be exhaustive): 
  - receptionist/retry.ts - 重试机制实现
  Acceptance criteria (agent-executable): 
  - 创建测试文件 test/receptionist/retry.test.ts
  - 运行 `npx vitest run test/receptionist/retry.test.ts` 所有测试通过
  - 运行 `npx vitest run --coverage` 显示重试机制覆盖率≥80%
  QA scenarios (name the exact tool + invocation): 
  - happy: 运行重试机制测试，所有测试通过
  - failure: 模拟重试失败，应正确处理错误
  Evidence: .omo/evidence/task-9-architecture-review.txt
  Commit: Y | test(retry): add retry mechanism tests

- [ ] 10. 意图处理集成测试
  What to do / Must NOT do: 
  - 为意图处理添加集成测试
  - 测试完整的用户输入→响应流程
  - 不要改变意图处理逻辑
  - 创建测试文件 test/receptionist/integration.test.ts
  Parallelization: Wave 3 | Blocked by: T5, T6, T7 | Blocks: T11, T12, T13
  References (executor has NO interview context - be exhaustive): 
  - receptionist/receptionist.ts - 意图处理逻辑
  Acceptance criteria (agent-executable): 
  - 创建测试文件 test/receptionist/integration.test.ts
  - 运行 `npx vitest run test/receptionist/integration.test.ts` 所有测试通过
  - 运行 `npx vitest run --coverage` 显示意图处理覆盖率≥80%
  QA scenarios (name the exact tool + invocation): 
  - happy: 运行意图处理测试，所有测试通过
  - failure: 传入无效意图，应返回清晰的错误信息
  Evidence: .omo/evidence/task-10-architecture-review.txt
  Commit: Y | test(intent): add intent handling integration tests

- [ ] 11. 验证Python MCP服务器
  What to do / Must NOT do: 
  - 验证Python MCP服务器是否存在
  - 如存在，制定迁移计划
  - 如不存在，移除相关假设
  - 只引用工作空间内的文件
  Parallelization: Wave 4 | Blocked by: T8, T9, T10 | Blocks: T14, T15
  References (executor has NO interview context - be exhaustive): 
  - receptionist/mcp-client.ts:223 - 指向外部路径
  - /root/.openclaw/workspace/laowang3/src/mcp_server.py.full - Python MCP服务器（已验证存在）
  Acceptance criteria (agent-executable): 
  - 运行 `find /root -name "mcp_server.py.full" 2>/dev/null` 返回结果
  - 运行 `grep -rn "mcp_server.py.full" receptionist/` 返回0匹配（如不存在）
  QA scenarios (name the exact tool + invocation): 
  - happy: 验证MCP服务器存在，制定迁移计划
  - failure: MCP服务器不存在，移除相关假设
  Evidence: .omo/evidence/task-11-architecture-review.txt
  Commit: Y | docs(architecture): verify Python MCP server existence

- [ ] 12. 优化数据库配置
  What to do / Must NOT do: 
  - 在 database.ts 中添加 PRAGMA journal_mode=WAL
  - 在 database.ts 中添加 PRAGMA synchronous=NORMAL
  - 验证 sql.js 类型定义支持这些 PRAGMA（检查 sql.js.d.ts）
  - 如不支持，移除 PRAGMA 并记录原因
  Parallelization: Wave 4 | Blocked by: T8, T9, T10 | Blocks: T14, T15
  References (executor has NO interview context - be exhaustive): 
  - receptionist/persistence/database.ts - 数据库配置
  - receptionist/persistence/sql.js.d.ts - sql.js类型定义
  Acceptance criteria (agent-executable): 
  - 运行 `grep -rn "journal_mode" receptionist/` 返回至少1匹配
  - 运行 `grep -rn "synchronous" receptionist/` 返回至少1匹配
  - 运行 `npx vitest run test/receptionist/persistence.test.ts` 所有测试通过
  QA scenarios (name the exact tool + invocation): 
  - happy: 运行数据库测试，性能提升
  - failure: 配置错误，应回滚到默认配置
  Evidence: .omo/evidence/task-12-architecture-review.txt
  Commit: Y | perf(database): optimize SQLite configuration

- [ ] 13. 外部化配置
  What to do / Must NOT do: 
  - 将数据库路径移至环境变量
  - 将API密钥移至环境变量
  - 将Flask debug模式移至环境变量
  - 创建配置验证机制
  Parallelization: Wave 4 | Blocked by: T8, T9, T10 | Blocks: T14, T15
  References (executor has NO interview context - be exhaustive): 
  - receptionist/mcp-client.ts:223 - 硬编码路径
  - .omo/server.py:7 - 硬编码数据库路径
  - .omo/server.py:178 - 硬编码debug模式
  Acceptance criteria (agent-executable): 
  - 运行 `grep -rn "/root/.openclaw" receptionist/` 返回0匹配
  - 运行 `grep -rn "/root/.openclaw" .omo/` 返回0匹配
  - 运行 `grep -rn "WUJIN_DB\|FLASK_DEBUG" .omo/` 返回至少1匹配
  QA scenarios (name the exact tool + invocation): 
  - happy: 运行应用程序，使用环境变量配置
  - failure: 删除环境变量，应显示清晰的错误信息
  Evidence: .omo/evidence/task-13-architecture-review.txt
  Commit: Y | refactor(config): externalize hardcoded configuration

- [ ] 14. 更新README
  What to do / Must NOT do: 
  - 移除不存在的API引用
  - 更新使用示例
  - 添加部署文档
  Parallelization: Wave 5 | Blocked by: T11, T12, T13 | Blocks: 无
  References (executor has NO interview context - be exhaustive): 
  - receptionist/README.md - 包含不存在的API
  Acceptance criteria (agent-executable): 
  - 运行 `grep -rn "createCLI\|createMCPInterface" receptionist/README.md` 返回0匹配
  - 运行 `grep -rn "createReceptionistSystem" receptionist/README.md` 返回至少1匹配
  QA scenarios (name the exact tool + invocation): 
  - happy: 运行 `npx vitest run` 所有测试通过
  - failure: 修改README，测试应失败
  Evidence: .omo/evidence/task-14-architecture-review.txt
  Commit: Y | docs(readme): update API documentation

- [ ] 15. 创建配置文档
  What to do / Must NOT do: 
  - 创建配置文档
  - 记录所有环境变量
  - 添加配置示例
  Parallelization: Wave 5 | Blocked by: T11, T12, T13 | Blocks: 无
  References (executor has NO interview context - be exhaustive): 
  - 无
  Acceptance criteria (agent-executable): 
  - 运行 `ls -la docs/config*` 返回至少1文件
  - 运行 `grep -rn "WUJIN_DB\|FLASK_DEBUG" docs/` 返回至少1匹配
  QA scenarios (name the exact tool + invocation): 
  - happy: 运行 `cat docs/config.md` 显示配置文档
  - failure: 修改配置文档，应显示清晰的错误信息
  Evidence: .omo/evidence/task-15-architecture-review.txt
  Commit: Y | docs(config): create configuration documentation

## Final verification wave
> Runs in parallel after ALL todos. ALL must APPROVE. Surface results and wait for the user's explicit okay before declaring complete.

- [ ] F1. Plan compliance audit
  What to do: 验证所有任务是否按计划完成
  Acceptance criteria: 
  - 运行 `ls .omo/evidence/task-*-architecture-review.txt | wc -l` 返回15（所有任务证据文件存在）
  - 运行 `cat .omo/evidence/task-*-architecture-review.txt | grep -c "PASS"` ≥15
  Evidence: .omo/evidence/F1-architecture-review.txt

- [ ] F2. Code quality review
  What to do: 运行代码质量检查
  Acceptance criteria: 
  - 运行 `biome check receptionist/ --diagnostic-level=error` 返回0错误
  - 运行 `tsc --noEmit` 返回0错误
  Evidence: .omo/evidence/F2-architecture-review.txt

- [ ] F3. Automated Build & Test Verification
  What to do: 运行自动化构建和测试
  Acceptance criteria: 
  - 运行 `npx vitest run` 所有测试通过
  - 运行 `npm run build` 成功编译
  Evidence: .omo/evidence/F3-architecture-review.txt

- [ ] F4. Scope fidelity
  What to do: 验证是否在范围内
  Acceptance criteria: 
  - 所有Must Have任务完成
  - 没有违反Must NOT have
  Evidence: .omo/evidence/F4-architecture-review.txt

## Commit strategy
- 每个任务完成后提交
- 使用约定式提交格式
- 提交信息简洁明了
- 包含任务编号和描述

## Success criteria
1. **安全**: 所有安全漏洞已修复
2. **质量**: 代码重复已消除，错误处理已统一
3. **测试**: 核心组件测试覆盖率≥80%
4. **架构**: 技术栈已统一（如适用）
5. **文档**: README和配置文档已更新

## Pre-conditions (Before Starting)

### 基线测试
- 运行 `npx vitest run` 并记录结果
- 运行 `npm run build` 并记录结果
- 如果测试失败，记录预存的失败

### 环境准备
- 创建 `.omo/evidence/` 目录
- 创建分支 `fix/architecture-review` 开始工作

### 回滚策略
- 每个波次完成后必须通过所有现有测试
- 如果测试失败，回滚到上一个稳定状态
- 波次验证: 每个波次完成后运行 `npx vitest run` 和 `npm run build` 验证无回归
