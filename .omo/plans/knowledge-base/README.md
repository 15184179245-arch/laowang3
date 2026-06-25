# 老王3.0 知识技术储备总库

> 全面竞品调研 + 论文阅读 + 行业方案研究 + 最佳实践收集
> 覆盖 15 个方向，引用 100+ 独立来源
> 生成时间：2026-06-25

---

## 目录

| # | 文件 | 内容 | 来源数 |
|---|------|------|--------|
| 1 | [01-agent-architecture.md](./01-agent-architecture.md) | 智能体架构（ReAct/ToT/GoT/Reflexion） | 25+ |
| 2 | [02-chinese-search-nlp.md](./02-chinese-search-nlp.md) | 中文搜索/NLP（拼音/分词/FTS5/同义词） | 20+ |
| 3 | [03-sqlite-optimization.md](./03-sqlite-optimization.md) | SQLite 优化（PRAGMA/索引/FTS5/查询） | 18+ |
| 4 | [04-voice-asr.md](./04-voice-asr.md) | 语音/ASR（方案对比/VAD/热词/接口抽象） | 15+ |
| 5 | [05-retail-ai-kb.md](./05-retail-ai-kb.md) | 零售AI/知识库（RAG/推荐/对话搜索） | 15+ |
| 6 | [06-mcp-tools.md](./06-mcp-tools.md) | MCP协议/工具系统（规范/FastMCP/插件） | 22+ |
| 7 | [07-output-quality.md](./07-output-quality.md) | 输出质量（防重复/多样性/状态机） | 18+ |
| 8 | [08-llm-ecosystem.md](./08-llm-ecosystem.md) | LLM生态（DeepSeek/Qwen/GLM/本地部署） | 17+ |
| 9 | [09-security.md](./09-security.md) | 安全防护（提示注入/限流/数据隐私） | 17+ |
| 10 | [10-testing-evaluation.md](./10-testing-evaluation.md) | 测试评估（NDCG/RAGAS/LLM-as-Judge） | 16+ |
| 11 | [11-deployment-ops.md](./11-deployment-ops.md) | 部署运维（Docker/CI/CD/监控/Prometheus） | 18+ |
| 12 | [12-frontend-interaction.md](./12-frontend-interaction.md) | 前端交互（SSE/WebSocket/流式渲染） | 10+ |
| 13 | [13-search-ranking.md](./13-search-ranking.md) | 搜索排名（BM25/RRF/LTR/融合策略） | 15+ |
| 14 | [14-fts5-practice.md](./14-fts5-practice.md) | FTS5实战（中文/性能/替代方案/排名） | 15+ |
| 15 | [15-nodejs-patterns.md](./15-nodejs-patterns.md) | Node.js高级模式（并发/错误/进程） | 18+ |

---

## 核心结论

### 无需改动的"老王的黄金"（11项）
- 7层搜索降级链、Trie拼音/首字母、错别字/同音字库150+组
- 同义词映射300+组/9大类、反重复5层状态机、推荐规则55条
- 场景库56个、知识条目1597条、LRU Cache、retry.ts、结构化日志

### P0级短板（必须立刻修的8项）
- 实体提取27个不够、FTS5已建未用、N+1查询、配置硬编码
- 假Agent循环、错误类型只有2个、AbortController不传播、重试未接入

### 新增能力（可选的12项）
- LLM查询扩展(FastGPT)、Agent真循环(Dify)、思维链持久化(Dify)
- 工具双描述(Dify)、并行搜索(Dify)、RRF排序(FastGPT)
- 断路器、限流、ASR抽象(Open-LLM-VTuber)、运行时发现
- 离线模式、插件系统
