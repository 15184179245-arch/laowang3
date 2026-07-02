# 老王3.0 当前框架总览 (2026-06-28)

## 一、服务架构总图

```
┌─────────────────────────────────────────────────────────────────┐
│                        系统服务 (systemd)                        │
│                                                                 │
│  ┌──────────────────┐  ┌──────────────────┐  ┌───────────────┐  │
│  │  laowang3-mcp    │  │    openclaw      │  │   sakurafrp   │  │
│  │  :18766 (Python) │  │  :18789 (Node)   │  │  frpc tunnel  │  │
│  │  ~215MB / 34工具  │  │  ~353MB          │  │  ~20MB        │  │
│  │  2599行 mcp_     │  │  网关+控制面板    │  │  东京2节点    │  │
│  │  server.py       │  │  QQ/微信路由      │  │  frp-cup.com  │  │
│  └────────┬─────────┘  └────────┬─────────┘  │  :18158       │  │
│           │                     │            └───────┬───────┘  │
│           ▼                     ▼                    │         │
│  ┌────────────────────────────────────────────────────┘         │
│  │                    mihomo :7892 (SOCKS5代理)                 │
│  └─────────────────────────────────────────────────────────────┘
│                                                                 │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                    数据库                                    │ │
│  │  wujin.db (→/data/wujin.db) — 11655产品, FTS5, 17MB        │ │
│  │  laowang_app.db — 应用数据, 20KB                             │ │
│  │  query_cache.json — LLM改写缓存, 7.6KB                       │ │
│  └─────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## 二、用户访问路径

### 路径A: QQ消息
```
QQ用户 → QQ Bot → OpenClaw(:18789) → SKILL.md话术 → MCP工具(mcp_server.py) → 回复
```
- QQ Bot AppID: 1904262882 (老王), 1904391774 (test-customer)
- SKILL.md: 24行（实际），蓝图预期493行（含10模板+工具指令）
- MCP toolFilter: 5工具（缺 fast_reply, match_scenario）

### 路径B: PWA网页
```
手机/电脑浏览器 → SakuraFrp(:18158) → mihomo(:7892) → mcp_server(:18766)
  ├─ /app/index.html → Vue SPA (首页/搜索/库存/库位/营业)
  └─ /api/agent → LLM智能体 (Siliconflow DeepSeek V4)   ← 已修复
```
- PWA入口: `http://frp-cup.com:18158/app/index.html`
- 前端技术: Vue 3.5.39 + Vant 4.x + vue-router 4.6.4
- Service Worker: sw.js (缓存旧版可能出问题)

## 三、MCP Server 内部结构

| 模块 | 行数 | 说明 |
|---|---|---|
| LLM改写层 | ~60行 | Siliconflow DeepSeek V4 搜索词改写 |
| 搜索链 (7层) | ~600行 | 精准→替代→语义→同义词→分类→热门→调货 |
| 工具 (34个) | ~700行 | search_products, batch_price, never_say_no 等 |
| 知识库/场景 | ~100行 | FTS5知识查询 + 场景匹配 |
| API路由 | ~80行 | /api/agent, /api/sync, /api/sales/batch 等 |
| 静态文件服务 | ~20行 | /app/ 路径提供PWA文件 |
| 其他 (DB/缓存/工具函数) | ~1000行 | 数据库连接、缓存、校验等 |

**注意**: 虽然有34个工具声明，但只有7个是 `@mcp.tool` 修饰的MCP工具。

## 四、关键文件清单

| 文件 | 大小 | 说明 |
|---|---|---|
| `/root/.openclaw/workspace/laowang3/src/mcp_server.py` | 125KB / 2599行 | **核心** — 所有逻辑单体文件 |
| `/root/.openclaw/workspace/laowang3/src/dingtalk-app/dist/index.html` | 32KB | PWA前端入口（所有组件内联） |
| `/root/.openclaw/plugin-skills/laowang3-hardware/SKILL.md` | 24行 | OpenClaw话术指令 |
| `/root/.openclaw/openclaw.json` | 337行 | OpenClaw完整配置 |
| `/root/老王3.0/.omo/plans/LAOWANG3-BLUEPRINT.md` | 1648行 | 项目蓝图（圣经） |
| `/root/老王3.0/scripts/` | 22个脚本 | QA/运维/校验 |

## 五、当前问题

1. **mcp_server.py 单体过大** (2599行) — 一个bug全局崩溃，改一处可能影响其他
2. **SKILL.md 只有24行** — 蓝图预期的493行话术体系未实现
3. **MCP与PWA耦合** — 静态文件、API路由、MCP协议都在同一进程
4. **前端所有代码内联在index.html** — 32KB单文件，难以维护
5. **Service Worker 缓存问题** — 更新后可能缓存旧版本导致异常
6. **mihomo 依赖** — 出网依赖mihomo代理，单点故障

## 六、资源占用

| 服务 | 内存 | CPU | 磁盘 |
|---|---|---|---|
| mcp_server.py | ~215MB | 低 | 数据: 17MB |
| openclaw (Node) | ~353MB | 低 | 自身: ~50MB |
| sakurafrp (frpc) | ~20MB | 极低 | 0 |
| mihomo | ~30MB | 低 | 10MB |
| **总计** | **~618MB** | 整体低负载 | /data 剩余8.9GB |

## 七、当前认为稳定的功能

- [x] MCP Server 7/7工具正常
- [x] QQ Bot 通道
- [x] PWA页面基本展示 (首/搜/库/位/营)
- [x] 聊天智能体 (LLM powered)
- [x] 数据库 FTS5搜索
- [x] SakuraFrp 隧道公网访问
- [x] GZip压缩
- [x] 商品缓存/离线模式 (IndexedDB)
