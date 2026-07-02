# 老王3.0 — AI店员助手

## ⚡ 项目宪法（最高优先级）

```
╔══════════════════════════════════════════════════════════════════╗
║  蓝图是本项目唯一圣经。所有开发、决策、排期、上线以此为准。      ║
║  路径: /root/老王3.0/.omo/plans/LAOWANG3-BLUEPRINT.md            ║
║  当前版本: V4.3 | 工具数: 33 | 产品: 11655                      ║
║                                                                  ║
║  → 开始任何工作前，必须先读蓝图第3章（Agent执行指南）              ║
║  → 找任务读第5章，运维读第10章，不做的读第12章                    ║
║  → 修改蓝图需记录决策日志（第13章）                               ║
╚══════════════════════════════════════════════════════════════════╝
```

## 快速导航

| 你需要做什么 | 读蓝图哪里 |
|---|---|
| 接任务、干活 | 第3章 Agent执行指南（**必读**） |
| 找下一个任务 | 第5章 Phase 5 任务卡片 |
| 改代码 | 第9章 工作流程与规范 |
| 运维操作 | 第10章 运维手册 |
| 上线部署 | 第14章 上线检查清单 |
| 查风险 | 第11章 风险登记册 |
| 确认能不能做 | 第12章 不做的清单 |
| 记录决策 | 第13章 决策日志 |

## 项目定位

五金店AI店员助手 — 帮店员快速干活、少出错、多卖货。
原则：**简单够用**（SQLite > PG, systemd > Docker, QQ/微信 > 自建前端）。

## 当前状态速览

| 组件 | 状态 |
|---|---|---|
| MCP Server | 34工具, :18766, systemd active, ~106MB |
| wujin.db | 11655产品, 9资产表, FTS5+vec, 17MB (→/data/wujin.db) |
| SKILL.md | 493行, 9模板, 9推荐规则 |
| QA | 15/15通过 ✅ (含LLM改写、initials修复、colloquial增强) |
| QA Edge Cases | 20/20通过 ✅ (歪词/俗语/特殊符号1*1/楼梯空结果) |
| Phase 5 | 13/13全部完成 ✅ |
| 搜索优化 | LLM改写层(Siliconflow DS V4)、initials全前缀匹配、colloquial多值合并 |
| 磁盘 | 53%, 14GB空闲 (/data 外挂: 5%, 8.9GB空闲) |

## 关键文件速查

| 文件 | 路径 |
|---|---|
| **蓝图（宪法）** | `/root/老王3.0/.omo/plans/LAOWANG3-BLUEPRINT.md` |
| MCP Server | `/root/.openclaw/workspace/laowang3/src/mcp_server.py` |
| 数据库 | `/root/.openclaw/workspace/laowang3/data/wujin.db` (→/data/wujin.db) |
| SKILL.md | `/root/.openclaw/plugin-skills/laowang3-hardware/SKILL.md` |
| QA测试集 | `/root/老王3.0/data/qa_testset.json` |
| QA运行器 | `/root/老王3.0/scripts/qa_runner.py` |
| QA Edge测试集 | `/root/老王3.0/data/qa_testset_search_edge.json` |
| QA Edge运行器 | `/root/老王3.0/scripts/qa_search_edge.py` |
| 健康检查 | `/root/老王3.0/scripts/health_check.sh` |
| 备份脚本 | `/root/老王3.0/scripts/backup_db.sh` |
| openclaw.json | `/root/.openclaw/openclaw.json` |
| systemd | `/etc/systemd/system/laowang3-mcp.service` |
| Nginx (PWA) | `/etc/nginx/sites-available/sanxing-pwa` → `:18080` |

## 服务状态

| 服务 | 端口 | 状态 |
|---|---|---|
| Nginx (PWA) | :18080 | systemd active |

## 铁律（违反即失败）

1. **蓝图优先** — 蓝图第12章「不做的」具有最高优先级
2. **先读后写** — 改代码前先读相关文件
3. **简单够用** — 最简方案 > 最时髦方案
4. **不加注释** — 代码自解释
5. **跑QA** — 改完代码必须 `python3 /root/老王3.0/scripts/qa_runner.py`
6. **重启验证** — 改MCP后必须 `systemctl restart laowang3-mcp`
7. **两个git仓库** — mcp_server.py 用 `/root/.openclaw/workspace/laowang3/` 的 git；脚本/蓝图用 `/root/老王3.0/` 的 git
