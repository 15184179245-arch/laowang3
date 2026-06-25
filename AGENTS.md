# 老王3.0 - AI店员助手 (蓝图V2)

## 定位
五金店AI店员助手 — 帮店员快速干活、少出错、多卖货。
原则：简单够用。

## 当前状态 (2026-06-25 审计后)

### 运行中
- MCP Server: 33工具, streamable-http:8766, systemd active (348MB RSS)
- wujin.db: 11655产品 + 9张资产表 + FTS5索引 + 向量索引(45%覆盖)
- SKILL.md: 493行, 9回复模板 + 9推荐规则 + 场景策略
- meta.json: 引用wujin MCP
- openclaw.json: streamable-http:8766, laowang3-hardware已启用
- QQ/微信通道: 已配置但未端到端验证

### 数据库资产（已从SQLite加载到运行内存）
- TYPO_CORRECTIONS: 错别字131条 (硬编码28 + DB加载103)
- HOMOPHONE_CORRECTIONS: 同音字69条 (硬编码22 + DB加载47)
- PINYIN_CORRECTIONS: 拼音51条 (硬编码39 + DB加载12)
- SYNONYM_MAP: 标准→相关 硬编码
- SYNONYM_EXPANSIONS: 口语→标准 硬编码 (通过_expand_colloquial() + _expand_search()双通道)

### 最新修复 (2026-06-25 09:47)

#### 代码修复（P0/P1）
1. **监视器修复**：`_ok()`/`_err()` 现在正确计数请求和错误，`_metrics_lock` 线程安全
2. **同义词系统**：函数名冲突已修复（`_expand_colloquial()` 口语→标准, `_expand_search()` 双通道扩展）
3. **拼音缓存**：加 `_cache_lock` 线程锁 + 10000条LRU上限（解决无限增长内存泄漏）
4. **SQLite Busy Timeout**：`PRAGMA busy_timeout=5000` 防止并发写冲突
5. **health_check**：tools_count=33 (原31), 返回 requests_total/errors_total
6. **死import清除**：移除 numpy(+60MB)/functools/signal
7. **db_warmup**：移至 main() 内，不再模块导入时运行
8. **日志系统**：RotatingFileHandler, 10MB轮转, 保留5份
9. **DB纠错加载**：启动时从 typo_mappings/homophone_mappings/pinyin_mappings 表加载到内存字典

#### 运维修复
10. **health_check.sh**：改为端口检测(ss -tlnp)，不再是curl+false restart
11. **crontab**：从11条精简到4条，移除所有tmux过时检查
12. **WAL截断**：`PRAGMA wal_checkpoint(TRUNCATE)` → 21.3MB→正常
13. **stale备份清理**：删除 13.9MB 旧备份文件

### Phase 5 完成项 (2026-06-25 10:15)

| # | 任务 | Phase | 状态 |
|---|------|-------|------|
| ✅ | P0-P1 MCP Server代码修复 (监视器/同义词/拼音/import/日志) | 审计 | 完成 |
| ✅ | DB纠错数据从SQLite加载到内存 (typo/homophone/pinyin) | 修复 | 完成 |
| ✅ | health_check.sh增强 (进程/端口/DB/内存 4项检查) | 5.11 | 完成 |
| ✅ | backup_db.sh + crontab (每日3am, 保留14天, 首次备份17MB) | 5.5 | 完成 |
| ✅ | journald配置 (500M上限, 30天轮转) | 5.3 | 完成 |
| ✅ | QA测试集 + 运行器 (15用例, 15/15通过) | 5.8 | 完成 |
| ✅ | 磁盘清理: 90%→84% (4.9GB空闲) | 运维 | 完成 |
| ✅ | 蓝图V3更新: numpy移除, 状态同步 | 文档 | 完成 |
| ✅ | QA增加expected_tool校验 (TOOL_NAMES字典) | 5.8 | 完成 |
| ✅ | 1.7工具名7项对齐代码 (query_product/batch_price/low_stock_alert等) | 审计 | 完成 |
| ✅ | SKILL.md JSON注释块修复 + 模板数/推荐规则数修正 | 审计 | 完成 |

### 遗留差距 (更新)
| # | 差距 | 优先级 |
|---|------|--------|
| G1 | QQ通道需端到端验证 (appId已配, 需真实消息) | P0 |
| G2 | products.spec 100%空 (11655条) | P1 |
| G3 | products.location 99.9%空 | P1 |
| G4 | vec0向量索引覆盖率不足 (45%) | 5196/11655有向量, 部分产品因 TEXT(32768) 转为 BLOB 而索引失败, 语义搜索降级 | P1 |
| G5 | 无使用量统计 (usage_stats表未建) | P1 |
| G6 | 无API限流 (RateLimiter未实现) | P2 |
| G7 | 无LLM成本跟踪 | P2 |
| G8 | SKILL.md无自动校验 | P1 |
| G9 | 无性能基准脚本 | P2 |
| G10 | synonym_groups未用于搜索 | P2 |
| G11 | knowledge_base_fts无触发器 | P2 |

### 关键文件
- MCP Server: `/root/.openclaw/workspace/laowang3/src/mcp_server.py` (1987行, 33工具, 全部P0/P1已修复)
- 数据库: `/root/.openclaw/workspace/laowang3/data/wujin.db` (17MB + WAL)
- SKILL.md: `/root/.openclaw/plugin-skills/laowang3-hardware/SKILL.md` (493行)
- 蓝图V3: `/root/老王3.0/.omo/plans/LAOWANG3-BLUEPRINT.md`
- openclaw.json: `/root/.openclaw/openclaw.json` (QQ appId=1904262882已配)
- QA测试集: `/root/老王3.0/data/qa_testset.json` (15/15通过)
- QA运行器: `/root/老王3.0/scripts/qa_runner.py`
- 备份: `/root/老王3.0/scripts/backup_db.sh` (每日3am cron, 保留14天)
- 健康检查: `/root/老王3.0/scripts/health_check.sh` (4项检查)
- systemd: `/etc/systemd/system/laowang3-mcp.service`

### 运行状态
- MCP Server: active, 端口8766监听, ~345MB RSS
- 数据库: 11655产品, 纠错数据已在内存 (227错别字/104同音/84拼音, 含硬编码)
- cron: 5条 (健康检查每分钟 + 备份3am + session清理3am + mihomo订阅)
- 磁盘: 25G/29G (84%), 4.9GB空闲

### 下步优先
1. QQ通道端到端验证 (P0) — 发真实QQ消息给机器人
2. 补充products.spec数据 (P1) — 同名不同规格可区分
3. 修复vec0向量索引 (P1) — UNIQUE约束冲突
4. 实现使用量统计 (P1) — usage_stats表
5. 实现SKILL.md校验脚本 (P1)
