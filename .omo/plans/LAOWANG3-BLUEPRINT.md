# 老王3.0 终极蓝图（圣经版 V4 — Agent可执行版）

> **本文是项目唯一圣经。** 所有开发、决策、排期、上线以此为准。
> 修改本文需记录决策日志（第13章）。与本文冲突的代码需标注 deviation。
>
> 版本: 4.3 | 日期: 2026-06-25 | 工具数: 33 | SKILL.md: 493行 | MCP: ~2019行 | 产品: 11655
>
> **Agent执行说明:** 本蓝图包含「任务卡片」（📋标记）。每个卡片包含：[what to do] + [files to touch] + [acceptance criteria] + [how to verify]。Agent 应严格按照卡片执行，完成后标记为 ✅。

## 0. 序言

### 0.1 我们为什么做这个

老王五金店开了十几年，店员每天要回答几百次"有没有XX"、"多少钱"、"怎么装"。回答多了，该让机器分担了。

老王3.0 是一个**AI店员助手**，不是取代店员，是帮店员更快干活、少出错、多卖货。

### 0.2 项目成功的标准

| 维度 | 上线 1 周 | 上线 1 月 | 上线 3 月 | 衡量方式 |
|------|----------|----------|----------|---------|
| 搜索准确率 | 店员说"能找到想要的" | ≥80% 搜索一次命中 | ≥90% 搜索一次命中 | usage_stats 分析 + 店员回访 |
| 店员使用率 | ≥3 人尝试使用 | ≥5 人日常使用 | ≥8 人日常使用 | usage_stats 去重 user_id |
| 响应速度 | <3s 正常返回 | <2s 正常返回 | <1s 正常返回 | benchmark.sh P50/P99 |
| 服务稳定性 | 无 P0 事故 | 无 P0, P1 <3次 | 无 P0, P1 <1次 | journalctl + health_check 历史 |
| 知识覆盖 | 102条 | ≥150条 | ≥300条 | `SELECT count(*) FROM knowledge_base` |

### 0.3 角色定义

| 角色 | 是谁 | 权限 | 决策范围 |
|------|------|------|---------|
| 项目负责人 | 用户本人（或日落后备见下文） | 所有决策 | P0/P1 优先级、上线时间、不做清单豁免 |
| Agent | 执行蓝图的AI | 执行📋任务、P2自主决策 | 不改架构、不引入新依赖、不加新功能 |
| 店员 | QQ群里的五金店员工 | 使用系统、提需求 | 不参与架构/代码决策 |
| 开发 | (人类或Agent) | 改代码、加测试 | 按任务卡片执行 |

**重要:** Agent 没有"增加新功能"的权限。任何蓝图未列的功能变更需要项目负责人明确指示。
Agent 也没有"引入新Python依赖"的权限。所有新依赖需在决策日志记录理由。

### 0.4 Agent ↔ 用户沟通通道

Agent 向用户报告或提问的渠道:
1. **优先通道:** 当前对话窗口（实时交互时）
2. **离线通道:** 写入 `/root/老王3.0/.omo/agent_questions.md`，格式如下：

```markdown
## 问题 YYYY-MM-DD HH:MM

**问题:** 一句话描述
**查过什么:**
1. 第X章 → 找到了什么, 缺什么
2. 第X章 → ...
**建议方案:** Agent 建议的选项 (A/B/C), 推荐 A
**状态:** ⏳ 等待答复
```

3. **紧急通道（服务宕机时）:** 在 terminal 直接报错 + 写紧急日志到 `journalctl`

**agent_questions.md 生命周期规则:**
- **写入方式:** 每次追加新问题，不覆盖旧问题。多 Agent 之间互不覆盖
- **答复格式:** 用户直接在文件内修改 `**状态:** ⏳ 等待答复` → `**状态:** ✅ 已答复: 选A`
- **问题关闭:** 答复后 Agent 将 `⏳` 改为 `✅`，一个月后无人引用可删除
- **读取规则:** Agent 每次开始工作前先检查此文件末尾是否有 `⏳ 等待答复` 的未解决问题

**用户无响应超时规则:**
- Agent 发出问题后等待 **24 小时**
- 24h 内无答复 → 标记任务 `[PAUSED: 等待用户决策]`
- 暂停后不阻塞其他可独立执行的任务
- 如果问题对后续关键路径是 P0/P1 阻断 → 暂停整个 Phase 并在问题文件标 `[BLOCKING: 所有P0/P1等待此答复]`

### 0.5 "项目负责人"不可用时的后备

如果用户（项目负责人）连续 48 小时无响应，Agent 的自动决策范围临时扩大到:
- P1 任务可独立决策（按蓝图已有定义执行）
- 不得上线/下线系统
- 不得引入新依赖
- 上述范围的任何决策必须在决策日志注明 `[后备决策, 项目负责人确认后需复审]`

后备规则在用户恢复响应后自动失效。

---

## 目录

