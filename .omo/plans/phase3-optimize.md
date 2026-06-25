# Phase 3: 系统优化 + 记忆系统 + 全面测试

## 状态总览

| 任务 | 状态 | 负责人 |
|------|------|--------|
| Step 1: 模型精简 (5key/10模型) | ✅ 完成 | Sisyphus-Junior |
| Step 2: 服务器性能画像 | ✅ 完成 | Sisyphus-Junior |
| Step 5: 知识库扩充 (4→7文件) | ✅ 完成 | Sisyphus-Junior |
| Step 6: 记忆系统 + AGENTS.md更新 | ✅ 完成 | bg_782120fb / bg_f9b900ca |
| Step 7: 压力/熔断/恢复测试 | ✅ 全通过 | bg_d4925f43 |
| Step 8: Docker部署实机验证 | 🔄 运行中 bg_56442e6d | Sisyphus-Junior |
| Step 9: 数据源头清洗 (5k产品入库) | 🔄 运行中 bg_93b8af1f | Sisyphus-Junior (deep) |
| Step 10: 代码模块化拆分 | ⏳ 待启动 | Prometheus |

## 背景
- 已稳定运行：MCP Server 27工具 + QQ Bot通道 + 系统d自启
- 资源：2核CPU(~60%空闲)，1.47GB可用内存，3.9GB磁盘
- 安全并行：≤5个agent（保500MB内存余量）
- 模型链：5key×2模型 + glm-4-flash免费兜底 + deepseek付费终兜

## Step 6: 长期记忆系统（已完成 ✅）

**结果**：
- MCP Server新增4个工具（31 tools）：store_memory / recall_memory / forget_memory / list_memories
- wujin.db 新增 `memories` 表（key-value+context+timestamp）
- QQ Bot AGENTS.md 更新（147行）——含记忆使用指令
- 存→查→删→列 闭环测试全部通过

## Step 7: 全面测试（已完成 ✅）

**结果**：
- **并发压力** ✅ — 1/3/5/10路并发，100%成功率
- **工具健康** ✅ — 8个核心工具全通过
- **崩溃恢复** ✅ — PID 2799381→2812862，tmux自动重启
- 已有pytest 36/41通过（5个预存问题：工具计数旧值、fallback过激匹配、空条码处理）

## Step 8: Docker部署实机验证（运行中）

- docker-compose up -d 跑起来
- 验证MCP Server在容器内正常启动
- 验证health_check返回正常
- 记录磁盘/内存占用

## Step 9: 数据源头清洗（运行中 bg_93b8af1f）

**源文件**：
- 商品表: 11,751行（零售价/进货价/分类）
- 库存表: 11,656行（条码/库存数量/成本单价）
- 名称重叠: 5,154条（inner join）

**清洗内容**：
- 自动分类（名称关键词→电气/工具/管件等）
- 品牌识别（名称中提取品牌）
- 单位归一化（Pcs→个）
- 价格填充（空零售价→成本×1.2）
- 保留旧76条种子数据

**输出**：替换 wujin.db → 5,000+条产品

## Step 9: 代码模块化拆分

当mcp_server.py接近1000行或需要加新功能时，拆为：
```
src/
  mcp_server.py    → 入口+路由（~80行）
  tools/           → 各tool模块
    __init__.py
    search.py
    never_say_no.py
    image_search.py
    memory.py       ← 新
    product_crud.py
    health.py
  db.py            → 数据库
  config.py        → 阈值配置
```

## 安全红线
- 不改动现有27个tool的返回逻辑（只新增不减）
- 不改动wujin.db产品数据表
- 每次改动后验证health_check
- 测试不在生产负载下跑
