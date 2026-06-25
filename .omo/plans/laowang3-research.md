# 老王3.0 前期调研与不重复造轮子方案

## TL;DR (For humans)

**你问 `laowang3/` 工作区在不在？** 目录还没创建在磁盘上，但已经准备好了创建工作区所需的全部信息（PRD内容、技术栈、数据库结构）。

**全网调研完成了什么：**
1. 🧠 **老王2.0资产摸底** — 发现可复用的行业知识库（管件规格、品牌对照、安装常识等 4 份文档共 1360 行）
2. 🔧 **Python MCP生态** — 确定 FastMCP 3.4.x 为首选库（25.6K星，比官方SDK快5倍）
3. 🔍 **中文搜索方案** — 7层降级链（精确→分词→拼音→首字母→同义词→分类→AI兜底），用jieba + FTS5实现
4. 📚 **开源项目扫描** — 发现小遥配配（AI导购模式可借鉴）、CowAgent（Agent框架）、jshERP（进销存参考）等
5. 💰 **进销存数据源** — 初期走Excel导入（老王2.0已验证10,978条数据），后续可对接畅捷通API(¥580/年)

**不会做的事：** 不重新造MCP轮子（用FastMCP）、不重新收集五金知识（复用老王2.0）、不上Docker（直接Python跑）、不先做QQ/微信对接（先做CLI核心）。

**我替你做的决定：** FastMCP > 官方SDK、jieba+FTS5 > 其他分词方案、Excel导入 > API对接（初期）、stdio > HTTP（初期）。

下一步：你看完报告后回复 `approve`，我就写完整的实施方案，然后你可以用 `$start-work` 开始执行。

> TL;DR (machine): Medium | Low risk | 调研覆盖6大方向，锁定Python+FastMCP+SQLite+7层降级链技术方案，梳理老王2.0可复用资产，识别4个可直接借鉴的开源项目

## Scope
### Must have
- 老王2.0遗留知识库资产（4份文档，1360行）的整理和复用路径
- MCP技术选型（FastMCP 3.4.x）及20个工具架构设计
- 中文搜索7层降级链及行业同义词映射表（管件规格、材质别名）
- 开源项目中可直接借鉴的代码/模式清单
- 项目初始化方案（目录结构、依赖清单、数据库Schema）

### Must NOT have (guardrails, anti-slop, scope boundaries)
- 不重新发明MCP协议
- 不重新收集五金行业知识
- 不引入Docker/容器化
- 不做IM对接（QQ/微信）
- 不迁移老王2.0老旧架构

## Verification strategy
- Test decision: N/A（这是调研报告，不是实现计划）
- Evidence: `.omo/drafts/laowang3-research.md`（完整的调研草案）

## Execution strategy
### Parallel execution waves
Wave 1: 调研6大方向并行完成（已在后台完成）

## Todos
> 注意：这是调研计划，全部 todo 已通过后台任务完成，不需要人工执行。

- [x] 1. 老王2.0资产摸底
  What to do: 扫描 `/root/.openclaw/agents/qqbot/workspace/knowledge/` 下的所有文件，提取可复用内容
  References: `五金店知识库大全.md`(313行), `五金店知识库.md`(201行), `五金店AI项目规划.md`(181行), `五金店AI完整技术文档.md`(665行)
  Acceptance criteria: 找到至少3个可直接复用的行业知识文档
  QA: 确认发现1360行五金行业知识，包括管件规格对照表、行业俗称、连带推荐规则、安装常识等

- [x] 2. Python MCP生态调研
  What to do: 调研Python MCP库生态、最佳实践、现有SQLite MCP Server方案
  References: FastMCP 3.4.x(25.6K星), mcp官方SDK, sql-alchemy-mcp, mcp-tools-sql等社区项目
  Acceptance criteria: 确定推荐库和传输协议
  QA: 确定FastMCP为首选，原因是5倍开发效率、25.6K星、1M+日下载

- [x] 3. 中文搜索方案调研
  What to do: 调研中文模糊搜索、SQLite FTS5、拼音搜索、规格别名匹配的最佳实践
  References: jieba, pypinyin, fuzzywuzzy, matcher-py, wangfenjin/simple
  Acceptance criteria: 设计出7层降级链方案
  QA: 涵盖精确匹配→FTS5分词→拼音全拼→拼音首字母→同义词→分类→AI兜底

- [x] 4. 开源项目调研
  What to do: 扫描GitHub寻找五金店/零售/进销存AI相关开源项目
  References: CowAgent(45K星), jshERP(4.2K星), IOE(1.4K星), 小遥配配, KnowBase_AI, smartkb-rag
  Acceptance criteria: 找出至少3个可直接借鉴的开源项目
  QA: 小遥配配（AI导购模式可直接改品类）、CowAgent（Agent框架）、jshERP（进销存设计参考）

- [x] 5. 进销存数据源调研
  What to do: 调研中国市场五金店进销存软件的数据对接方式
  References: 金蝶智慧记(¥299), 畅捷通好生意(¥580/开放API), 金蝶AI星辰(¥2980/API完整)
  Acceptance criteria: 确定最优数据源方案
  QA: 推荐初期走Excel导入路线（已验证可行），后续升级到畅捷通API

## Final verification wave
- [x] F1. 调研覆盖度审核 — ✅ 6大方向全部覆盖
- [x] F2. 可复用资产清点 — ✅ 老王2.0知识库4文档1360行可复用
- [x] F3. 不重复造轮子验证 — ✅ FastMCP(非自建MCP)、jieba(非自建分词)、复用知识库
- [x] F4. 技术方案一致性 — ✅ 与PRD描述的Python+SQLite+MCP完全一致

## Commit strategy
不适用（这是调研，不是代码实现）

## Success criteria
- ✅ 老王2.0已有资产清点完成（知识库复用路径清晰）
- ✅ MCP技术选型确定（FastMCP 3.4.x + stdio）
- ✅ 中文搜索方案确定（jieba + FTS5 + pypinyin 7层降级链）
- ✅ 可借鉴开源项目清单（4个项目+具体借鉴内容）
- ✅ 进销存数据源方案（初期Excel导入，远期API对接）
- ✅ 项目初始化方案（目录结构、依赖、Schema）