[0. 序言](#0-序言)
[1. 架构总览](#1-架构总览)
[2. 核心设计原则](#2-核心设计原则)
[3. Agent执行指南（必读）](#3-agent执行指南必读)
[4. 当前状态评估](#4-当前状态评估)
[5. Phase 5: 生产加固（剩余任务）](#5-phase-5-生产加固剩余任务)
[6. Phase 6: 上线准备](#6-phase-6-上线准备)
[7. Phase 7: 运营迭代](#7-phase-7-运营迭代)
[8. 验证框架](#8-验证框架)
[9. 工作流程与规范](#9-工作流程与规范)
[10. 运维手册](#10-运维手册)
[11. 风险登记册](#11-风险登记册)
[12. 不做的](#12-不做的)
[13. 决策日志](#13-决策日志)
[14. 上线检查清单](#14-上线检查清单)

## 1. 架构总览

### 1.1 系统架构图

```
┌─────────────────────────────────────────────────────────────────────┐
│                    用户入口 (QQ/微信)                                │
└──────────────────┬──────────────────────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   OpenClaw (对话容器)                                 │
│  • 多轮对话管理  • 角色注入  • 插件热加载  • 模型路由                 │
│  配置: /root/.openclaw/openclaw.json                                 │
└──────────────────┬──────────────────────────────────────────────────┘
                   │
          ┌────────┴────────┐
          ▼                 ▼
┌──────────────────┐  ┌────────────────────────────────┐
│  SKILL.md (话术)  │  │  MCP Server (:8766)            │
│  • 工具调用决策    │  │  • 33 tools                    │
│  • 回复模板 (10套) │  │  • 7层搜索链                   │
│  • 场景感知逻辑    │  │  • 同义词/纠错/拼音             │
│  • 主动推荐触发    │  │  • 知识库/场景匹配              │
│  493行 (含模板+指令)  │  │  • 向量搜索 + 图片搜索          │
└──────────────────┘  │  • 报价/库存/位置管理             │
                       │  ~2000行 Python + FastMCP         │
                       └────────────┬───────────────────┘
                                     │
                                     ▼
                        ┌────────────────────────┐
                        │    SQLite (wujin.db)    │
                        │  • 11655 products       │
                        │  • 9 资产表 (Phase 2)   │
                        │  • 278 同义词组         │
                        │  • 102 知识库条目       │
                        │  • 209 推荐规则         │
                        │  • 103 场景             │
                        │  • 125 错别字 + 64 同音 │
                        │  • 246 产品名 + 21 品牌 │
                        │  • FTS5 + sqlite-vec    │
                        └────────────────────────┘
```

### 1.2 一次查询的数据流

```
用户: "水笼头漏水怎么办"
  │
  ├─→ [OpenClaw] 接收消息, 维护对话上下文
  │
  ├─→ [SKILL.md] Agent 分析意图 → 决定调用工具链
  │     1. search_knowledge("漏水")          → 知识库匹配
  │     2. match_scenario("水龙头漏水")      → 场景匹配
  │     3. search_products("水笼头")         → 纠错→水龙头→搜索
  │       ├─ 同义词扩展: 水龙头→水嘴→龙头
  │       ├─ 7层降级: 精准→替代→语义→同义词→分类→热门→调货
  │       └─ RRF 排序融合多路召回结果
  │
  ├─→ [MCP :8766] HTTP POST /mcp → 调用工具 → 返回JSON
  │
  └─→ [SKILL.md] Agent 格式化回复:
       「师傅, 水龙头漏水一般是垫片老化了。
        我这有 xxx 型号的垫片, 8块钱一包。
        要不要顺便带一卷生料带? 才3块钱。」
```

### 1.3 Session 管理

| 层级 | 组件 | 存储位置 | 生命周期 | 说明 |
|---|---|---|---|---|
| L1 | OpenClaw Session | 内存 (OpenClaw管理) | 用户对话期间 | 多轮上下文管理 |
| L2 | MCP 连接 | :8766 HTTP Keep-Alive | 服务运行期间 | streamable-http 长连接 |
| L3 | SQLite 连接 | 文件锁 + 连接池 | 服务运行期间 | 写操作串行化, 读可并发 |
| L4 | 长期记忆 | memories 表 | 持久化存储 | store_memory/recall_memory |

当前: OpenClaw 会话存储在内存中, 重启后丢失。由 OpenClaw 管理对话上下文，MCP 侧通过 session ID 跟踪。

### 1.4 性能目标

| 指标 | 目标 | 当前基线 | 测量方法 |
|---|---|---|---|
| P50 搜索延迟 | <500ms | ~200ms | search_products 空跑100次 |
| P99 搜索延迟 | <2s | ~800ms | 含向量搜索的复杂查询 |
| 知识库查询 | <200ms | ~50ms | FTS5 全文检索 |
| 场景匹配 | <300ms | ~100ms | 关键词扫描 103 场景 |
| 报价计算 | <100ms | ~30ms | 单个产品报价 |
| 图片搜索 | <1s | ~400ms | 分词+向量搜索 |
| 系统启动 | <5s | ~3s | db_warmup + 模型加载 |
| 内存占用 | <500MB | ~368MB | systemctl status 查看 |
| DB 文件大小 | <200MB | ~17MB | ls -lh wujin.db |
| 可用性 | 99.9% | 99.5% | systemd 健康检查 |

### 1.5 组件依赖列表

| 组件 | 依赖 | 版本要求 | 用途 |
|---|---|---|---|
| Python | 解释器 | >=3.10 | 运行时 |
| FastMCP | PyPI | >=3.0 | MCP 框架 |
| SQLite3 | 内置 | >=3.9.0, 需 FTS5 编译支持 | 数据库 (FTS5 自 3.9.0 起内置) |
| sqlite-vec | PyPI | >=0.1.0 | 向量搜索 |
| fastembed | PyPI | >=0.6.0 | 文本嵌入 (bge-small-zh) |
| jieba | PyPI | >=0.42 | 中文分词 |
| pypinyin | PyPI | >=0.49 | 拼音转换 |
| ~~numpy~~(已移除) | -- | -- | 已移除(节省60MB内存), 禁止重新引入 |
| OpenClaw | 外部服务 | >=3.5.0 | 对话容器 |
| systemd | 系统服务 | >=249 | 进程管理 |

### 1.6 数据库模型

`wujin.db` 包含 26 张表, 分 5 类:

**产品数据 (核心):**
| 表名 | 行数 | 用途 |
|------|------|------|
| products | 11655 | 产品主表 (name, spec, cost_price, sell_price, unit, category, location) |
| product_names | 全部 | 产品名分词索引 |
| brands | ~100 | 品牌表 |
| products_fts | 11655 | FTS5 全文索引 (自动维护) |
| products_vec | ~5200 | sqlite-vec 向量索引 (45% 覆盖率, G4) |

**纠错/同义词 (搜索预处理):**
| 表名 | 行数 (DB only) | 行数 (含硬编码) | 用途 |
|------|---------------|----------------|------|
| typo_mappings | 125 | 227 | 错别字映射 (已加载到内存) |
| homophone_mappings | 64 | 104 | 同音字映射 (已加载到内存) |
| pinyin_mappings | 45 | 84 | 拼音映射 (已加载到内存) |
| synonym_groups | 278 | 278 | 标准词→相关词 |

**知识/场景:**
| 表名 | 行数 | 用途 |
|------|------|------|
| knowledge_base | 102 | 知识条目 (title, content, keywords, category) |
| knowledge_base_fts | 102 | 知识库 FTS5 索引 (无自动更新触发器, G11) |
| intent_scenarios | 103 | 场景模式 (装修/维修/改装) |
| recommendation_rules | 209 | 连带推荐规则 |

**系统/记忆:**
| 表名 | 行数 | 用途 |
|------|------|------|
| memories | 4 | 长期记忆 (store_memory/recall_memory) |

**运行时索引 (自动创建, 无需手动管理):**
`products_fts_config`, `products_fts_data`, `products_fts_docsize`, `products_fts_idx`,
`knowledge_base_fts_config`, `knowledge_base_fts_data`, `knowledge_base_fts_docsize`, `knowledge_base_fts_idx`,
`products_vec_chunks`, `products_vec_rowids`, `products_vec_chunks00`, `products_vec_rowids00`

> **注意:** 全文说的"9 资产表"指 Phase 2 从 TS 数据源迁移的 9 张核心表 (products, product_names, brands, knowledge_base, intent_scenarios, recommendation_rules, typo_mappings, homophone_mappings, pinyin_mappings)。其他表为运行时自动创建或功能增强表。

### 1.7 工具清单 (33个)

| 类别 | 工具名 | 用途 | 前端调用 |
|------|--------|------|---------|
| **搜索** | `search_products` | 7层降级产品搜索 (核心) | SKILL.md |
| | `never_say_no` | 永不拒客，7层兜底 | SKILL.md |
| | `semantic_search` | 语义搜索 (自然语言) | SKILL.md |
| | `search_by_image` | 图片描述搜索 (Agent 先用多模态模型理解图片) | SKILL.md |
| | `search_knowledge` | 知识库 FTS5 查询 | SKILL.md |
| | `match_scenario` | 场景意图匹配 | SKILL.md |
| | `get_product_by_name` | 产品名精确搜索 (含同义词) | SKILL.md |
| | `query_product` | 条码精确/模糊搜索 | 条码查询 |
| | `classify_category` | 关键词所属分类判断 | 分类定位 |
| | `get_category_products` | 按分类列出全部产品 | 分类浏览 |
| | `get_brand_products` | 按品牌列出产品 | 品牌查询 |
| | `get_price_range` | 按价格区间搜索 | 价格查询 |
| **报价** | `calculate_price` | 单个产品快速报价 | 报价计算 |
| | `batch_price` | 多产品批量报价 | 批量报价 |
| | `format_quote` | 格式化打印报价单 | 报价打印 |
| **库存** | `check_stock` | 库存查询 (含替代推荐) | 库存查询 |
| | `low_stock_alert` | 低库存预警列表 | 库存预警 |
| | `get_stock_summary` | 仓库库存汇总统计 | 库存汇总 |
| **位置** | `get_product_location` | 查询产品在店内的位置 | 找货 |
| | `update_location` | 更新产品库位 (A-1-2-3格式) | 上架 |
| | `nearby_stock` | 同一区域附近产品 | 顺路拿货 |
| | `get_nearby_products` | 同类/同名附近产品推荐 | 替代推荐 |
| **规格/知识** | `get_spec_synonyms` | 规格别名查询 (4分→DN15) | 规格转换 |
| | `explain_spec` | 规格含义通俗解释 | 规格科普 |
| | `get_installation_tips` | 安装技巧查询 | 安装指导 |
| **推荐** | `get_alternative` | 同类产品替代推荐 | 替代推荐 |
| | `get_cross_sell` | 连带销售推荐 (知识库规则) | 连带推荐 |
| **记忆** | `store_memory` | 存储长期记忆 | 内部工具 |
| | `recall_memory` | 按 key 召回记忆 | 内部工具 |
| | `forget_memory` | 删除指定记忆 | 内部工具 |
| | `list_memories` | 列出全部记忆 (支持模式过滤) | 内部工具 |
| **系统** | `health_check` | 服务器健康状态 (DB/内存/向量索引) | 健康检查 |
| | `search_status` | 向量索引状态报告 | 诊断 |

## 2. 核心设计原则

### 2.1 原则一：不要做清单优先遵守

第12章「不做的」清单具有最高优先级。在开始任何新功能之前，
先检查是否在「不做的」清单中。如果在，除非有明确商业论证，
否则拒绝开发。

**执行方式:** 代码审查时检查第12章。PR 描述需声明「不在不做清单」。

### 2.2 原则二：简单够用（五金店哲学）

| 场景 | ✅ 正确做法 | ❌ 错误做法 |
|---|---|---|
| 搜索 | 7层降级 + RRF 融合 | Elasticsearch 集群 / Milvus 向量库 |
| 数据库 | SQLite + FTS5 + sqlite-vec | PostgreSQL + pgvector / MongoDB |
| 部署 | systemd + 系统级pip (单服务服务器无需venv) | Docker / k8s / 容器编排 |
| 前端 | QQ/微信消息 | 自建 Web App / 小程序 |
| 配置 | 硬编码常量 (mcp_server.py), 无systemd env (DB_PATH 由代码自动计算) | YAML / TOML / 配置中心 |
| 监控 | 日志 + 健康检查脚本 | Prometheus + Grafana / APM |
| 缓存 | SQLite 内存缓存 | Redis / Memcached |
| 消息队列 | 无 (同步请求) | RabbitMQ / Kafka / Celery |
| 搜索纠错 | jieba + 三表映射(typo/homophone/pinyin) | ML 模型 / LLM |


**五金店哲学的本质:** 五金店不需要 ERP 系统, 需要一个聪明的小本本。SQLite 就是这个聪明的小本本。

### 2.3 原则三：单一责任

| 组件 | 职责 | 不应做 |
|---|---|---|
| MCP Server | 数据 + 搜索 + 知识 + 工具提供 | 对话管理、话术生成 |
| SKILL.md | Agent 话术 + 工具调用逻辑 | 数据查询、算法实现 |
| OpenClaw | 容器 + 模型路由 + 会话管理 | 业务逻辑、知识存储 |
| SQLite | 持久化存储 + 全文检索 + 向量搜索 | 业务逻辑、编排 |
| 6个TS文件 (已迁移到 SQLite 并删除) | 原始数据源 (Phase 2 已迁移, 数据在 SQLite 中) | 非数据源的代码逻辑 |

**执行:** 每个 PR 修改只触及一个组件。跨组件修改需架构审查。

### 2.4 原则四：搜索链不可破

两条搜索链（`search_products` + `never_say_no` + `quick_pricing`）是项目核心资产。搜索是**顺序降级**（先命中先返回），无 RRF 融合（向量搜索已移除）。

**预处理链（所有搜索共享）:**

```
  用户输入 → typo(精确→子串) → homophone → pinyin(全拼→模糊编辑距离) → [_correct_search_query]
```

**`_search_single` 内部 9 层降级链（`search_products`、`never_say_no`、`quick_pricing` 内部搜索共用）:**

```
Layer 0: LLM Rewrite —— _llm_rewrite，调用 Siliconflow DeepSeek V4 Flash
  verdict:"none" → 直接返回空（砍掉库中不存在词）
  verdict:"has" → rewrite 标准词，递归 _search_single
  3 秒超时兜底 | LRU 缓存 1000 条 | 失败降级到 Layer 1
Layer 1: name=? 或 barcode=? 精确匹配 (COLLATE NOCASE)
Layer 2: LIKE '%keyword%' 模糊匹配 (name, spec, barcode)
Layer 3: Colloquial 展开 —— SYNONYM_EXPANSIONS 多值合并 (支持 a|b 语法)
Layer 4: Jieba 分词 token AND + 复合匹配
Layer 5: Jieba 分词短语匹配 (jieba_tokens 字段)
Layer 6: 拼音全拼 (pinyin FULL search)
Layer 7: 拼音首字母 (pinyin INITIALS search) —— 仅 ASCII, 前缀/精确匹配
Layer 8: 分类检索 (category LIKE)
Layer 9: Jieba 分词 token-level LIKE (name, spec, description)

never_say_no (工具) — 永不返回空, 顺序降级, 第7层必出结果:
  Layer 1: name=? 或 barcode=? 精确匹配
  Layer 2: LIKE '%keyword%' 替代搜索 (name, spec, description)
  Layer 3: FTS5 全文检索
  Layer 4: 同义词扩展搜索 (SYNONYM_MAP 关联产品) —— 调用 _search_single
  Layer 5: 分类推荐 (同 category 热门品)
  Layer 6: 热门商品 (销量排序)
  Layer 7: 调货预测 (可订货 / 可调货品)

quick_pricing (工具) — 批量报价，底层 = _search_single + _qp_score 打分过滤（门槛50分）：
  解析输入 → typo纠正 → _search_single(9层) → 候选集 → Jaccard/拼音/库存打分 → 最佳匹配
```

> 详细搜索优化说明见 `.omo/handoffs/search-optimization-handoff.md`

**保护规则:**
- 新增搜索层必须加到链尾, 权重(如果有)从最低起
- 修改任何层的搜索逻辑需回归测试: `python3 /root/老王3.0/scripts/qa_runner.py` (15条测试覆盖搜索/知识/场景三类); 搜索修改还需 `python3 /root/老王3.0/scripts/qa_search_edge.py` (20条边界用例)
- `never_say_no` 永不返回空 — 第 7 层保证永远有结果
- `search_products` 不保证一定有结果（全部降级完仍无匹配则返回空列表）

### 2.5 原则五：黄金资产优先于算法

6 个 TypeScript 数据文件是项目的黄金资产，Phase 2 已通过 `migrate_assets.py` 迁移到 SQLite，源文件已删除。数据在 SQLite 中受数据库备份保护。

**原始黄金资产清单（数据已全部在 SQLite 中）:**

| 文件 (已删除) | 数据去向 (SQLite 表) | 记录数 | 用途 | 优先级 |
|---|---|---|---|---|
| synonyms.ts | synonym_groups | 278 同义词组 | 查询扩展 | P0 |
| search-correction.ts | typo_mappings + homophone_mappings + pinyin_mappings | 125+64+45 | 输入纠错 | P0 |
| knowledge-data.ts | knowledge_base + knowledge_base_fts | 102 条问答 | 知识库 | P1 |
| rules-data.ts | recommendation_rules | 209 条推荐规则 | 交叉销售 | P1 |
| scenario-data.ts | intent_scenarios | 103 个场景 | 意图匹配 | P1 |
| entities.ts | product_names + brands | 246+21 | 实体识别 | P2 |

**保护规则:**
- 迁移脚本 migrate_assets.py 必须保持可复现
- 每次修改 TS 源文件后必须重新运行迁移脚本
- 数据库备份包含完整资产数据

### 2.6 原则六：Talk is cheap, show me the log

所有问题以日志为第一证据源。

```bash
# 关键日志命令
journalctl -u laowang3-mcp.service --no-pager -n 100   # 服务日志
journalctl -u laowang3-mcp.service -f                   # 实时跟踪
journalctl -u laowang3-mcp.service --since '5 min ago'  # 最近5分钟
journalctl -u laowang3-mcp.service -p err --no-pager    # 只看错误
ls -lh /root/.openclaw/workspace/laowang3/data/wujin.db # 数据库大小
systemctl status laowang3-mcp.service --no-pager        # 服务状态
```

日志格式标准: `[timestamp] [LEVEL] [module] message`
启动日志: 显示各表加载条数，启动耗时。

### 2.7 原则七：失败透明

- 搜索永不抛异常 → 返回空结果 + 说明
- 工具调用失败 → 返回 _err() 结构化错误
- 数据库连接失败 → 重试 3 次后返回降级结果
- 向量搜索不可用 → 自动降级到关键词搜索
- 所有错误记录到 stderr, 由 systemd 捕获
- 健康检查端返回完整状态: db_size, record_count, uptime, tools_count

## 3. Agent执行指南（必读）

> 本章告诉任何 Agent 如何利用本蓝图自主工作。**每次开始工作前先读本章。**

### 3.1 工作流程

```
读到蓝图 → 找到最高优未完成任务 → 执行（代码/测试/验证） → 标记完成 → 汇报结果
```

**严格遵守以下步骤:**

1. **读蓝图** — 先读第3章（本章）了解工作方式，再读第5章找到下一个任务
2. **选任务** — 选择优先级最高的未完成任务（P0 > P1 > P2，按 ID 顺序）
3. **读任务卡片** — 每个 📋 任务卡片包含: 做什么、改什么文件、验收标准、怎么测
4. **执行** — 改代码前先读相关文件理解现状，写入前先读旧代码
5. **自验证** — 每步执行后运行相关测试，确保不破坏现有功能
6. **标记完成** — 将验收标准中的 `- [ ]` 逐项改为 `- [x]`，并在任务卡片末尾添加 `✅ 完成时间: YYYY-MM-DD HH:MM`。如果验收标准有未通过的，标记 `- [x] 跳过: 原因`
7. **汇报** — 所有任务完成后，按 `[TASK-ID] 完成: 做了什么 → 结果 → 影响` 格式写入决策日志 (第13章)。不需要口头汇报

### 3.2 重要规则

| # | 规则 | 说明 |
|---|------|------|
| 1 | **不要做清单优先** | 任何新功能先翻第12章「不做的」，在里面就不做 |
| 2 | **简单够用** | 最简单的方案 > 最时髦的方案。SQLite > PG, systemd > Docker |
| 3 | **不改文件不改的** | 任务卡片说改什么就改什么，不要顺手修别的 |
| 4 | **先读后写** | 改代码前先搜索关键函数，读相关上下文（不是全文通读）。新增函数前看完整文件确认插入位置 |
| 5 | **加测试** | 每个代码改动必须加/更新对应的测试 |
| 6 | **跑全部测试** | 提交前跑 qa_runner.py 全部15条，不能有 FAIL |
| 7 | **重启验证** | 改MCP Server代码后必须 `systemctl restart laowang3-mcp` + 跑测试 |
| 8 | **日志说话** | 出问题先看 `journalctl -u laowang3-mcp -n 50` |
| 9 | **不留半截** | 如果一个任务开始但无法完成，标记 `[BLOCKED]` 并写明原因和卡住什么 |
| 10 | **有上限的自助** | 先自己查蓝图（第12章不做的、第13章决策日志、第11章风险登记册）。"一轮"= 完整搜索一次相关蓝图章节 + 读一个相关文件。查三轮（约5-10分钟）还找不到答案时，必须问用户，不能闷头做决定。提问格式见第0章0.4 |
| 11 | **冲突裁决** | 两个任务改同一文件时：高优先级先执行；同级按 ID 顺序（TASK-5.2 先于 TASK-5.4）。后执行者需先 git commit + rebase 再改 |
| 12 | **Phase完成标准** | Phase 标记 ✅ 的条件: (a) 所有 P0/P1 📋 标记完成; (b) QA 15/15 通过; (c) 无未修复的回归; (d) Phase header 不写"待实现"未完工项。P2 未完成不影响 Phase 关闭 |
| 13 | **git 工作流** | 每个任务完成后: `git add <改动文件> && git commit -m "[TASK-ID] 简短描述"`。注意: 系统存在两个 git 仓库 — 项目脚本在 `/root/老王3.0/` (git), MCP Server 代码在 `/root/.openclaw/workspace/laowang3/` (git)。改脚本用 `/root/老王3.0/` 的 git, 改 `mcp_server.py` 用 `/root/.openclaw/workspace/laowang3/` 的 git。不要在 mcp_server.py 正在运行且被 systemd 管理时 git stash 或 checkout — 不影响运行的 py 文件 |
| 14 | **预检检查** | 开始任何任务前: (1) `systemctl is-active laowang3-mcp.service` (2) `ss -tlnp | grep 8766` (3) `sqlite3 wujin.db \"PRAGMA integrity_check\"` (4) `df -h / | tail -1 | awk '{print \$5}'` 确认 <90%。任一项失败必须先修复再开始 |
| 15 | **不可在运行时做的事** | (a) 不要在 mcp_server.py 正在运行且被 systemd 管理时 `git stash`、`git checkout` 或 `git reset` — 这些操作不影响已在内存中的 .py 文件, 但重启后出问题。如需要切换分支: 先停服务。 (b) 不要在服务运行时 `DROP TABLE` 或 `DELETE FROM` 核心表 — 先备份再操作。 (c) 不要在生产目录直接 `pip install` — 用 `pip3 install --user` 或确认不影响运行 |

### 3.3 优先级定义

| 级别 | 含义 | 谁决定 | 响应时间 |
|------|------|--------|---------|
| P0 | **阻断** — 系统不能用、核心流程断裂、数据丢失风险 | 项目负责人 | 立即修复，<1h |
| P1 | **重要** — 上线前必须完成，但不影响开发现阶段 | 项目负责人 | 上线前修完 |
| P2 | **锦上添花** — 上线后迭代做，有更好没有也不影响 | Agent自主判断 | 不限 |

**优先级决定因素:** 影响范围 × 用户感知 × 修复成本。
- 影响范围大（全店不能用）→ 自动 P0
- 用户能感知到异常 → P0/P1
- 修复成本高但影响小 → 降级到 P2

### 3.4 任务卡片格式

```
📋 TASK-ID: 任务名称
    优先级: P0/P1/P2 | 预估: Nh | 依赖: TASK-ID (可选, 无则省略)
    做什么: 简要描述
    改什么: [文件路径列表] (可选: 纯操作类任务可省略)
    前置条件: 执行前需满足的条件 (可选, 无则省略)
    验收标准: 可检查的完成条件
    失败处理: 出错时的应对步骤 (可选, 默认: 修复后重试)
    怎么测: 验证命令 (可选, 但建议提供)
    回退: 撤销该任务的方法 (可选, 默认: git revert)
```

**依赖说明:** 如果本任务的依赖未完成，必须等依赖完成后才能开始。
依赖可能涉及同一文件（不能并行修改）或逻辑前提（如 benchmark.sh 未创建时不能跑）。

### 3.5 文件坐标速查

| 文件 | 用途 | 位置 | 运行时依赖 |
|------|------|------|-----------|
| MCP Server主程序 | 33个工具、7层搜索、纠错/同义词 | `/root/.openclaw/workspace/laowang3/src/mcp_server.py` | systemd |
| Skill指令 | Agent话术、回复模板、场景策略 | `/root/.openclaw/plugin-skills/laowang3-hardware/SKILL.md` | OpenClaw (热加载) |
| 数据库 | 11655产品、9资产表、FTS5索引 | `/root/.openclaw/workspace/laowang3/data/wujin.db` | MCP Server |
| QA测试集 | 15条离线测试用例 | `/root/老王3.0/data/qa_testset.json` | 无 (静态文件) |
| QA运行器 | 自动测试MCP工具 | `/root/老王3.0/scripts/qa_runner.py` | 需要 MCP Server 在 8766 运行中 |
| QA Edge测试集 | 20条搜索边界用例 | `/root/老王3.0/data/qa_testset_search_edge.json` | 无 (静态文件) |
| QA Edge运行器 | 自动测试边界搜索用例 | `/root/老王3.0/scripts/qa_search_edge.py` | 需要 MCP Server 在 8766 运行中 |
| 搜索优化交接 | 搜索优化阶段成果与余留问题 | `/root/老王3.0/.omo/handoffs/search-optimization-handoff.md` | 无 (静态文档) |
| 备份脚本 | 每日3am备份，保留14天 | `/root/老王3.0/scripts/backup_db.sh` | 无 (无锁备份) |
| 健康检查 | 进程/端口/DB/内存检测 | `/root/老王3.0/scripts/health_check.sh` | 无 (独立检测) |
| 蓝图 | 本文档 | `/root/老王3.0/.omo/plans/LAOWANG3-BLUEPRINT.md` | 无 (静态文件) |
| 迁移脚本 | TS数据→SQLite | `/root/.openclaw/workspace/laowang3/scripts/migrate_assets.py` | 无 (独立运行) |
| OpenClaw配置 | QQ/微信/MCP通道配置 | `/root/.openclaw/openclaw.json` | OpenClaw |
| validate_skill.py | SKILL.md 格式校验 | `/root/老王3.0/scripts/validate_skill.py` | 需要 MCP Server 8766 (调用 tools/list) |
| benchmark.sh | 性能基线测试 | `/root/老王3.0/scripts/benchmark.sh` | 需要 MCP Server 8766 |
| cost_tracker.sh | LLM 费用统计 | `/root/老王3.0/scripts/cost_tracker.sh` | 无 (SQLite 直接查询) |

### 3.6 错误处理

| 症状 | 检查 | 修复 |
|------|------|------|
| MCP Server不启动 | `journalctl -u laowang3-mcp -n 30` | 查Python语法错误，修复后 `systemctl restart` |
| QA测试FAIL | 看具体错误 — timeout/parse error→修代码；wrong count→查数据是否变了；expected_tool不对→查意图匹配逻辑 | 先确认是自己代码导致的故障还是已有问题。自己导致的修代码；已有问题但被测试覆盖不全→更新测试集。不要改测试去适配错的代码 |
| 数据库问题 | `sqlite3 wujin.db "PRAGMA integrity_check"` | 从备份恢复 (先停服务, 见10.4) |
| 测试连不上MCP | `ss -tlnp | grep 8766` | 确认服务运行中 |
| 任务卡住 — 蓝图未覆盖 | 检查日志 + 翻第12章不做的 + 第13章决策日志 | 按有上限的自助规则: 查三轮还不行→问用户 |
| 任务卡住 — 依赖未完成 | `git log --oneline` 看依赖任务是否已提交 | 先完成依赖任务, 不能跳过 |
| 工具数与蓝图不一致 | `curl POST /mcp tools/list` 对比第1章架构图 | 更新第1章和第4章的数字 |
| 重启服务后启动失败 | `journalctl -u laowang3-mcp -n 20` | Python语法错误→修复后重启; 端口冲突→停冲突进程; 库缺失→pip install |
| git 提交失败 | `git config --list` 检查 user.name/user.email | `git config user.name "Agent" && git config user.email "agent@laowang3"` |
| 代码改动后测试失败 | 检查是否是自己的改动导致的 | 未提交: `git checkout -- <修改的文件>` 回退; 已提交: `git revert HEAD --no-edit` 回退后重做。注意文件所属仓库: mcp_server.py 在 `/root/.openclaw/workspace/laowang3/`, 脚本在 `/root/老王3.0/` |

## 4. 当前状态评估

### 4.1 Phase 完成情况

| Phase | 状态 | 完成日期 | 关键成果 |
|---|---|---|---|
| Phase 1: 基础架构 | ✅ 完成 | 2026-06-25 | MCP Server 33 tools, systemd, streamable-http:8766 |
| Phase 2: 数据迁移 | ✅ 完成 | 2026-06-25 | 9表 + 全部资产数据, DB 清理 |
| Phase 3: 场景/知识 | ✅ 完成 | 2026-06-25 | SKILL.md 493行, 10回复模板, 场景感知 |
| Phase 4: (已合并到 Phase 2) | ⏭ 跳过 | 2026-06-25 | 工作内容已包含在 Phase 2 中, 不独立存在 |
| Phase 5: 生产加固 | ✅ 完成 | 2026-06-25 | 13/13项已完成，QA 15/15通过，工具数33 |
| Phase 6: 上线准备 | 📋 待开始 | -- | 需Phase 5全部完成后启动 |
| Phase 7: 运营迭代 | 🔄 持续 | -- | 上线后开始 |

### 4.2 组件状态

| 组件 | 成熟度 | 行数 | 测试覆盖 | 说明 |
|---|---|---|---|---|
| mcp_server.py | 🟢 生产级 | ~2000 | 15/15 QA + 20/20 Edge | 33 tools, 8层搜索(+LLM改写层), RRF, 向量搜索, 全部P0/P1已修复 |
| SKILL.md | 🟡 稳定 | 493 | 无 | 含10套回复模板+工具调用指令 |
| wujin.db | 🟢 生产级 | ~17MB | 15/15 QA | 11655 products, FTS5, sqlite-vec, 9资产表 |
| openclaw.json | 🟢 生产级 | -- | 已配置 | streamable-http:8766, QQ appId配置 |
| systemd 服务 | 🟢 生产级 | -- | 已验证 | 开机自启 + 自动重启 |
| health_check.sh | 🟢 生产级 | 35行 | 已增强 | 进程/端口/DB/内存全面检测 |
| backup_db.sh | 🟢 新建 | 5行 | 已验证 | 每日凌晨3点, 保留14天 |
| qa_runner.py | 🟢 新建 | 120行 | 15/15 | 离线QA测试, session-based MCP调用 |
| qa_testset.json | 🟢 新建 | 90行 | 15/15 | 15用例覆盖搜索/知识/场景 |
| 迁移脚本 | 🟢 生产级 | -- | -- | 可复现 |
| 日志聚合 | 🟢 已配置 | -- | systemd journald | SystemMaxUse=500M, 30天轮转 |
| 磁盘监控 | 🟡 稳定 | 84% (4.9GB) | -- | 已清理npm/pip/playwright缓存 |
| 备份验证 | 🟢 已验证 | 17MB | 首次备份完成 | crontab: 0 3 * * * |

### 4.3 遗留差距

| ID | 差距 | 影响 | 优先级 | 状态 |
|---|---|---|---|---|
| G1 | QQ 通道未端到端验证 | QQ消息无响应 | P0 | 📋 TASK-6.1 灰度阶段人工验证 |
| G2 | products.spec 100%空 | 同名不同规格无法区分 | P1 | 需人工录入规格数据 (非代码任务) |
| G3 | products.location 99.9%空 | 无法告诉店员在哪取货 | P1 | 需人工录入库位数据 (非代码任务) |
| G4 | vec0 向量索引覆盖率不足 (45%) | 5196/11655 产品有向量, 部分因 TEXT(32768) 转为 BLOB 而索引失败。当前向量搜索可用但覆盖不全 | P1 | 重建向量索引覆盖全部产品 (已从 P2 提升, 因影响语义搜索质量) |
| G14 | LLM API 依赖 | Siliconflow API 不可用则搜索降级; 有费用 | P1 | 3s 超时 + LRU 缓存 + 失败自动降级 |
| G15 | QA edge 未合并到主流程 | 20条 edge case 需独立运行, 不随 qa_runner.py | P2 | 合并到主 qa_runner.py 或只在改搜索时运行 |
| G5 | 无使用量统计 | 不知谁在用, 无法衡量效果 | P1 | ✅ 已实现: usage_stats 表 + _record_usage |
| G6 | 无 API 限流 | 恶意请求可打垮服务 | P2 | ✅ 已实现: RateLimiter 60次/分钟 |
| G7 | 无 LLM 成本跟踪 | 不知花了多少钱 | P2 | ✅ 已实现: scripts/cost_tracker.sh |
| G8 | SKILL.md 无自动校验 | Agent 输出无效JSON不被发现 | P1 | ✅ 已实现: scripts/validate_skill.py |
| G9 | 无性能基准 | 无法感知性能退化 | P2 | ✅ 已实现: scripts/benchmark.sh |
| G10 | synonym_groups 未用于搜索 | 同义词关系未被充分利用 | P2 | 未来迭代 |
| G11 | knowledge_base_fts 无触发器 | 知识更新后 FTS 索引不自动更新 | P2 | 未来迭代 |
| G12 | QA 测试覆盖不足 (3/33工具) | 30个工具无回归保护: never_say_no, calculate_price, check_stock 等 | P2 | 需补充 quote/inventory/image 类测试, 见9.3节 |

**特别说明:** G2/G3 需要业务人员手动录入数据（仓库实地盘点规格和库位），不是代码能解决的。G4 需要清理重复向量后重建索引。

## 5. Phase 5: 生产加固（剩余任务）

**目标:** 所有P0/P1任务完成，达到生产就绪状态
**Phase完成标准:** (a) 所有 P0/P1 📋 标记 ☑; (b) QA 15/15 通过 (仅覆盖3/33工具, 见G12); (c) 无未修复回归 (只保证搜索/知识/场景三类不被测坏); (d) 第4章遗留差距无代码可解的 P0/P1 未关联任务 (G2/G3 需人工数据录入, 不阻断 Phase 关闭)
**Phase 执行前预检 (先完成再开始任何任务):**
```bash
# 1. 服务运行正常
systemctl is-active laowang3-mcp.service || { echo "服务未运行, 先启动"; exit 1; }
# 2. 端口监听正常
ss -tlnp | grep -q 8766 || { echo "端口8766未监听"; exit 1; }
# 3. 数据库完整
sqlite3 /root/.openclaw/workspace/laowang3/data/wujin.db "PRAGMA integrity_check" | grep -q ok || { echo "数据库损坏, 从备份恢复"; exit 1; }
# 4. 磁盘充足
DISK=$(df / | tail -1 | awk '{print $5}' | sed 's/%//'); [ "$DISK" -lt 90 ] || { echo "磁盘使用率 ${DISK}% > 90%, 先清理"; exit 1; }
# 5. QA基线通过
python3 /root/老王3.0/scripts/qa_runner.py || { echo "QA基线失败, 先修复"; exit 1; }
echo "预检通过, 可以开始 Phase 5"
```
**完成进度:** ✅ 13/13项全部完成 🎉

### ✅ 已完成的Phase 5项

| 项 | 文件 | 完成日期 | 备注 |
|---|------|---------|------|
| 日志聚合 | journald.conf | 2026-06-25 | SystemMaxUse=500M, 30天轮转 |
| 数据库备份 | `scripts/backup_db.sh` | 2026-06-25 | crontab每日3am, 保留14天 |
| 离线QA测试集 | `data/qa_testset.json` + `scripts/qa_runner.py` | 2026-06-25 | 15用例, 15/15通过 |
| 监控增强-健康检查 | `scripts/health_check.sh` | 2026-06-25 | 进程/端口/DB/内存4项 |
| MCP Server P0/P1修复 | mcp_server.py | 2026-06-25 | 监视器/同义词/音频/import/日志 |
| DB纠错加载 | mcp_server.py | 2026-06-25 | 从SQLite加载到内存 |
| 磁盘清理 | -- | 2026-06-25 | 90%→84%, 4.9GB空闲 |
| 蓝图V4更新 | 本文档 | 2026-06-25 | Agent可执行版 |
| QA增强 expected_tool校验 | `scripts/qa_runner.py` | 2026-06-25 | TOOL_NAMES字典校验 |
| 1.7工具名7项对齐代码 | 本文档1.7节 + mcp_server.py | 2026-06-25 | query_product/batch_price/low_stock_alert等 |
| SKILL.md修复 | plugin-skills/laowang3-hardware/SKILL.md | 2026-06-25 | JSON注释块+模板数/推荐规则数修正 |
| **搜索优化全面升级** | mcp_server.py, `data/qa_testset_search_edge.json`, `scripts/qa_search_edge.py`, `.omo/handoffs/search-optimization-handoff.md` | 2026-06-25 | LLM查询改写层(Siliconflow V4 Flash)+initials前缀匹配修复+俗语多值合并+20条edge case测试集; 见 handoff 文档 |
| 使用量统计 | `mcp_server.py` | 2026-06-25 | usage_stats表 + inspect自动记录 |
| API限流 | `mcp_server.py` | 2026-06-25 | RateLimiter 60次/分钟, health_check白名单 |
| SKILL.md校验脚本 | `scripts/validate_skill.py` | 2026-06-25 | Markdown表格提取+JSON校验+模板计数 |
| LLM成本跟踪 | `scripts/cost_tracker.sh` | 2026-06-25 | journalctl提取token, --since参数 |
| 性能基准脚本 | `scripts/benchmark.sh` | 2026-06-25 | 5词×20次, DB大小, 内存RSS |

---

### ✅ TASK-5.2: 使用量统计 (P1, 2h) — ✅ 2026-06-25 完成

**做什么:**
在 MCP Server 中添加轻量使用统计，记录每次工具调用的工具名、耗时、关键词、结果数。

**改什么:**
- `/root/.openclaw/workspace/laowang3/src/mcp_server.py`

**具体操作:**
1. 在 `db_warmup()` 中添加建表: `usage_stats(id, tool_name, timestamp, latency_ms, success, keyword, result_count)`, 加 `idx_usage_tool` 和 `idx_usage_time` 索引, 使用 `CREATE TABLE IF NOT EXISTS`
2. `_ok()` 和 `_err()` 当前都没有 `tool_name` 参数, 调用者也不传。方案: 在 `_ok()` 和 `_err()` 内通过 `inspect.currentframe().f_back.f_code.co_name` 自动获取调用者（即工具函数名），无需改调用方。加 `import inspect`（mcp_server.py 顶部已有 `from typing import Any`，在附近加 `import inspect`）。注意:
   - `_ok()` 所有调用方即工具函数自身（33个工具函数均直接调 `_ok()`），`inspect` 方案 100% 可靠
   - `_err()` 可能被 helper 函数间接调用（`_err_not_found` → `_err`）。此时 `f_back` 指向 `_err_not_found` 而非实际工具。处理方案: 在 `_err()` 内，若 `f_back` 的函数名以 `_err_` 开头，则继续 `f_back.f_back` 取实际工具名。代码:
     ```python
     caller = inspect.currentframe().f_back
     name = caller.f_code.co_name
     if name.startswith('_err_'):
         name = caller.f_back.f_code.co_name  # 跳过 error helper
     ```
3. 可选的更精确方案: 创建 `@_monitor(tool_name="xxx")` 装饰器, 每个工具函数顶部加一行装饰。但此方案改动面大, 推荐方案 2
4. 使用 `threading.Thread(target=_write_usage_log, args=(conn, tool_name, latency, success, keyword, result_count), daemon=True)` 异步写入，不影响响应时间。`_write_usage_log` 函数使用独立 SQLite 连接写库。
   - `keyword`: 优先从 `extra.get('keyword')` 取; 若为 None 则从 `extra.get('corrected_keyword')` 取; 仍为 None 则置 `''`（空字符串）。注意: 只有 `search_products` 和 `semantic_search` 传递 `keyword=kw`, 其他工具传 None 是正常的
   - `result_count`: 优先从 `extra.get('total')` 取; 若不存在则检查 `data` 类型: 如果是 list 取 `len(data)`; 如果是 dict 尝试取 `len(data.get('products', []))` 或 `len(data.get('results', []))` 或 `len(data.get('data', []))`; 以上均无则置 0
   - `success`: 记录调用是否成功。`_ok()` 内固定为 1; **扩展 `_err()` 也记录 usage_stats, 其中 success=0**
5. 扩展 `_err()` 函数: 加相同逻辑写入 usage_stats（tool_name 取调用者函数名, 注意上述 `_err_` 前缀处理; success=0, keyword='', result_count=0）。使用同一个 `_write_usage_log` 函数
6. 不要阻塞主流程，写失败不影响业务
7. **关键: 修改代码后必须重启服务:** `systemctl restart laowang3-mcp.service`

**验收标准:**
- [x] 数据库启动后 `SELECT count(*) FROM usage_stats` 返回 `0`
- [x] 调用任意工具后，`usage_stats` 表新增一行
- [x] `latency_ms` 字段值与实际响应时间匹配
- [x] `success=0` 在工具返回 `_err()` 时正确记录
- [x] 写失败（DB锁等）不抛出异常

**失败处理:** `_write_usage_log` 线程内异常不抛出到主流程，仅 logger.error 记录。建表失败则记录日志后跳过（不阻断启动）。
**回退:** `git -C /root/.openclaw/workspace/laowang3 revert HEAD --no-edit` 撤销对 mcp_server.py 的修改；`DROP TABLE IF EXISTS usage_stats` 清理数据库。

**怎么测:**
```
# 1. 重启服务使建表和修改生效
systemctl restart laowang3-mcp.service
for i in 1 2 3 4 5; do
  ss -tlnp 2>/dev/null | grep -q :8766 && break
  sleep 1
done

# 2. 确认表已创建
sqlite3 /root/.openclaw/workspace/laowang3/data/wujin.db "SELECT count(*) FROM usage_stats"
# 应返回 0

# 3. 触发一次工具调用
python3 -c "
from http.client import HTTPConnection
import json
c = HTTPConnection('127.0.0.1', 8766, 15)
body = json.dumps({'jsonrpc':'2.0','id':1,'method':'initialize','params':{'protocolVersion':'2024-11-05','capabilities':{},'clientInfo':{'name':'t','version':'1'}}}).encode()
c.request('POST', '/mcp', body, {'Content-Type':'application/json','Accept':'application/json, text/event-stream'})
r = c.getresponse(); sess = r.getheader('Mcp-Session-Id',''); r.read(); c.close()
c = HTTPConnection('127.0.0.1', 8766, 15)
c.request('POST', '/mcp', json.dumps({'jsonrpc':'2.0','method':'notifications/initialized'}).encode(), {'Content-Type':'application/json','Accept':'application/json, text/event-stream','Mcp-Session-Id':sess})
r = c.getresponse(); r.read(); c.close()
c = HTTPConnection('127.0.0.1', 8766, 15)
c.request('POST', '/mcp', json.dumps({'jsonrpc':'2.0','id':2,'method':'tools/call',
  'params':{'name':'search_products','arguments':{'keyword':'水龙头'}}}).encode(),
  {'Content-Type':'application/json','Accept':'application/json, text/event-stream','Mcp-Session-Id':sess})
r = c.getresponse(); r.read(); c.close()
"

# 4. 检查usage_stats表
sqlite3 /root/.openclaw/workspace/laowang3/data/wujin.db "SELECT tool_name, success, result_count FROM usage_stats ORDER BY id DESC LIMIT 3"
# 应看到 search_products, 1, 1 或更多结果数

# 5. 确认QA仍通过
python3 /root/老王3.0/scripts/qa_runner.py
```

---

### ✅ TASK-5.7: SKILL.md 校验脚本 (P1, 1h) — ✅ 2026-06-25 完成

**做什么:**
创建脚本校验 SKILL.md 的格式和质量。确保 Agent 能正确解析。

**依赖:** 执行测试时需要 MCP Server 在 8766 运行 (tools/list 查询)

**前置条件:** 如 MCP Server 未运行，跳过 tools/list 比对检查（输出 WARNING 不阻断）。脚本本身可在无 MCP 下运行（只做静态文件校验）。

**改什么:**
- 新建 `/root/老王3.0/scripts/validate_skill.py`

**具体操作:**
1. 用正则从 SKILL.md 的 Markdown 表格中提取所有工具名（`\|[^|]*?\`(\w+)\(?.*?\)?\`[^|]*\|`），表格出现在 `## 33个MCP工具详解` 之后、`## 回复模板` 之前的行。**注意: SKILL.md 使用 Markdown 表格列示工具，不是 `<tool_call>` JSON**
2. 检查所有提取出的工具名是否在 MCP Server 的 `tools/list` 返回中（实时查询；如果运行脚本时 MCP 未启动，跳过此检查并输出 WARNING）
3. 检查模板数量（SKILL.md 中 `## 回复模板（老师傅语气）` 之后的 `###` 三级标题数）。当前应有 **9** 个模板（"有货在架"到"批量报价"）
4. 检查每个模板段是否有非空内容（模板名下方至少 1 行非空非注释文本）
5. 检查 JSON 代码块（` ```json `）语法是否合法（json.loads 能通过）。对于 ` ```text ` 或 ` ``` `（无语言标注）的代码块，跳过 JSON 校验
6. 检查是否有残缺的 Markdown 表格（同一表格各行 | 数量不一致）
7. 输出结果: 通过/警告/错误 三级。不修改 SKILL.md

**验收标准:**
- [x] 能从 Markdown 表格提取出全部工具名，与 MCP tools/list 比对
- [x] 工具名列和MCP工具list对比，有不存在的报WARNING
- [x] 模板计数=10，且每个模板有内容
- [x] JSON 代码块语法合法
- [x] 退出码: 0=无ERROR, 1=有ERROR

**怎么测:**
```
python3 /root/老王3.0/scripts/validate_skill.py
```

**失败处理:** SKILL.md 解析异常 → 输出 ERROR 详情后退出码 1，不修改文件。MCP 未启动 → 跳过网络检查输出 WARNING，静态校验结果仍输出。
**回退:** 删除新建的 `validate_skill.py`，不影响系统运行。

---

### ✅ TASK-5.4: API 限流 (P2, 1h) — ✅ 2026-06-25 完成

**做什么:**
在 FastMCP 中间件中添加令牌桶限流，默认 60 请求/分钟/会话。

**依赖:** TASK-5.2（与 5.2 修改同一文件 mcp_server.py，先完成 5.2 再开始 5.4）

**改什么:**
- `/root/.openclaw/workspace/laowang3/src/mcp_server.py`

**具体操作:**
1. 添加 `RateLimiter` 类（令牌桶算法），key 为 session ID（或者如果没有session就用IP）。只依赖 Python 标准库（`time`, `threading`, `collections`），不自带 Starlette 或 FastMCP 内部类型
2. 默认配置: `rate=60, per=60`（每分钟60次）
3. **实现方式:** FastMCP 3.x 提供 `from fastmcp.server.middleware import Middleware`。继承 `Middleware` 并重写 `on_call_tool` 方法:
   ```python
   from fastmcp.server.middleware import Middleware
   class RateLimitMiddleware(Middleware):
       def __init__(self, limiter: RateLimiter):
           self.limiter = limiter
       async def on_call_tool(self, context, call_next):
           # context.name = 工具名 (如 "search_products")
           # context.params = 调用参数
           if context.name == "health_check":
               return await call_next(context)  # 白名单跳过
           allowed = self.limiter.check(context.session_id or context.request_ip)
           if not allowed:
               return {"error": "rate_limit_exceeded", "retry_after_seconds": self.limiter.retry_after(context.session_id)}
           return await call_next(context)
   ```
   然后注册: `mcp.add_middleware(RateLimitMiddleware(limiter))`。所有 `tools/call` 请求自动经过 `on_call_tool`, 无需在 HTTP 层解析 JSON-RPC
4. 超过限制返回 JSON `{"error": "rate_limit_exceeded", "retry_after_seconds": N}`
5. 不要使用外部依赖（Python标准库即可，不显式 import Starlette/FastMCP 内部类型）
6. 白名单: 对 `health_check` 工具名不检查限流（通过 `context.name` 判断，非 URL 路径）

**验收标准:**
- [x] 正常请求通过（<60次/分钟）正常返回
- [x] 超过限制返回 rate_limit 错误
- [x] 限流错误不导致服务崩溃
- [x] 白名单（health_check）不受限流影响

**怎么测:**
```
# 1. 快速连续发65次请求, 检查第61次是否返回限流错误
python3 -c "
from http.client import HTTPConnection
import json, time
conn = HTTPConnection('127.0.0.1', 8766, 10)
body = json.dumps({'jsonrpc':'2.0','id':1,'method':'initialize','params':{'protocolVersion':'2024-11-05','capabilities':{},'clientInfo':{'name':'t','version':'1'}}}).encode()
conn.request('POST', '/mcp', body, {'Content-Type':'application/json','Accept':'application/json, text/event-stream'})
resp = conn.getresponse(); sess = resp.getheader('Mcp-Session-Id',''); resp.read(); conn.close()
conn = HTTPConnection('127.0.0.1', 8766, 10)
body = json.dumps({'jsonrpc':'2.0','method':'notifications/initialized'}).encode()
conn.request('POST', '/mcp', body, {'Content-Type':'application/json','Accept':'application/json, text/event-stream','Mcp-Session-Id':sess})
conn.getresponse().read(); conn.close()

limited = 0
for i in range(1, 66):
    conn = HTTPConnection('127.0.0.1', 8766, 10)
    body = json.dumps({'jsonrpc':'2.0','id':i,'method':'tools/call','params':{'name':'health_check','arguments':{}}}).encode()
    conn.request('POST', '/mcp', body, {'Content-Type':'application/json','Accept':'application/json, text/event-stream','Mcp-Session-Id':sess})
    resp = conn.getresponse(); data = resp.read().decode(); conn.close()
    for line in data.split('\n'):
        if line.startswith('data: '):
            r = json.loads(line[6:])
            if 'error' in r:
                print(f'#{i}: LIMITED ({r[\"error\"].get(\"message\",\"\")})')
                limited += 1
            break
    else:
        print(f'#{i}: OK')
print(f'Limited: {limited}/{65}')
"
# 2. 确认现有测试仍通过
python3 /root/老王3.0/scripts/qa_runner.py
```

**失败处理:** RateLimiter 初始化失败 → logger.error 记录后默认不限流（降级为无限制），不阻断服务启动。单次限流检查异常 → 放行请求（fail open）。
**回退:** `git -C /root/.openclaw/workspace/laowang3 revert HEAD --no-edit` 撤销 mcp_server.py 修改（如果该任务是最新提交; 否则用 `git log --oneline` 找任务对应 hash 后 `git revert <hash>`）；删除 RateLimiter 类及相关中间件调用。

---

### ✅ TASK-5.6: LLM 成本跟踪脚本 (P2, 1h) — ✅ 2026-06-25 完成

**做什么:**
创建脚本尝试从 OpenClaw 日志提取 token 使用量和估算成本。不需要改 MCP Server。

**依赖:** 无（独立脚本）

**前置条件:** OpenClaw 的 LLM provider 需已开启 token 计数日志。当前未开启（无 token 数据输出），脚本需兼容"无数据"场景。

**改什么:**
- 新建 `/root/老王3.0/scripts/cost_tracker.sh`

**具体操作:**
1. 从 `journalctl -u openclaw` 日志提取 model, prompt_tokens, completion_tokens（如存在）
2. 按模型汇总，输出: 模型名、总input tokens、总output tokens、估算费用
3. 支持 `--since` 参数（默认7天）
4. 费率: DeepSeek V4 Flash = ¥1/1M input, ¥2/1M output; Qwen3.6 = ¥0.5/1M input, ¥0.5/1M output; MiMo V2.5 = ¥2/1M input, ¥8/1M output
5. 当日志中无token记录时输出 `No token data found (OpenClaw 未开启 token 日志, 需在 provider 配置中启用 token_count)`

**验收标准:**
- [x] 脚本可运行 `bash cost_tracker.sh --since '1 day ago'`
- [x] 输出格式为: `DeepSeek V4 Flash: 120K in / 30K out = ¥0.18`
- [x] 无token数据时输出带原因的提示（不是错误）
- [x] 脚本无外部依赖（纯 bash + grep + awk）

**怎么测:**
```
bash /root/老王3.0/scripts/cost_tracker.sh --since '1 hour ago'
```

**失败处理:** journalctl 不可用 → 输出错误提示后退出码 0（非错误场景）。无 token 数据 → 输出提示后退出码 0。
**回退:** 删除新建的 `cost_tracker.sh`，不影响系统运行。

---

### ✅ TASK-5.9: 性能基准脚本 (P2, 1h) — ✅ 2026-06-25 完成

**做什么:**
创建性能基准脚本，测量搜索延迟、DB大小、内存占用，便于回归检测。

**依赖:** 需 MCP Server 在 8766 运行中

**改什么:**
- 新建 `/root/老王3.0/scripts/benchmark.sh`

**具体操作:**
1. 为5个常用搜索词（水龙头/PPR水管/电工胶带/三角阀/生料带）各测20次，计算平均延迟
2. 测量 DB 文件大小
3. 测量 MCP Server 内存占用（RSS MB）
4. 输出格式: markdown 表格，易于对比历史
5. 每次运行结果保存到 `/root/老王3.0/benchmark_history.log`，追加模式
6. 请求需要先建立 session（参考 qa_runner.py 方式）

**验收标准:**
- [x] 5个搜索词平均延迟都 <500ms P50, <2s P99 (实测 P50=5ms, P99=9ms)
- [x] 输出包含 DB 大小和内存占用
- [x] 结果追加到 benchmark_history.log
- [x] 不破坏现有功能

**怎么测:**
```
bash /root/老王3.0/scripts/benchmark.sh
```

**失败处理:** MCP 未运行 → 输出错误后退出码 1。某个搜索词超时 → 跳过该词继续其他词，结果中标记超时。DB/内存获取失败 → 标记为 N/A 不阻断。
**回退:** 删除新建的 `benchmark.sh` 和 `benchmark_history.log`，不影响系统运行。

---

## 6. Phase 6: 上线准备

**前置条件:** Phase 5 全部完成（所有 P0/P1 📋 任务标记 ✅）
**P2 任务未完成的影响:** Phase 5 允许 P2 任务未完成就关闭。Phase 6 的 TASK-6.1~6.4 引用了 benchmark.sh (📋 TASK-5.9, P2)。如果 benchmark.sh 不存在, 对应步骤可以跳过（不影响上线, 性能基线从上线后开始记录）。
**预计工期:** 2 天
**上线定义:** 系统对全店店员开放可用 — 通过 QQ 发送"水龙头"能正常返回搜索结果、Agent 回复格式符合 SKILL.md 模板、服务 7×24 稳定运行。在此之前的任何对外暴露都叫"灰度"，不叫上线。

### 📋 TASK-6.1: 内部灰度 (P0, 4h)

**做什么:**
选择 2-3 名店员，开放 QQ 机器人权限，收集使用反馈。

**依赖:** Phase 5 全部 P0/P1 任务完成。benchmark.sh (TASK-5.9, P2) 可选。

**前置条件:** 
- MCP Server 在 8766 运行中 (systemctl is-active laowang3-mcp.service)
- QQ 机器人 appId 已配置 (openclaw.json)
- Phase 5 验收标准全部通过

**Agent 负责（2h）:**
1. 确认 openclaw.json 配置正确（QQ appId/MCP端口/技能引用）
2. 运行 `python3 /root/老王3.0/scripts/qa_runner.py` 确认 15/15 通过
3. 运行 `bash /root/老王3.0/scripts/benchmark.sh` 记录性能基线（如脚本不存在则跳过）
4. 起草使用说明（半页纸，模板见下方）写入 `/root/老王3.0/docs/gray_user_guide.md`（如目录不存在先 `mkdir -p /root/老王3.0/docs`）
5. 在决策日志写入 `[TASK-6.1] 灰度环境准备完成，等待人工验证`
6. 通过 agent_questions.md 通知用户进入人类步骤

**人类负责（2h，Agent 不阻塞等待）:**
1. 给 QQ 机器人发一条消息（如"水龙头"），确认收到回复
2. 邀请 2-3 名测试店员加入 QQ 群或加好友
3. 建立反馈渠道（微信群或在线表单）
4. 将使用说明发给测试店员
5. 确认 24h 内有至少 1 条真实用户搜索

**使用说明模板:**
```
老王AI店员已上线测试版！
发QQ消息给我就可以查产品、问知识。

试试: "水龙头多少钱"、"PPR管怎么接"、"有生料带吗"
有任何问题或建议，请回复"反馈: 你的建议"
```

**验收标准:**
- [ ] openclaw.json 配置已验证
- [ ] QA 15/15 通过
- [ ] agent_questions.md 已发出人类待办通知
- [ ] （人类确认）QQ消息 → OpenClaw → SKILL.md → MCP Server 链路通过
- [ ] （人类确认）搜索/知识/场景 三类对话都能正确回复

**怎么测:**
```
systemctl is-active laowang3-mcp.service
python3 /root/老王3.0/scripts/qa_runner.py
bash /root/老王3.0/scripts/benchmark.sh  # 如存在
# 人工: 给 QQ 机器人发 "水龙头" 确认回复
```

**失败处理:** QA 未通过 → 先修代码再灰度，不上线。QQ 消息无回复 → 检查 openclaw.json MCP 端口和 skill 引用。人类步骤超时（24h 无反馈）→ 标记为 [BLOCKED: 等待人工验证]。
**回退:** 在 QQ 管理后台停用机器人。删除 docs/gray_user_guide.md。

---

### 📋 TASK-6.2: 上线前检查 (P0, 2h)

**做什么:**
对照第14章「上线检查清单」逐项检查，所有项必须打勾。

**依赖:** TASK-6.1 灰度验证通过

**前置条件:** MCP Server 运行中

**改什么:** (无代码修改，纯检查任务)

**具体操作:**
1. 逐行运行清单中的检查命令（基础设施 → 数据 → 功能 → 端到端 → 文档）
2. 每一项检查结果记录到本章
3. 有未通过的项: 如果是代码问题，创建新任务修复；如果是环境问题，记录到决策日志

**验收标准:**
- [ ] 上线检查清单全部 25+ 项打勾
- [ ] 无代码可解的 P0/P1 遗留差距 (G2/G3 人工数据录入除外)
- [ ] QA 15/15 通过
- [ ] 性能基准无退化（对比灰度前基线）

**怎么测:**
```
# 逐项运行检查清单，例如:
systemctl is-enabled laowang3-mcp.service
systemctl is-active laowang3-mcp.service
ss -tlnp | grep 8766
python3 /root/老王3.0/scripts/qa_runner.py
bash /root/老王3.0/scripts/benchmark.sh
du -sh /root/.openclaw/workspace/laowang3/data/wujin.db
```

**失败处理:** 清单中某项检查失败 → 如果是代码问题，在决策日志记录后创建新修复任务；如果是环境问题，记录到决策日志。不阻断后续检查，但上线前必须全部通过。
**回退:** 本任务无代码修改，无需回退。如检查发现问题并修了代码，走对应修复任务的回退流程。

---

### 📋 TASK-6.3: 宣布上线 (P0, 0.5h)

**做什么:**
通知所有店员上线，发送使用说明。

**依赖:** TASK-6.2 上线前检查全部通过

**前置条件:** TASK-6.1 灰度已验证 QQ 链路正常

**改什么:**
- 新建 `/root/老王3.0/docs/launch_announcement.md`

**Agent 负责:**
1. 写上线通知（一句话: "老王AI店员已上线，发QQ消息给我就行"）
2. 附使用说明（简短: 搜索产品、问知识、算价格）
3. 写入 `/root/老王3.0/docs/launch_announcement.md` (如目录不存在先 `mkdir -p /root/老王3.0/docs`)
4. 记录上线时间到决策日志
5. 通过 agent_questions.md 通知用户将通知发到内部群

**人类负责:**
1. 将 Agent 写的通知发到内部群
2. 确认至少 3 名店员回复收到

**决策日志格式:**
```
| YYYY-MM-DD HH:MM | 系统正式上线 | Phase 6 全部验证通过, 灰度期无P0事故 | 全店可用 |
```

**验收标准:**
- [ ] launch_announcement.md 已写入
- [ ] 决策日志记录上线时间
- [ ] （人类确认）上线通知已在内部群发布
- [ ] （人类确认）至少 3 名店员确认收到

**怎么测:**
```
# 确认文件已创建
cat /root/老王3.0/docs/launch_announcement.md
# 确认决策日志已记录
grep '上线' /root/老王3.0/.omo/plans/LAOWANG3-BLUEPRINT.md | tail -5
```

**失败处理:** 用户 24h 未发通知 → 标记 [BLOCKED: 等待用户发布]，Agent 无法替代。docs 目录不存在 → `mkdir -p` 创建。
**回退:** 删除 `/root/老王3.0/docs/launch_announcement.md`。决策日志中的上线记录不可删除，需追加撤回落款。

---

### 📋 TASK-6.4: 上线后 7 天护航 (P0, 8h)

**做什么:**
上线后连续 7 天观察系统运行状态。

**依赖:** TASK-6.3 上线通知已发布

**前置条件:** MCP Server 8766 运行中；crontab 可用

**改什么:** (无代码修改，纯观察任务。仅第7天写报告时可能创建文件)

**执行方式:**
Agent 负责第 1 天执行（值守）并设置 crontab 自动完成剩余 6 天：
```bash
# 注意: health_check.sh 已在 crontab 中每分钟运行，无需重复添加
# 添加每日护航日志记录脚本到 /root/老王3.0/scripts/ (每天 9am 运行)
# 防重复: 先检查是否已存在
if crontab -l 2>/dev/null | grep -q '护航_每日摘要'; then
  echo "护航 cron 已存在，跳过"
else
  cat > /root/老王3.0/scripts/daily_escort.sh << 'SCRIPT'
#!/bin/bash
DIR=/root/老王3.0/escalation; mkdir -p "$DIR"
QA=$(python3 /root/老王3.0/scripts/qa_runner.py 2>&1 | tail -1)
DISK=$(df -h / | tail -1 | awk '{print $5}')
echo "[$(date '+%Y-%m-%d %H:%M')] QA:$QA 磁盘:$DISK" >> "$DIR/escort_$(date '+%Y-%m-%d').md"
SCRIPT
  chmod +x /root/老王3.0/scripts/daily_escort.sh
  (crontab -l 2>/dev/null; echo "0 9 * * * /root/老王3.0/scripts/daily_escort.sh") | crontab -
fi
```

第 1 天 Agent 值守完成后，后续每日检查由 crontab 日志自动记录。第 7 天 Agent 手动集齐报告。

**具体操作:**
- 第1天 (Agent值守):
  - 运行 `journalctl -u laowang3-mcp --since '24 hours ago' -p err` 检查错误
  - 运行 `python3 /root/老王3.0/scripts/qa_runner.py` 确认功能正常
  - 运行 `bash /root/老王3.0/scripts/benchmark.sh` 记录性能趋势（如不存在则跳过）
  - 运行 `df -h /` 检查磁盘余量
   - `mkdir -p /root/老王3.0/escalation && echo "[$(date '+%Y-%m-%d %H:%M')] QA:$(python3 /root/老王3.0/scripts/qa_runner.py 2>&1 | tail -1) 磁盘:$(df -h / | tail -1 | awk '{print $5}')" > /root/老王3.0/escalation/护航日志_第1天.md`
- 第2-6天 (自动记录):
  - crontab 自动执行 health_check.sh 记录到 journald
  - Agent 不需要值守，但第7天需手动集齐数据
- 第7天 (Agent手动):
  - 逐日检查各维度日志，汇总到护航报告
  - 紧急问题: 如果服务宕机或搜索完全不可用，立即通知用户并修复

**验收标准:**
- [ ] crontab 护航检查已配置
- [ ] 7天无 P0 事故
- [ ] 错误日志 < 5 条/天
- [ ] QA 通过率 100%
- [ ] 磁盘余量 >2GB
- [ ] 第7天产出护航报告（`/root/老王3.0/escalation/护航报告.md`，需先 `mkdir -p /root/老王3.0/escalation`）

**怎么测:**
```bash
crontab -l | grep health_check.sh          # 确认crontab配置
journalctl -u laowang3-mcp -p err --since '7 days ago' | wc -l  # 错误数
python3 /root/老王3.0/scripts/qa_runner.py  # 功能确认
df -h / | tail -1 | awk '{print $5}'       # 磁盘使用率
```

**失败处理:** crontab 未生效 → 检查 `systemctl status cron`。MCP 宕机 → 立即 `systemctl start laowang3-mcp.service` 恢复。磁盘不足 → 清理 tmp/backups 后通知用户扩容。第7天护航报告自动生成失败 → 手动运行各检查后写 md。
**回退:** 第1天后删除护航 crontab 条目: `crontab -l 2>/dev/null | grep -v daily_escort | crontab -`（注意: 不要误删生产 health_check 和 backup 条目）。删除 `daily_escort.sh` 和 `escalation/` 目录。

## 7. Phase 7: 运营迭代

**条件:** Phase 6 完成（系统已上线运行）
**退出条件:** 以下任一项满足时 Phase 7 结束: (a) 系统被新版本取代; (b) 连续 3 月无新增知识/同义词更新; (c) 项目负责人决定终止

### 7.1 迭代节奏

| 周期 | 活动 | 负责 | 产出 |
|---|---|---|---|
| 每日 | 检查日志 + 健康状态 | 值班 | 异常报告 |
| 每周 | 使用量统计回顾 + Top 搜索词 | 开发 | 周报 |
| 每月 | 知识库扩充 + 同义词优化 (SQL操作见 10.1 数据维护) | 开发+店员 | 新增条目 |
| 每季 | 模板迭代 + 性能评审 + QA测试集更新 | 全团队 | 季度报告 |

### 7.2 数据驱动优化

基于使用量统计数据的优化路径:

- Top-10 高频搜索词 → 检查搜索结果质量 → 优化同义词/知识库
- Top-5 高频工具 → 优化响应速度 → 考虑缓存
- 高频搜索但低结果数的词 → 补充产品数据
- 场景匹配失败的输入 → 更新场景关键词

### 7.3 知识库扩充

知识库当前 102 条。目标:
- 每月新增至少 10 条高质量问答
- 来源: 店员常见问题、厂家资料、安装手册
- 更新方式: 通过 SQL INSERT INTO knowledge_base（见10.1节数据维护），MCP Server 下次启动自动加载。无需重新运行 migrate_assets.py（该脚本用于最初从 TS 文件迁移数据，新条目直接 SQL 插入即可）

### 7.4 同义词扩充

同义词组当前 278 组。目标:
- 每月新增至少 15 组同义词
- 来源: 用户搜索日志中的未匹配词
- 方言/俗称标准化 (如: 膨胀螺丝→爆炸螺丝)

### 7.5 模板迭代

回复模板当前 10 套。迭代方式:
- 收集店员对回复的反馈
- 观察 Agent 回复质量
- 每季度更新 SKILL.md 模板

## 8. 验证框架

### 8.1 分层验证

| 层级 | 验证内容 | 方法 | 频率 |
|---|---|---|---|
| L1: 单元测试 | MCP 工具函数 | pytest + SQLite 内存数据库 (待建立) | 代码变更时 |
| L2: 工具测试 | 单个 MCP 工具 | curl 调用 MCP 协议 | 每次部署 |
| L3: 集成测试 | 搜索链/场景/知识 | QA 测试集 JSON | 每日 |
| L4: E2E 测试 | 完整 QQ 链路 | 人工发送消息 | 灰度期间 |
| L5: 性能测试 | 延迟/内存/DB大小 | benchmark.sh (📋 TASK-5.9 待实现) | 每周 |
| L6: 监控检查 | 服务健康/日志 | health_check.sh | 每5分钟 |

### 8.2 QA 测试集 JSON 规范

测试用例必须包含以下字段:

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| id | string | 是 | 格式 TC-NNN |
| category | string | 是 | search/knowledge/scenario/quote/inventory/image |
| input | string | 是 | 用户输入文本 |
| expected_tool | string | 是 | 预期调用的工具名 |
| expected_min_results | number | 否 | 最小返回结果数 |
| expected_keyword_corrected | boolean | 否 | 是否触发了纠错 |
| expected_synonym_expanded | boolean | 否 | 是否触发同义词扩展 |
| expected_scenario_name | string | 否 | 期望的场景名称 |
| description | string | 是 | 测试用例说明 |

### 8.3 回归保护规则

以下操作必须重新运行全部 QA 测试:
- 修改搜索链 (7层降级权重/层数)
- 修改同义词/纠错/拼音映射表
- 修改 RRF 融合算法
- 修改 SKILL.md 工具调用逻辑
- 修改数据库结构
- 升级 FastMCP/sqlite-vec 版本

## 9. 工作流程与规范

### 9.1 开发工作流

一个完整的功能从提出到上线遵循以下流程:

```
读蓝图 → 理解任务 → 读代码 → 写代码 → 自测 → 跑QA → 重启验证 → 更新蓝图/架构图 → git提交 → 标记完成
```

**每个步骤对应的检查:**

| 步骤 | 做什么 | 检查点 |
|------|--------|--------|
| 读蓝图 | 读第5章找待完成任务 | 确认不在「不做清单」|
| 理解任务 | 读完整任务卡片 | 确认验收标准、验证方法、前置依赖 |
| 读代码 | 搜索/打开关键文件 | 理解全部上下文，不是片段 |
| 写代码 | 按任务卡片修改 | 遵循现有代码风格，不加注释 |
| 自测 | 临时脚本或curl测试 | 功能正确 |
| 跑QA | `python3 /root/老王3.0/scripts/qa_runner.py` | 全部 PASS，不能有 FAIL |
| 重启验证 | `systemctl restart laowang3-mcp` 后重跑QA | 服务正常 |
| 更新蓝图/架构图 | 如果改动增加了工具数、数据表、依赖，更新第1章架构图和第4章组件状态 | 数字和描述与实际一致 |
| git提交 | `git add <改动文件>` (不要用 `git add -A`, 可能误加备份/日志) && `git commit -m "TASK-ID: 简短描述"` | 直接工作在 main 分支（单开发者项目, 不建特性分支）。多人冲突时后执行者先 pull --rebase 再提交。注意: 改 mcp_server.py 用 `/root/.openclaw/workspace/laowang3/` 的 git, 改脚本/蓝图用 `/root/老王3.0/` 的 git |
| 标记完成 | 蓝图里 `- [ ]` → `- [x]` | 写入验证结果备注 |

### 9.2 代码规范

| 项 | 规则 |
|----|------|
| 注释 | 不加任何注释（包括函数头注释、行内注释）。代码自解释 |
| imports | 只import真正用到的，按: 标准库 → 第三方 → 本地 |
| 空行 | 函数定义前后各1空行，class定义前后各2空行 |
| 命名 | 函数/变量: snake_case; 类: PascalCase; 常量: UPPER_CASE |
| 行宽 | 最大 120 字符 |
| 错误处理 | 不要吞异常。工具失败返回 `_err(msg)` |
| 日志 | 使用 logger，不用 print。关键分支写 INFO，异常写 ERROR |
| 线程安全 | 共享数据结构加锁。`_xxx_lock = threading.Lock()` 模式 |

### 9.3 测试规范

| 规则 | 说明 |
|------|------|
| 加测试 | 每个代码改动必须伴随测试更新 |
| 不过就不合并 | QA 测试全部 PASS 是合入的前提 |
| 不删测试 | 只加不减。工具接口变更（改名/改参数）时允许更新已有测试，但必须确认新测试覆盖同等逻辑 |
| 测试格式 | JSON 测试用例遵循8.2节规范 |
| 新增用例 | 加新工具时必须加至少1条测试用例 |
| 覆盖限制 | 当前15条仅覆盖search_products/search_knowledge/match_scenario (3/33工具)，其余30个工具零测试。QA通过≠所有工具正常 |

**如何新增测试用例:**
1. 读 `data/qa_testset.json` 了解现有用例结构
2. 确定 category (search/knowledge/scenario/quote/inventory/image)
3. 确定 input 和 expected_tool
4. 如果是纠错/同义词测试, 加 expected_keyword_corrected/expected_synonym_expanded
5. 追加到 JSON 文件末尾, id 编号递增 (TC-016, TC-017...)
6. 运行 `python3 /root/老王3.0/scripts/qa_runner.py` 确认新用例通过且旧用例不受影响

### 9.4 更新流程

参见第10章「运维手册」的 10.3 更新流程和 10.4 回滚流程。
更新前先备份，更新后跑全套QA。

### 9.5 蓝图自身维护

| 操作 | 规则 |
|------|------|
| 修改蓝图 | 必须更新决策日志（第13章）|
| 任务完成 | 立即标记 `- [x]`，不要延迟 |
| 新增任务 | 使用标准 📋 卡片格式，放在所属Phase |
| 删除任务 | 标记 `[CANCELLED]` + 理由，不要直接删除 |
| 版本号 | 改章节结构时升级副版本号（如 V4.0 → V4.1）|
| 数字一致性检查 | 每次改完代码后对比: (a) `tools/list` 返回的工具数 vs 第1章架构图; (b) 数据库 `SELECT COUNT(*) FROM products` vs 第1章和4.2. 不一致时必须更新蓝图 |
| 蓝图与现实核对 | Phase 5/6/7 启动前, 先核对本章数字是否与当前系统一致 (工具数、产品数、MCP行数、SKILL.md行数) |

## 10. 运维手册

### 10.1 日常操作

```bash
# ── 服务管理 ──
systemctl status laowang3-mcp.service       # 查看服务状态
systemctl restart laowang3-mcp.service      # 重启服务
systemctl stop laowang3-mcp.service         # 停止服务
systemctl start laowang3-mcp.service        # 启动服务

# ── 日志查看 ──
journalctl -u laowang3-mcp.service -n 100   # 最近100条日志
journalctl -u laowang3-mcp.service -f       # 实时跟踪日志
journalctl -u laowang3-mcp.service -p err    # 只看错误日志
journalctl -u laowang3-mcp.service --since '1 hour ago'  # 最近1小时

# ── 健康检查 ──
/root/老王3.0/scripts/health_check.sh       # 运行健康检查 (进程/端口/DB/内存)
ss -tlnp | grep 8766                        # 确认端口监听中 (MCP无HTTP /health 端点)

# ── 数据库 ──
ls -lh /root/.openclaw/workspace/laowang3/data/wujin.db  # 数据库大小
sqlite3 /root/.openclaw/workspace/laowang3/data/wujin.db "SELECT COUNT(*) FROM products;"  # 产品数

# ── 备份 ──
/root/老王3.0/scripts/backup_db.sh           # 手动运行备份

# ── 性能基准 ──
test -x /root/老王3.0/scripts/benchmark.sh && /root/老王3.0/scripts/benchmark.sh || echo "benchmark.sh 未安装 (Phase 5 P2 任务可选)"  # 运行性能测试

# ── SKILL.md校验 ──
python3 /root/老王3.0/scripts/validate_skill.py 2>/dev/null || echo "validate_skill.py 未安装 (Phase 5 P1 任务, 需先执行 TASK-5.7)"  # 校验SKILL.md格式

# ── 成本跟踪 ──
bash /root/老王3.0/scripts/cost_tracker.sh --since '7 days ago' 2>/dev/null || echo "cost_tracker.sh 未安装 (Phase 5 P2 任务可选)"  # 查看近7天LLM费用

# ── OpenClaw 重启 (如果 MCP 正常但 QQ 无响应) ──
systemctl restart openclaw    # 重启 OpenClaw 服务
# 或 systemctl restart openclaw  # 重启 OpenClaw (非systemd方式: pkill -f '^openclaw daemon' && openclaw daemon &)

# ── 数据维护 ──

# 添加知识条目:
sqlite3 /root/.openclaw/workspace/laowang3/data/wujin.db "
INSERT INTO knowledge_base (title, content, keywords, category)
VALUES ('PPR水管热熔温度', 'PPR水管热熔温度260±10℃, 加热时间依管径: DN20=5s, DN25=7s, DN32=8s',
        'PPR,热熔,温度,焊接', 'installation');
"

# 添加同义词组:
sqlite3 /root/.openclaw/workspace/laowang3/data/wujin.db "
INSERT INTO synonym_groups (standard_term, synonyms)
VALUES ('生料带', '生料带,四氟带,水胶布');
"

# 添加错别字映射:
sqlite3 /root/.openclaw/workspace/laowang3/data/wujin.db "
INSERT INTO typo_mappings (typo, correction, category)
VALUES ('生料代', '生料带', 'typo');
"
# 注意: 添加后需要重启 MCP Server 使内存中的映射表重新加载
# 或者等下次 MCP Server 重启自动加载
```

### 10.2 故障处理

| 症状 | 可能原因 | 检查命令 | 解决方案 |
|---|---|---|---|
| 服务未运行 | 进程崩溃/系统重启 | systemctl status laowang3-mcp.service | systemctl start laowang3-mcp.service |
| 端口 8766 未监听 | 服务启动失败/端口冲突 | ss -tlnp | grep 8766 | 检查日志: journalctl -u laowang3-mcp -e |
| 搜索返回空 | DB 损坏/搜索链问题 | sqlite3 wujin.db 'SELECT count(*) FROM products' | 检查DB完整性, 恢复备份 |
| 高内存占用 | 向量模型加载/连接泄漏 | systemctl status 查看 Memory: | 重启服务, 检查连接池配置 |
| MCP 协议错误 | FastMCP 版本不兼容 | curl POST /mcp 测试 | 检查 pip list | grep fastmcp |
| QQ 无响应 | OpenClaw 服务问题 | 检查 OpenClaw 日志 | 重启 OpenClaw 服务 |

### 10.3 更新流程

#### MCP Server 代码更新

```bash
# 1. 备份数据库
/root/老王3.0/scripts/backup_db.sh

# 2. 更新代码 (注意: 系统有两个 git 仓库, 都要更新)
#    MCP Server 源码:
cd /root/.openclaw/workspace/laowang3 && git pull
#    项目脚本/蓝图:
cd /root/老王3.0 && git pull

# 3. 重启服务
systemctl restart laowang3-mcp.service

# 4. 验证服务
for i in 1 2 3 4 5; do
  ss -tlnp 2>/dev/null | grep -q :8766 && break
  sleep 1
done
systemctl status laowang3-mcp.service --no-pager

# 5. 运行健康检查
/root/老王3.0/scripts/health_check.sh

# 6. 确认 MemoryMax 生效
systemctl show laowang3-mcp.service --property=MemoryMax  # 应显示 524288000

# 7. 运行基准测试 (关键更新后, 如脚本不存在则跳过)
test -x /root/老王3.0/scripts/benchmark.sh && /root/老王3.0/scripts/benchmark.sh || echo "benchmark.sh 不存在 (跳过)"

# 8. 如果改了端口或协议, 同步更新 openclaw.json 中的 MCP 配置
```

#### SKILL.md 话术更新

SKILL.md 更新不需要重启 MCP Server（由 OpenClaw 热加载）。

```bash
# 1. 修改 SKILL.md
vim /root/.openclaw/plugin-skills/laowang3-hardware/SKILL.md

# 2. 校验格式
python3 /root/老王3.0/scripts/validate_skill.py

# 3. 通知 OpenClaw 重新加载 (通常等待 30s 自动生效, 或重启 OpenClaw)
# 4. 发送一条测试消息确认新话术生效
```

**注意:** SKILL.md 中的工具调用名和参数必须与 MCP Server `tools/list` 一致。改 SKILL.md 前先运行 `validate_skill.py` 检查兼容性。

### 10.4 回滚流程

```bash
# 1. 停服务 (运行中DB被锁, 直接cp会损坏)
systemctl stop laowang3-mcp.service
# 确认已停
for i in 1 2 3 4 5; do
  systemctl is-active laowang3-mcp.service 2>/dev/null | grep -q inactive && break
  sleep 1
done
systemctl is-active laowang3-mcp.service 2>/dev/null | grep -q inactive || { echo "停服失败"; exit 1; }

# 2. 查看可用备份
ls -lt /root/.openclaw/workspace/laowang3/backups/wujin_*.db | head -5

# 3. 从最新备份恢复数据库
LATEST=$(ls -t /root/.openclaw/workspace/laowang3/backups/wujin_*.db 2>/dev/null | head -1)
if [ -z "$LATEST" ]; then echo "无可用备份"; exit 1; fi
cp "$LATEST" /root/.openclaw/workspace/laowang3/data/wujin.db
echo "已从 $LATEST 恢复"

# 4. 恢复代码 (通过 git — 注意系统有两个 git 仓库)
#    MCP Server 源码在 /root/.openclaw/workspace/laowang3/ (有独立 git)
cd /root/.openclaw/workspace/laowang3 && git log --oneline -3
# 查看最近 3 个提交, 选一个要回退到的 hash (如 a1b2c3d), 然后:
# git checkout <目标hash>
# 例如回退到上一个提交: git revert HEAD --no-edit

#    项目脚本在 /root/老王3.0/ (另一个 git, 只含脚本/文档/蓝图)
cd /root/老王3.0 && git log --oneline -3
# 同理, git checkout <目标hash>

# 5. 启动服务
systemctl start laowang3-mcp.service

# 6. 等待服务就绪并确认
for i in 1 2 3 4 5; do
  ss -tlnp 2>/dev/null | grep -q :8766 && break
  sleep 1
done
ss -tlnp 2>/dev/null | grep -q :8766 || { echo "服务启动失败"; exit 1; }
/root/老王3.0/scripts/health_check.sh
```

### 10.5 首次部署流程

从一台新服务器（或重装后）从零部署老王3.0:

```bash
# 0. 前置条件
#    - Ubuntu 22.04+ / Debian 12+
#    - Python >=3.10
#    - systemd >=249
#    - 联网（下载依赖）
#    - 已有数据库备份 (从 backups/ 目录恢复, 见第4步)

# 1. 克隆项目
# git clone <仓库URL> /root/老王3.0
# 或 cp -r 从备份恢复

# 2. 安装系统依赖
apt-get update && apt-get install -y python3 python3-pip sqlite3

# 3. 安装 Python 依赖 (系统级安装, 单服务专用服务器无需 venv)
pip3 install 'fastmcp>=3.0,<4' 'fastembed>=0.6,<1' 'jieba>=0.42,<1' 'pypinyin>=0.50,<1' 'sqlite-vec>=0.1,<1'

# 4. 恢复数据库
# 如果有备份: ls -t /root/.openclaw/workspace/laowang3/backups/wujin_*.db | head -1 查看最新备份
# 如果没有备份: 先运行 migrate_assets.py 从 TS 文件重建

# 5. 配置 systemd 服务
# 查看现有 service 文件作为模板:
cat /etc/systemd/system/laowang3-mcp.service
# 如果不存在, 从源码复制:
cp /root/老王3.0/.omo/plans/laowang3-mcp.service /etc/systemd/system/
# 确认 ExecStart 路径正确 (DB_PATH 由代码自动计算, 无需手动设置)
systemctl daemon-reload
systemctl enable laowang3-mcp.service
systemctl start laowang3-mcp.service

# 6. 验证
for i in 1 2 3 4 5; do
  ss -tlnp 2>/dev/null | grep -q :8766 && break
  sleep 1
done
systemctl status laowang3-mcp.service --no-pager
/root/老王3.0/scripts/health_check.sh
python3 /root/老王3.0/scripts/qa_runner.py

# 7. 配置 journald (如未配置, 幂等追加)
grep -q '^SystemMaxUse=500M' /etc/systemd/journald.conf 2>/dev/null || echo 'SystemMaxUse=500M' >> /etc/systemd/journald.conf
grep -q '^MaxRetentionSec=30day' /etc/systemd/journald.conf 2>/dev/null || echo 'MaxRetentionSec=30day' >> /etc/systemd/journald.conf
systemctl restart systemd-journald

# 8. 清理旧脚本 & 配置 crontab
# 8a. 删除旧备份脚本 (如存在)
rm -f /root/.openclaw/workspace/backup.sh
# 8b. 删除旧备份脚本的 crontab 条目 (如存在)
crontab -l 2>/dev/null | grep -v '/root/.openclaw/workspace/backup.sh' | crontab -
# 8c. 添加 crontab 条目 (幂等追加, 防重复)
for entry in \
  '* * * * * /root/老王3.0/scripts/health_check.sh' \
  '0 3 * * * /root/老王3.0/scripts/backup_db.sh' \
  '0 3 * * * journalctl --vacuum-time=7d'; do
  crontab -l 2>/dev/null | grep -F "$entry" && continue
  (crontab -l 2>/dev/null; echo "$entry") | crontab -
done

# 9. 安装蓝图宪法校验 pre-commit hook
# (validate_blueprint.sh 在 git 中已追踪, 只需安装 hook 脚本)
mkdir -p /root/老王3.0/.git/hooks
cat > /root/老王3.0/.git/hooks/pre-commit << 'HOOK'
#!/bin/bash
# 蓝图宪法校验 — 提交前自动检查物理系统与蓝图一致性
/root/老王3.0/scripts/validate_blueprint.sh
RESULT=$?
if [ $RESULT -ne 0 ]; then
  echo "❌ 蓝图校验失败，提交被阻止。修复后再提交。"
  echo "   如果确认变更合法，用 --no-verify 跳过。"
  exit 1
fi
echo "✅ 蓝图校验通过"
HOOK
chmod +x /root/老王3.0/.git/hooks/pre-commit
echo "pre-commit hook 已安装"
```

## 11. 风险登记册


| ID | 风险描述 | 概率 | 影响 | 缓解措施 |
|---|---|---|---|---|
| R1 | SQLite 并发写导致锁冲突 | 中 | 高 | 写操作串行化 + 重试机制 |
| R2 | 向量搜索模型加载失败 | 低 | 中 | 自动降级到关键词搜索 |
| R3 | 数据库文件损坏 | 低 | 高 | 每日备份 + VACUUM INTO |
| R4 | systemd 服务 OOM 被杀 | 低 | 高 | MemoryMax=500M 已配置 + Restart=always 自动重启。如业务增长需调大上限 |
| R5 | OpenClaw 版本升级不兼容 | 中 | 中 | 灰度测试 + 回滚方案 |
| R6 | QQ/微信接口变更 | 低 | 高 | 关注 IM 平台公告 |
| R7 | 同义词/纠错数据过时 | 中 | 低 | 每月更新机制 |
| R8 | 硬盘空间不足 | 低 | 中 | 日志轮转 + journald 上限配置 |
| R9 | SQL注入 (通过用户输入构造query时参数化不足) | 低 | 高 | 查询一律参数化, 不使用 f-string/拼接 构造 SQL |
| R10 | LLM API 费用超预期 | 中 | 中 | 成本跟踪 + 使用量限制 |
| R11 | 代码分存两个 git 仓库 | 中 | 高 | MCP Server 源码在 `/root/.openclaw/workspace/laowang3/` (git), 脚本/文档在 `/root/老王3.0/` (git)。改代码需提交正确仓库。更新流程和回滚流程必须双仓库操作。参见规则13和10.4 |
| R12 | jieba 分词版本升级导致搜索结果变化 | 中 | 中 | pip freeze jieba 记录版本; 升级前后运行 QA 确认搜索基线 |
| R13 | fastembed ONNX 模型下载失败 (离线/网络) | 低 | 中 | 首次启动需要联网下载 ~100MB ONNX 模型; 下载后缓存于 ~/.cache/huggingface/; semantic_search 自动降级到关键词搜索 |
| R14 | LLM API (Siliconflow) 调用失败或超时 | 中 | 中 | 3s 超时 + LRU 缓存 + 失败自动降级到原 8 层管线, 不阻断搜索; 月度费用跟踪见 TASK-5.6 |

## 12. 不做的

以下功能明确不做，除非有强有力的商业论证。优先级高于一切新功能。

- ❌ 自建 Web 前端 — QQ/微信足够了
- ❌ Docker/k8s 容器化 — systemd + 系统级pip 简单可靠
- ❌ PostgreSQL/MySQL 迁移 — SQLite 够用，不要引入运维负担
- ❌ Redis/Memcached 缓存 — SQLite 内存缓存足够
- ❌ Elasticsearch 全文搜索 — SQLite FTS5 够用
- ❌ 消息队列 (RabbitMQ/Kafka) — 同步请求即可，不需要异步
- ❌ 微服务拆分 — 单体 MCP Server 够用，拆分引入复杂度
- ❌ 用户登录/权限系统 — 店内使用，不需要
- ❌ 多语言支持 — 只做中文
- ❌ 移动端 App — QQ/微信就是移动端
- ❌ 数据分析平台/BI — 简单脚本统计即可
- ❌ CI/CD 流水线 — 手动部署+健康检查更简单
- ❌ API 文档 (Swagger/OpenAPI) — MCP 协议自带 introspection
- ❌ 监控告警系统 (Prometheus/Grafana) — 脚本 + systemd journal 够用

## 13. 决策日志

所有重要决策按时间顺序记录。

| 日期 | 决策 | 理由 | 影响 |
|---|---|---|---|
| 2026-06-20 | 选用 SQLite 而非 PostgreSQL | 简单够用, 零运维 | 单文件数据库, 备份简单 |
| 2026-06-21 | MCP + FastMCP 架构 | 标准化工具接口, 解耦 Agent | 33 tools, 协议标准化 |
| 2026-06-22 | streamable-http 替代 stdio | 稳定连接, 适合生产 | 端口 8766, systemd 服务 |
| 2026-06-22 | 7层降级搜索链 + RRF 融合 | 永不拒客, 搜索质量优先 | 项目核心算法资产 |
| 2026-06-22 | 移除 numpy 依赖 | 节省 60MB 内存, 无需科学计算 | 内存占用 362M, 释放 60M |
| 2026-06-23 | fastmcp 版本约束 >=3.0,<4 | 原 >=0.4,<1 匹配零版本 | 安装 3.4.2 |
| 2026-06-24 | 监视器修复: _ok()/_err() 正确计数 | 修复计数器不准确 bug | 修复 metrics_lock 线程安全 |
| 2026-06-24 | 拼音缓存加 LRU 上限 10000 | 修复无限增长内存泄漏 | 加 _cache_lock 线程锁 |
| 2026-06-25 | 优化 fastembed 版本约束 >=0.6,<1 | 原 >=0.3,<1 过松, TextEmbedding 需要 0.6+ | 安装 0.8.0 |
| 2026-06-25 | 文档化知识库 FTS5 运行时表 | blueprint 1.6 节缺 knowledge_base_fts 内部表 | 补齐 4 张运行时表 |
| 2026-06-25 | 补齐 9 个任务卡缺失字段 | 全部缺 失败处理/回退, 部分缺 改什么/怎么测 | 模板改为可选+默认值 |
| 2026-06-23 | 6个 TS 文件作为黄金资产 | 复用老王 2.0 数据积累 | 278同义词/102知识/209规则 |
| 2026-06-24 | SKILL.md 替代 Python 插件逻辑 | Agent 原生理解, 灵活迭代 | 493行, 10回复模板 |
| 2026-06-24 | 省略 Phase 4 (合并入 Phase 2) | 数据清理已在 Phase 2 完成 | 简化阶段划分 |
| 2026-06-25 | Phase 5 定为生产加固 | 上线前必须解决监控/备份/测试 | 13 个子任务, 8/13已完成 |
| 2026-06-25 | 不引入外部日志系统 | systemd journal 够用 | 减少运维负担 |
| 2026-06-25 | QQ/微信作为唯一前端 | 用户习惯, 无需额外开发 | 不做的清单首条 |
| 2026-06-25 | 蓝图 V3→V4, 改为Agent可执行版 | 让任何Agent能自主工作无需监督 | 每个待办项含任务卡片(做什么/改什么/验收/测试) |
| 2026-06-25 | 不采纳multi-agent编排方案 | OpenClaw+SKILL.md更简单有效 | 保持现有架构不变 |
| 2026-06-25 | 采纳竞品分析4个改进点 | 意图模糊匹配/spec别名/大小写/LLM兜底 | 列入Phase 5任务 或 后续迭代 |
| 2026-06-25 | 蓝图V4宪法审计 — 修复15项+5项结构性漏洞 | 确保任何Agent能自主工作不卡住 | 增补冲突裁决/升级路径/QA失败处理/蓝图同步检查/Phase完成标准 |
| 2026-06-25 | 蓝图V4.2 深审修复7项工具名不对齐+QA expected_tool验证+Phase 5预检+git工作流+ASGI中间件实现修正+Phase 6 crontab防污染 | 1.7工具清单与代码100%对齐（7个不匹配名修复）; qa_runner.py加expected_tool校验; Phase 5加预检5步; 加规则13/14/15; TASK-5.4 ASGI中间件描述修正 | 工具清单物理对齐; QA盲区消除; 可执行性再提升 |
| 2026-06-25 | 蓝图V4.3 深度审计修复 — 17项全清单修复 | Phase 5全部5个任务卡深度修正(SKILL.md格式不匹配/result_count/rate_limiter实现等); 1.6节数据纠正(knowledge_base/recommendations/corrections); git双仓库结构文档化+初始化; rollback命令修复(cp+git); G4向量缺口重述; 14.2备份/VACUUM修复; 新增R11风险 | 蓝图可执行性达上线就绪; 系统两仓库代码均git托管控 |
| 2026-06-25 | 蓝图V4.3 二轮审计 — SKILL.md/AGENTS.md计数修正 + 全部bash命令审计 + TASK依赖链 + 风险补全 | SKILL.md实际9模板(非10)和9推荐规则(非8)已修正; 全部bash命令块审计修复14项(placeholder/无crontab守卫/journald幂等/sleep→poll等); TASK-5.2 _err间接调用处理(跳过_err_前缀); TASK-5.4依赖格式标准化; TASK-6.x加P0标签; 新增R12/R13 | 蓝图V4.3达到最终上线定稿状态 — 按步执行即可零修改上线 |
| 2026-06-25 | 蓝图宪法固化 — git基线 + validate_blueprint.sh + pre-commit hook | 两仓库git基线提交(V4.3蓝图+运维脚本+QA基线); 7项一致性校验脚本; 提交前自动校验蓝图vs物理系统 | 蓝图作为项目宪法固化, 所有变更受宪法约束 |
| 2026-06-25 | 搜索优化 — LLM改写层 + initials修复 + colloquial增强 + 20条edge case | initials 子串匹配是"楼梯→投光灯"误炸万误之源; 规则补丁追不上11655种产品黑话 | LLM改写层(4个新函数)+initials前缀匹配修复+SYNONYM_EXPANSIONS多值语法+20条edge case测试集; QA 15/15+edge 20/20 通过 |
| 2026-06-25 17:18 | TASK-6.1 灰度环境准备完成 | QA 15/15, 性能基线已记录, 等待人工链路验证 | 灰度启动 |

## 14. 上线检查清单

上线前逐项检查，全部打勾后方可上线。

### 14.1 基础设施

- [ ] systemd 服务已启用开机自启 (systemctl is-enabled laowang3-mcp.service)
- [ ] 服务自动重启已配置 (Restart=always)
- [ ] 端口 8766 监听正常
- [ ] 日志轮转已配置 (journald 磁盘上限)
- [ ] 健康检查脚本正常运行
- [ ] 服务器磁盘空间充足 (>1GB)
- [ ] 服务器内存充足 (>512MB)
- [ ] systemd MemoryMax=500M 已配置 (systemctl show laowang3-mcp.service --property=MemoryMax 显示 524288000)

### 14.2 数据

- [ ] 数据库文件存在且可读
- [ ] 产品总数正确 (11655)
- [ ] 9 张资产表加载正常 (参见 1.6 数据库模型)
- [ ] FTS5 索引已构建
- [ ] 向量索引已构建 (如可用)
- [ ] 数据库已备份 (最新备份 < 24h)
- [ ] 备份可恢复验证: `BACKUP=$(ls -t /root/.openclaw/workspace/laowang3/backups/wujin_*.db | head -1); sqlite3 "$BACKUP" "PRAGMA integrity_check; SELECT COUNT(*) FROM products;"`
- [ ] VACUUM 已执行（推荐 VACUUM INTO 零停机方式）: `sqlite3 /root/.openclaw/workspace/laowang3/data/wujin.db "VACUUM INTO '/tmp/wujin_vacuumed.db'" && mv /tmp/wujin_vacuumed.db /root/.openclaw/workspace/laowang3/data/wujin.db`（不需要停服务）。旧方式 `systemctl stop...VACUUM...start` 需停机，仅在 VACUUM INTO 失败时使用

### 14.3 功能

- [ ] 所有 33 个 MCP 工具可调用 (tools/list)
- [ ] 搜索纠错正常 (水笼头→水龙头)
- [ ] 同义词扩展正常 (三角阀→角阀)
- [ ] 知识库查询正常 (DN15)
- [ ] 场景匹配正常 (装修厨房)
- [ ] 报价计算正常
- [ ] 库存查询正常
- [ ] 图片搜索正常
- [ ] 记忆系统正常 (store/recall)

### 14.4 端到端

- [ ] MCP HTTP 协议正常响应
- [ ] SKILL.md 能被 Agent 正确解析
- [ ] QQ 搜索消息正常回复
- [ ] QQ 图片消息正常回复
- [ ] 连续对话上下文不丢失
- [ ] 纠错输入正常处理
- [ ] 无货商品给出替代建议

### 14.5 宪法固化

- [ ] validate_blueprint.sh 7项全部通过 (直接运行脚本)
- [ ] pre-commit hook 已安装 (`ls -la /root/老王3.0/.git/hooks/pre-commit`)
- [ ] 本文档 (蓝图) 已更新
- [ ] SKILL.md 已同步到 openclaw 插件目录
- [ ] meta.json 工具数正确
- [ ] 运维手册已可用 (对照第10章逐项确认命令可执行)
- [ ] 回滚方案已验证 (手动执行备份恢复全流程: 停服务→cp备份→启服务→health_check→QA通过)
