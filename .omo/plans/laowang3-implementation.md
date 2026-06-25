# laowang3-implementation - Work Plan

## TL;DR (For humans)

基于调研结论，直接在 `/root/.openclaw/workspace/laowang3/` 下创建完整项目。核心是一个 **Python MCP Server**（FastMCP + SQLite + 7层搜索降级链）和一个 **OpenClaw SKILL.md**。店员通过QQ说"我要装修"，老王自动展开搜索相关管件/电线/开关，300ms内返回库存和价格。零额外费用——复用已有的老王2.0知识库、OpenClaw平台、小米MiMo模型。

**Effort:** Medium | **Risk:** Low

Your next move: 审阅后回复 `$start-work` 开始执行。

## Scope
### Must have
- MCP Server：FastMCP + SQLite（wujin.db），含7层搜索降级链
- 搜索核心：意图展开（"装修"→商品关键词）+ 并行7层搜索 + 300ms响应
- OpenClaw 技能：自定义 SKILL.md 封装工具定义
- QQ Bot 对接：启用 qqbot-channel，配置 MCP Client 通路
- wujin.db：products 表 + 15条测试数据
- 复用：老王2.0知识库（4文档1360行）+ SOUL.md人设 + AGENTS.md人设Prompt
- OpenClaw 项目配置：`openclaw.json` 中注册技能和 MCP Server

### Must NOT have
- 不引入 Docker/K8s
- 不订阅任何付费 API
- 不迁移老王2.0 Docker 栈代码
- 不重新收集五金行业知识

## Execution strategy
### Parallel execution waves
Wave 1: 工作区创建 + 依赖安装 + 数据库 Schema
Wave 2: MCP Server 核心代码（搜索工具）+ 意图展开
Wave 3: OpenClaw 技能配置 + QQ Bot 对接
Wave 4: 端到端测试

### Dependency matrix
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1. 创建工作区 | – | 2,3,4,5 | – |
| 2. 初始化数据库 | 1 | 4 | – |
| 3. 安装依赖 | 1 | 4 | 2 |
| 4. MCP Server | 2,3 | 5 | – |
| 5. SKILL.md | 4 | 6 | – |
| 6. QQ Bot对接 | 5 | 7 | – |
| 7. 端到端测试 | 6 | – | – |

## Todos
- [x] 1. 创建 laowang3/ 工作区目录结构
   创建 `/root/.openclaw/workspace/laowang3/` 及子目录：`data/`, `src/tools/`, `src/utils/`, `tests/`, `docs/`, `knowledge/`
   Also create: `PRD.md`, `README.md`, `requirements.txt`

- [x] 2. 创建 wujin.db 数据库 Schema + 15条测试数据
   建表 products（barcode, name, spec, unit, category, brand, cost_price, sell_price, stock_qty, warehouse, updated_at）
   插入15条五金店典型测试数据（管件、紧固件、工具、电线、阀门等）

- [x] 3. 安装 Python 依赖
   `pip install fastmcp jieba pypinyin`
   确认 Python 3.10+ 可用

- [ ] 4. 编写 MCP Server 核心（mcp_server.py）
  - FastMCP 服务器 + stdio 传输
  - 7层搜索降级链（精确→FTS5→拼音→首字母→同义词→分类→AI兜底）
  - 意图展开函数（知识库关联→商品关键词）
  - 20个工具：query_product, search_products, check_stock, calculate_price, classify_category, get_alternative, get_spec_synonyms, low_stock_alert 等
  - 数据库连接池（启动时内存预热）
  - 并行搜索 + 300ms 响应保障

- [ ] 5. 创建 OpenClaw SKILL.md（laowang3-hardware）
  `plugin-skills/laowang3-hardware/SKILL.md`
  工具定义、搜索规则、调用样例、规格别名参考

- [ ] 6. 配置 QQ Bot + MCP 对接
  启用 `qqbot-channel` 技能
  配置 `mcp_client.sh` 包装脚本
  注册 `laowang3-hardware` 技能到 `openclaw.json`

- [ ] 7. 端到端测试
  QQ发"我要装修" → 收到商品推荐
  QQ发"4分不锈钢弯头有吗" → 精确返回库存价格
  QQ发"拿20个M10膨胀螺栓" → 算总价+推荐钻头
  验证响应 < 300ms
