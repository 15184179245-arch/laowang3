# 专家会诊记录

## 输入
- 终极蓝图 v1（`ultimate-blueprint.md`）
- 竞品分析（`competitive-analysis.md`）
- 偷师报告（`steal-report.md`）
- 知识储备15方向（`knowledge-base/`）
- P0核心改造实战（errors/FTS5/entities/retry/AbortController/N+1→JOIN/GROUP BY）
- 当前代码库完整审计

## 问题诊断

### 1. 做对了什么（保持）
- 架构轻量（MCP+TS+Python+SQLite）
- 搜索强悍（7层+Trie+FTS5）
- 领域资产丰富（同义词/推荐/场景/知识/反重复）
- P0改造方向正确

### 2. 当前最大痛点
- **人设缺失**：回复像机器，不像老师傅
- **QQ桥不稳**：992行单体，断连掉消息
- **无主动推荐**：店员不问他不说
- **无微信支持**：很多店用微信

### 3. 容易被忽略的
- 店员真正需要的是"快"和"准"，不是"花哨"
- 成本控制比功能重要（$5-15/月 vs Dify $200+/月）
- 一家店用稳了比十家店半死不活强

## 决策

### 路线选择
- ✅ 第一阶段：LLM兜底+人设（1周）
- ✅ 第二阶段：QQ桥拆分+加速（1周）
- ✅ 第三阶段：记忆增强（1周）
- ✅ 第四阶段：微信接入（2周）
- ❌ 暂缓：断路器/限流/Agent真循环/Docker优化/多租户

### 技术决策
- ✅ 正则80%+LLM20%兜底（不是纯LLM，不是纯正则）
- ✅ DeepSeek V4 Flash（$0.14/百万tokens）
- ✅ SQLite+FTS5不动
- ✅ 反重复系统不动
- ❌ 不碰PostgreSQL/Redis/向量DB
- ❌ 不碰Dify/FastGPT集成
- ❌ 不碰本地LLM部署
