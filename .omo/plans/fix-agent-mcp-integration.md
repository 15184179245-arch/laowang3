# fix-agent-mcp-integration - Work Plan

## TL;DR (For humans)

**What you'll get:** 修复老王Agent无法调用MCP工具的问题，让Agent能正确搜索商品、查库存、算价格。

**Why this approach:** 当前Agent返回"无法生成语音"，是因为AGENTS.md太简单（113字节），没有告诉Agent如何使用MCP工具。需要更新系统提示词，让Agent知道自己的角色和可用工具。

**What it will NOT do:** 不改动MCP服务器代码，不改动数据库，只修改配置文件。

**Effort:** Quick
**Risk:** Low - 只修改配置文件，不影响核心代码

**Your next move:** approve 开始执行，1小时内完成修复。

---

> TL;DR (machine): Quick effort, Low risk, 修复Agent系统提示词让其能调用MCP工具

## 问题根因分析

### 当前问题
1. **AGENTS.md太简单**：只有113字节，6行，没有告诉Agent如何使用MCP工具
2. **Agent返回"无法生成语音"**：说明Agent没有理解自己的角色
3. **Agent端到端测试通过率仅7.67%**：因为Agent没有调用MCP工具

### 对比
- **MCP服务器直接测试**：83.78%准确率（正常工作）
- **Agent端到端测试**：7.67%通过率（Agent没有调用工具）

### 根本原因
Agent的系统提示词（AGENTS.md）没有告诉它：
1. 它是五金店店员
2. 它有31个MCP工具可用
3. 如何调用这些工具
4. 回复格式要求

## Scope

### Must have
1. 更新AGENTS.md - 添加角色定义、MCP工具使用说明、回复格式
2. 确保laowang3-hardware SKILL.md被正确加载
3. 测试Agent能正确调用MCP工具
4. 端到端测试验证修复效果

### Must NOT have (guardrails, anti-slop, scope boundaries)
- 不改动MCP服务器代码
- 不改动数据库
- 不改动商品数据

## Verification strategy
> Zero human intervention - all verification is agent-executed.
- Test decision: tests-after + 自动化测试框架
- Evidence: test/reports/ 目录下的测试报告

## Execution strategy

### 并行执行波次
> 一次性完成所有修复

### 依赖矩阵
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1. 更新AGENTS.md | - | 2,3 | - |
| 2. 测试Agent调用MCP工具 | 1 | 3 | - |
| 3. 端到端测试验证 | 1,2 | - | - |

## Todos
> Implementation + Test = ONE todo. Never separate.
<!-- APPEND TASK BATCHES BELOW THIS LINE WITH edit/apply_patch - never rewrite the headers above. -->

### Wave 1: 修复Agent配置

- [ ] 1. 更新AGENTS.md - 添加MCP工具使用说明
  What to do / Must NOT do:
    - 更新 /root/.openclaw/workspace/AGENTS.md
    - 添加角色定义：你是老王，五金店AI店员
    - 添加MCP工具使用说明：search_products、check_stock、calculate_price等
    - 添加回复格式要求：必须带条码，表格格式
    - 添加工具调用示例
    - 不改动其他文件
  Parallelization: Wave 1 | Blocked by: - | Blocks: 2,3
  References:
    - /root/.openclaw/workspace/laowang3/plugins/laowang3-hardware/SKILL.md (完整的工具说明)
    - /root/.openclaw/workspace/AGENTS.md (当前文件，需要更新)
  Acceptance criteria:
    - AGENTS.md文件大小 > 1000字节
    - 包含"MCP工具"关键词
    - 包含"search_products"关键词
    - 包含"条码"关键词
  QA scenarios:
    - happy: 读取AGENTS.md，验证包含必要内容
    - failure: 文件不存在或内容不完整
  Commit: Y | fix(agent): 更新AGENTS.md添加MCP工具使用说明

- [ ] 2. 测试Agent能否正确调用MCP工具
  What to do / Must NOT do:
    - 使用openclaw CLI测试Agent
    - 发送"水龙头"查询
    - 验证Agent返回商品信息（不是"无法生成语音"）
    - 验证返回结果包含条码
    - 不修改任何代码
  Parallelization: Wave 1 | Blocked by: 1 | Blocks: 3
  References:
    - /root/老王3.0/test/agent-e2e-full-test.py (测试脚本)
    - openclaw agent命令行工具
  Acceptance criteria:
    - Agent返回商品信息（不是"无法生成语音"）
    - 返回结果包含条码
    - 响应时间 < 60秒
  QA scenarios:
    - happy: 发送"水龙头"，返回商品列表
    - failure: 发送不存在的商品，返回"没有找到"
  Commit: N

- [ ] 3. 执行端到端测试验证修复效果
  What to do / Must NOT do:
    - 执行agent-e2e-full-test.py测试脚本
    - 测试200个商品
    - 生成测试报告
    - 验证通过率 > 50%（从7.67%提升）
    - 不修改测试脚本
  Parallelization: Wave 1 | Blocked by: 1,2 | Blocks: -
  References:
    - /root/老王3.0/test/agent-e2e-full-test.py (测试脚本)
    - /root/老王3.0/test/reports/ (测试报告目录)
  Acceptance criteria:
    - 测试报告生成
    - 通过率 > 50%
    - 平均响应时间 < 60秒
  QA scenarios:
    - happy: 执行测试，生成报告，通过率>50%
    - failure: 测试脚本执行失败
  Commit: Y | test(agent): 端到端测试验证修复效果

## Final verification wave
> Runs in parallel after ALL todos. ALL must APPROVE. Surface results and wait for the user's explicit okay before declaring complete.
- [ ] F1. Plan compliance audit - 所有Must have都已实现
- [ ] F2. Code quality review - 只修改了配置文件
- [ ] F3. Real manual QA - Agent能正确回复商品信息
- [ ] F4. Scope fidelity - 未改动MCP服务器和数据库

## Commit strategy
- 每个Todo完成后提交一次
- commit message格式：fix(agent): 更新AGENTS.md添加MCP工具使用说明

## Success criteria
1. **AGENTS.md文件大小** > 1000字节
2. **Agent端到端测试通过率** > 50%（从7.67%提升）
3. **Agent能正确调用MCP工具** - 返回商品信息而不是"无法生成语音"
4. **回复包含条码** - 格式正确
