# laowang3-dingtalk-app - Work Plan

## TL;DR (For humans)

**What you'll get:** 一个在钉钉里用的老王助手。所有产品数据缓存在你手机上，查货/扫码/查价不用联网，秒出结果。AI功能分两种——搜索页面自带"mini老王"快速回答，还有"全局老王"完整对话窗口随时呼叫。记账离线也能记，有网自动上传。每天凌晨自动从管家婆后台下载最新库存。

**Why this approach:** 最少代码量——不建新服务器，不写复杂API，不碰管家婆系统。MCP Server加3个接口 + 一个HTML页面就搞定。产品数据缓存在手机上，大部分功能离线可用。

**What it will NOT do:** 不往管家婆回写任何数据。不连BearPOS收银端。不影响现有的QQ/微信群机器人。不做进销存。

**Effort:** Medium（预计3-4周工期）
**Risk:** Low — 不改现有功能，只新增，跑不了就回滚
**Decisions to sanity-check:** (1) 推翻蓝图第12章"不做自建前端"的约定——你作为项目负责人已批准。 (2) 产品数据全量缓存到员工手机上——不依赖服务器。

Your next move: 确认计划没问题后，说 "好" 或 "开工"，我派工执行。

---

> TL;DR (machine): Medium effort ~3 waves, low risk. Extend MCP Server with 3 REST endpoints + StaticFiles mount. Build Vue 3 + Vant SPA with IndexedDB product cache, local search, 全局老王 chat window, mini老王 inline AI, offline sales queue. Playwright CSV import cron. Nginx reverse proxy for HTTPS.

## Scope
### Must have
- DingTalk H5微应用 single-page frontend (Vue 3 + Vant)
- Client-side IndexedDB product cache (~11655 products, ~5MB)
- Local offline search: barcode, name fuzzy, category, spec
- Barcode scanning via dd.scan()
- 全局老王 chat window: full conversation, session memory, global floating button
- Mini老王: inline AI response within search results
- Daily Playwright CSV import from 管家婆 admin backend
- Sales recording with offline queue → batch upload
- Inventory alerts (from cached data, computed client-side)
- Location management (from cached data, with local update)
- Daily sales total report
- DingTalk 免登 (dd.requestAuthCode + server exchange)
- Nginx reverse proxy with HTTPS

### Must NOT have (guardrails, anti-slop, scope boundaries)
- ❌ No write-back to 管家婆 system
- ❌ No BearPOS integration
- ❌ No real-time inventory (daily batch only)
- ❌ No user permission/role system
- ❌ No push notifications
- ❌ No native iOS/Android apps
- ❌ No Docker/k8s
- ❌ No modification to existing MCP tools — only ADD 3 custom routes + 1 uvicorn startup change
- ❌ No new Python dependencies beyond what's already in the project
- ❌ No offline mode disabled — offline IS the primary mode

## Verification strategy
> Zero human intervention - all verification is agent-executable.
- Test decision: tests-after (verify each component independently)
- Framework: `bash` for server endpoints (curl), Playwright for frontend, pytest for import script
- Evidence: .omo/evidence/task-N-laowang3-dingtalk-app.{txt,json}

## Execution strategy
### Parallel execution waves
Wave 1: Server-side foundation (C1, C2 — independent of frontend)
Wave 2: Frontend core (C3, C4, C5 — depends on Wave 1 for endpoint contracts)
Wave 3: Business features + deployment (C6 — depends on Wave 2)

### Dependency matrix
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1. MCP Server REST endpoints + StaticFiles | — | 2, 3, 4, 5 | — |
| 2. Playwright CSV import + sync system | — | 3 | 1 |
| 3. Vue SPA: IndexedDB cache + local search | 1 | 4, 5, 6, 7 | — |
| 4. Vue: 全局老王 chat window | 1, 3 | — | 5, 6 |
| 5. Vue: Mini老王 inline in search | 1, 3 | — | 4, 6 |
| 6. Sales recording + offline queue | 1, 3 | — | 4, 5 |
| 7. Inventory alerts + location management | 3 | — | 4, 5, 6 |
| 8. Nginx + HTTPS + DingTalk registration | 1, 2, 3 | 9 | — |
| 9. DingTalk 免登 integration | 1, 8 | 10 | — |
| 10. Final integration & deployment | ALL | — | — |

## Todos
> Implementation + Test = ONE todo. Never separate.

- [x] 1. Add REST endpoints + StaticFiles mount to MCP Server
  What to do / Must NOT do: Modify `/root/.openclaw/workspace/laowang3/src/mcp_server.py`:
  1. Change server startup from `mcp.run(transport="streamable-http", host="0.0.0.0", port=8766)` to use `mcp.http_app()` mounted in a Starlette app with StaticFiles
  2. Add `@mcp.custom_route` for 5 endpoints:
     - `GET /api/sync` — returns product data JSON with version hash. Query param `?since=version` returns incremental. Response: `{"version": "20260627-1", "data": [...], "full_sync_required": bool}`
     - `POST /api/agent` — accepts `{"messages": [{"role": "user", "content": "..."}], "session_id": "..."}`. Returns `{"response": "...", "products": [...], "session_id": "..."}`. Must reuse MCP Server's existing `_llm_rewrite` and search functions internally.
     - `POST /api/sales/batch` — accepts `{"sales": [{"barcode": "...", "qty": 1, "price": 10.0, "timestamp": "..."}]}`. Appends to sales table in new `laowang_app.db`.
     - `POST /api/auth/exchange` — accepts `{"authCode": "..."}`. Calls DingTalk API to exchange auth code for user info. Returns `{"userId": "...", "name": "..."}`. (Used by Task 8 免登 flow.)
     - `POST /api/locations/batch` — accepts `{"updates": [{"barcode": "...", "location": "..."}]}`. Updates product locations in `laowang_app.db` locations table. (Used by Task 6 location sync.)
  3. Mount Starlette StaticFiles at `/app` serving the Vue SPA dist directory.
  4. Add CORS middleware allowing DingTalk origin(s).
  5. Must NOT modify any existing MCP tool logic. Must NOT break existing `/mcp` endpoint.
  
   Note 2026-06-27: User deferred Task 2 (管家婆 CSV import). /api/sync will read from existing wujin.db instead of laowang_app.db. This does NOT block any other task.
 
   Parallelization: Wave 1 | Blocked by: — | Blocks: 3, 4, 5, 6
 
   References (executor has NO interview context - be exhaustive):
   - Existing MCP Server: `/root/.openclaw/workspace/laowang3/src/mcp_server.py` — read lines 2390-2409 (server startup). The FastMCP instance is at line 805.
   - FastMCP docs from research: `@mcp.custom_route(path, methods)` decorator on async functions that accept Starlette `Request` and return `Response`. Also `mcp.http_app()` returns the ASGI app for mounting.
   - Starlette StaticFiles: `from starlette.staticfiles import StaticFiles` + `from starlette.applications import Starlette` + `from starlette.routing import Mount, Route`
   - Starlette lifespan: when mounting, MUST pass `lifespan=mcp_app.lifespan` for streamable-http to work.
   - Server startup change: from `mcp.run()` to `uvicorn.run(app, host="0.0.0.0", port=8766)`
   - Draft decisions: /root/老王3.0/.omo/drafts/laowang3-dingtalk-app.md
   - CORS: `from starlette.middleware.cors import CORSMiddleware` — add origins matching DingTalk security domain
   - Sync data source: `wujin.db` (existing, at `/root/.openclaw/workspace/laowang3/data/wujin.db`). Query all products, generate version hash. Use `products_ext` table for full product data with images.
   
   Acceptance criteria (agent-executable):
   1. `curl -s http://localhost:8766/api/sync | python3 -c "import sys,json; d=json.load(sys.stdin); assert 'version' in d and 'data' in d and len(d['data']) > 10000"`
   2. `curl -s -X POST http://localhost:8766/api/agent -H 'Content-Type: application/json' -d '{"messages":[{"role":"user","content":"水龙头"}]}' | python3 -c "import sys,json; d=json.load(sys.stdin); assert 'response' in d"`
   3. `curl -s -X POST http://localhost:8766/api/sales/batch -H 'Content-Type: application/json' -d '{"sales":[{"barcode":"123","qty":1,"price":10,"timestamp":"2026-06-27T10:00:00"}]}' | python3 -c "import sys,json; assert json.load(sys.stdin).get('success')"`
   4. `curl -s -X POST http://localhost:8766/api/auth/exchange -H 'Content-Type: application/json' -d '{"authCode":"test"}' | python3 -c "import sys,json; assert json.load(sys.stdin).get('userId')"` (will fail gracefully without real DingTalk, but must return JSON with userId/name fields)
   5. `curl -s -X POST http://localhost:8766/api/locations/batch -H 'Content-Type: application/json' -d '{"updates":[{"barcode":"123","location":"A1"}]}' | python3 -c "import sys,json; assert json.load(sys.stdin).get('success')"`
   6. `curl -s -o /dev/null -w "%{http_code}" http://localhost:8766/app/` → 200
   7. Existing MCP still works: `curl -s -X POST http://localhost:8766/mcp -H 'Content-Type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}' | grep -q "search_products"`
   8. CORS headers present: `curl -s -D - -o /dev/null -X OPTIONS http://localhost:8766/api/sync -H 'Origin: https://your-server.com' | grep -i "access-control-allow-origin"`
   
   QA scenarios (name the exact tool + invocation):
   - happy: curl each endpoint, verify 200 + correct JSON structure. Evidence in .omo/evidence/task-1-laowang3-dingtalk-app.txt
   - failure: POST /api/agent with empty messages → expect 400 or graceful error. POST /api/sales/batch with missing fields → expect validation error. POST /api/auth/exchange with missing authCode → expect 400.
   
   Commit: Y | feat(server): add REST sync/agent/auth/locations endpoints + StaticFiles mount for DingTalk H5 app

- [ ] 2. Playwright CSV import script + versioned data sync system
  What to do / Must NOT do: Create `/root/老王3.0/scripts/import_grasp_csv.py`:
   ⚠️ NOTE 2026-06-27: This task is DEFERRED per user decision. Existing product data (11655 items in wujin.db) is sufficient. Resolve this task when user provides 管家婆 admin URL, login credentials (or test account), and a sample CSV. Worker: when revisiting, uncomment the acceptance criteria below and implement.
   
   1. Use Playwright to log into 管家婆 admin backend and download stock CSV. This requires configurable credentials (store in env or config file, NOT hardcoded).
  2. Parse CSV columns: barcode, name, spec, category, cost_price, sell_price, stock_qty, unit.
  3. Check for schema changes: expected columns vs actual CSV columns → log warning if mismatch, use best-effort parse.
  4. Store parsed data in `laowang_app.db` in a `products` table alongside `sync_metadata` table that tracks version hash and timestamp.
  5. Generate a content-addressable version hash (SHA256 of sorted product list) for the sync API.
  6. Handle Playwright login: handle CAPTCHA by logging a warning "MANUAL LOGIN REQUIRED" and failing gracefully — do NOT auto-retry on auth failures.
  7. Create systemd timer `laowang3-import-grasp.timer` + service `laowang3-import-grasp.service` that runs daily at 3:00 AM.
  8. Log all failures to syslog and leave stale data intact (never wipe DB on failure).
  9. Must NOT import duplicate rows. Use barcode as unique key, UPSERT on conflict.
  
  Parallelization: Wave 1 | Blocked by: — | Blocks: 3

  References (executor has NO interview context - be exhaustive):
   - Playwright is installed globally via pip: `python3 -c "import playwright; print(playwright.__version__)"` → 1.49.1. Browser is Chromium (`playwright install chromium` has already been run). Test: `python3 -m playwright --version` → should print version.
  - Existing backup script pattern: `/root/老王3.0/scripts/backup_db.sh` — reference for systemd timer/service structure
  - Existing systemd service: `/etc/systemd/system/laowang3-mcp.service` — reference for service file format
  - Data source: user said they can download CSV from 管家婆 admin backend (admin panel with login, export CSV button)
  - Draft decisions: daily sync at 3am
  - DB schema for laowang_app.db: `products(barcode TEXT PRIMARY KEY, name TEXT, spec TEXT, category TEXT, cost_price REAL, sell_price REAL, stock_qty INTEGER, unit TEXT, updated_at TEXT)`. `sync_metadata(version TEXT, updated_at TEXT, record_count INTEGER)`

  Acceptance criteria (agent-executable):
  1. `python3 -c "import sqlite3; c=sqlite3.connect('/root/.openclaw/workspace/laowang3/data/laowang_app.db'); print(c.execute('SELECT COUNT(*) FROM products').fetchone()[0])"` → > 0 after import
  2. `python3 -c "import sqlite3; c=sqlite3.connect('/root/.openclaw/workspace/laowang3/data/laowang_app.db'); r=c.execute('SELECT version FROM sync_metadata ORDER BY updated_at DESC LIMIT 1').fetchone(); assert r and len(r[0]) == 64"`
  3. `systemctl is-enabled laowang3-import-grasp.timer` → enabled
  4. Run script with PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 and test CSV parsing with a mock CSV file
  5. Re-run import with same data → no duplicate rows (verify COUNT stays same after second run)
  
  QA scenarios:
  - happy: mock CSV with 100 rows → verify all rows imported, version hash is 64-char hex
  - failure: empty CSV → verify graceful handling, log warning, no crash
  - failure: missing column CSV → verify best-effort parse with warning log
  - failure: network/auth failure → verify stale data remains, no DB wipe
  
  Commit: Y | feat(import): add Playwright CSV import from 管家婆 + versioned sync system

- [x] 3. Vue 3 SPA: IndexedDB cache + local search engine
  What to do / Must NOT do: Create `/root/.openclaw/workspace/laowang3/src/dingtalk-app/` with Vue 3 + Vant project:
  1. Set up Vue 3 project with Vite + Vue Router + Vant 4. Use CDN for initial development to avoid build step (single HTML file with `<script type="module">`). Move to Vite build for production.
  2. On app load: call `GET /api/sync` to check data version. Compare with IndexedDB stored version. If different, download full data and store in IndexedDB using `idb-keyval` or raw IndexedDB API.
  3. Implement local search engine with `minisearch` library: index products by name, barcode, spec, category. Support fuzzy search.
  4. Search UI: search bar with autocomplete, results as Vant Card list, tapping shows product detail (price, stock, location, spec).
  5. Barcode scan button triggers `dd.scan({ type: 'bar' })` → looks up barcode in local IndexedDB → shows product detail.
  6. Category browse: grid of category buttons → filters local cache.
  7. Must NOT rely on server for product search. Must work offline after initial data load.
  8. Must handle IndexedDB storage quota exceeded (catch error, show message, offer to clear cache).
  
  Parallelization: Wave 2 | Blocked by: 1, 2 | Blocks: 4, 5, 6, 7

  References (executor has NO interview context - be exhaustive):
  - Vant 4 components: https://vant-ui.github.io/vant/#/en-US — Cell, Card, Search, Grid, Dialog, Button, Tabbar
  - minisearch: https://github.com/lucaong/minisearch — ~6KB, supports fuzzy, prefix, boost fields
  - IndexedDB API: `window.indexedDB` or `idb-keyval` npm package for simpler key-value storage
  - Product data schema (from wujin.db): name, spec, barcode, cost_price, sell_price, unit, category, location, stock_qty
  - Data volume: ~11655 products × ~300 bytes = ~3.5MB JSON → fits easily in IndexedDB (50MB+ typical limit)
  - DingTalk H5 JSAPI: dd.scan() docs at https://developers.dingtalk.com/document/development/jsapi-scan
  
  Acceptance criteria (agent-executable):
  1. Load page → verify IndexedDB populated (check via browser DevTools or programmatic access)
  2. Search "水龙头" → verify results appear from local cache (disconnect network, search again → still works)
  3. Scan barcode → verify product detail page shows correct product matching barcode
  4. Category browse → verify filtered product list returns
  5. Verify search is instant (<100ms after initial load) by measuring time
  6. Full offline: load data once, disconnect network, full search/scan/browse cycle works
  
  QA scenarios:
  - happy: full search → browse → scan → detail flow works offline
  - failure: IndexedDB quota exceeded → show user-friendly error, offer clear cache
  - failure: first load with no network → show "首次使用需要网络" message
  
  Commit: Y | feat(frontend): Vue 3 + Vant SPA with IndexedDB cache and local search

- [x] 4. Vue: 全局老王 chat window
  What to do / Must NOT do: Create a global chat window component within the Vue SPA:
  1. A floating action button (Vant FlottingPanel or custom) that opens a full-height chat drawer/overlay.
  2. Chat UI: messages list (user bubbles + assistant bubbles), text input at bottom, send button.
  3. On send: call `POST /api/agent` with `{"messages": [{"role": "user", "content": "..."}], "session_id": "..."}`.
  4. Maintain `session_id` in localStorage — pass to /api/agent for conversation continuity.
  5. Streaming response: use SSE or chunked response to show typing effect. If not feasible, show "老王正在思考..." then full response.
  6. When AI response contains product suggestions (from `/api/agent` response's `products` field), render them as clickable product cards inline.
  7. Mini老王 (inline in search results): when search returns results AND user's query looks like a question (contains "怎么", "如何", "什么", "?"), compact AI response appears above search results as a Vant NoticeBar or Collapse panel. Sends query to same /api/agent but with `mode: "mini"` for shorter response.
  8. Must NOT block the main UI — chat opens as overlay/drawer, not navigation.
  9. Must debounce rapid sends (1s cool-down).
  
  Parallelization: Wave 2 | Blocked by: 1, 3 | Blocks: — (can parallel with 5, 6)

  References (executor has NO interview context - be exhaustive):
  - Vant components: ActionSheet, Popup, Dialog, Cell, Button, Field, NoticeBar, Collapse
  - /api/agent endpoint contract: POST body `{"messages": [{"role": "user", "content": "..."}], "session_id": "optional", "mode": "full"|"mini"}`. Response: `{"response": "text", "products": [{"name": "...", "barcode": "...", "price": ...}], "session_id": "...", "mode": "...", "suggestions": [...]}`
  - conversation_history in localStorage: store last N messages (max 20) per session_id to maintain context
  - Session management: generate UUID session_id on first open, store in localStorage, send with every /api/agent call
  
  Acceptance criteria (agent-executable):
  1. Click floating button → chat drawer opens
  2. Type "水龙头漏水" → send → AI response appears in chat bubble
  3. Follow-up "多少钱" → response references previous context (shows conversation continuity)
  4. If response has products → product cards are rendered and clickable
  5. Search "水龙头漏水怎么办" → mini老王 appears above search results (compact)
  6. Session persists across page reloads (check localStorage)
  7. Rapid sends (>1/sec) → only last one goes through
  
  QA scenarios:
  - happy: full chat conversation with product suggestions, click product → navigate to detail
  - happy: mini老王 appears in search results for question-like queries
  - failure: /api/agent timeout → show "老王思考太久，再试一次" with retry button
  - failure: empty response → show friendly fallback
  
  Commit: Y | feat(frontend): add 全局老王 chat window + mini老王 inline AI

- [x] 5. Sales recording with offline queue + batch upload
  What to do / Must NOT do: Add sales recording feature to the Vue SPA:
  1. "快速记账" page or button: scan barcode (or search product) → tap "记一笔" → confirm qty + price → save.
  2. Sales records stored in IndexedDB local queue (not on server yet).
  3. When online (detect by navigator.onLine + periodic check), flush queue to `POST /api/sales/batch`:
     - Send up to 50 records at a time
     - On success: remove from local queue
     - On failure: keep in queue, retry on next online check or manual retry
  4. "今日营业" page: show today's total sales (from local queue + already-uploaded records fetched from server).
  5. Handle edge case: phone lost — data in local queue not uploaded yet (acceptable, store policy).
  6. Must NOT require server for basic usage. User can record sales entirely offline.
  
  Parallelization: Wave 3 | Blocked by: 1, 3 | Blocks: — (can parallel with 4, 6)

  References (executor has NO interview context - be exhaustive):
  - /api/sales/batch endpoint contract: POST body `{"sales": [{"barcode": "...", "qty": 1, "price": 10.0, "timestamp": "..."}]}`, Response: `{"success": true, "accepted": 1}`
  - navigator.onLine: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine
  - IndexedDB queue pattern: https://developers.google.com/web/fundamentals/primers/service-workers#cache_and_return_requests
  - User confirmed: "只看门店自己的流水" — sales are for store's own records only
  
  Acceptance criteria (agent-executable):
  1. Search product → tap "记一笔" → enter qty + price → saved to local IndexedDB
  2. Go offline → record sale → verify stored in local queue
  3. Go online → verify queue flushed to server (check /api/sales/batch was called)
  4. "今日营业" page shows correct total from local + server sales
  5. Queue retries on failure (mock /api/sales/batch failure → verify retry)
  
  QA scenarios:
  - happy: record sale offline → go online → syncs → appears in daily total
  - failure: /api/sales/batch returns error → sale stays in queue, visible in local total
  - failure: rapid duplicate sales (tap twice) → debounce or deduplicate
  
  Commit: Y | feat(frontend): add offline-first sales recording with batch upload

- [x] 6. Inventory alerts + location management from local cache
  What to do / Must NOT do: Add inventory and location features:
  1. "库存预警" page: from local cached product data, show products where `stock_qty < threshold`. Default threshold = 5. Allow per-product threshold override stored in IndexedDB.
  2. "库位管理" page: show all locations with product counts. Search/filter by location. From cached data — no server needed.
  3. When user updates a product's location, save to IndexedDB and queue for server sync (similar to sales queue).
  4. "附近库存" feature: show products in same location area (e.g., same aisle).
  
  Parallelization: Wave 3 | Blocked by: 3 | Blocks: — (can parallel with 4, 5)

  References (executor has NO interview context - be exhaustive):
  - Product location field: every product has a `location` field (e.g., "A-1-2-3" = aisle-section-shelf-position)
  - Threshold default: 5 units (typical hardware store convention)
  - Vant components: Cell, Card, Tag, Badge, Search, IndexBar
  
  Acceptance criteria (agent-executable):
  1. "库存预警" shows products with stock < 5 (or custom threshold)
  2. "库位管理" lists all locations with product counts
  3. Update a product's location → change persists in IndexedDB
  4. "附近库存" shows products in same area
  
  QA scenarios:
  - happy: all inventory/location data available offline from cache
  - failure: no products below threshold → show "库存充足" empty state
  
  Commit: Y | feat(frontend): add inventory alerts + location management from local cache

- [ ] 7. Nginx reverse proxy + HTTPS + DingTalk security domain
  What to do / Must NOT do: Set up production-facing infrastructure:
  1. Install/configure Nginx on the server to:
     - Listen on port 443 (HTTPS) with SSL certificate
     - Proxy `/api/` and `/mcp/` to `http://localhost:8766`
     - Serve `/app/` static files OR proxy to MCP Server
  2. Obtain SSL certificate via Let's Encrypt / certbot (or use existing if available).
  3. Create/renew script for certbot auto-renewal.
  4. Document DingTalk H5微应用 registration steps:
     - Create enterprise internal app in DingTalk Developer Console
     - Add H5微应用 capability
     - Set homepage URL to `https://your-server.com/app/index.html`
     - Configure HTTP security domain: `https://your-server.com`
     - Configure OAuth callback domain if needed
     - Set app visibility to store staff only
  5. Must NOT expose MCP Server directly to internet (only through Nginx reverse proxy).
  6. Must NOT hardcode domain name — use a config file or env variable.
  
  Parallelization: Wave 4 | Blocked by: 1, 2, 3 | Blocks: 8

  References (executor has NO interview context - be exhaustive):
  - Nginx reverse proxy config: similar to existing systemd unit pattern
  - Let's Encrypt: certbot for SSL, auto-renewal via systemd timer
  - DingTalk docs: https://developers.dingtalk.com/document/orgapp/create-and-publish-your-first-web-app-h5-micro-app
  - Existing server: disk 53% (14GB free), same machine as MCP Server
  - Security domain must be set BEFORE the mini-program can access it (from bg_f72565c1)
  
  Acceptance criteria (agent-executable):
  1. `curl -s -o /dev/null -w "%{http_code}" https://your-server.com/app/` → 200
  2. `curl -s -o /dev/null -w "%{http_code}" https://your-server.com/api/sync` → 200
  3. `curl -s -o /dev/null -w "%{http_code}" https://your-server.com/mcp` → 200 (MCP POST endpoint responds)
  4. SSL expiry check: `openssl s_client -connect your-server.com:443 -servername your-server.com </dev/null 2>/dev/null | openssl x509 -noout -enddate` → expires > 30 days
  5. certbot renew dry-run: `certbot renew --dry-run` → success
  
  QA scenarios:
  - happy: full request flow HTTPS → Nginx → MCP Server → response returns
  - failure: SSL cert expired → Nginx returns error, needs renewal
  
  Commit: Y | feat(infra): add Nginx reverse proxy + HTTPS + DingTalk registration docs

- [ ] 8. DingTalk 免登 integration
  What to do / Must NOT do: Implement DingTalk login-free authentication:
  1. Frontend: Call `dd.requestAuthCode({ corpId: "..." })` on app load (from DingTalk JSAPI).
  2. Frontend: Send auth code to server at `POST /api/auth/exchange` with `{"authCode": "..."}`.
  3. Server: Receive auth code → call DingTalk API to get user info:
     - Get access_token using Client ID + Client Secret (store in env, NOT hardcoded)
     - Call `https://oapi.dingtalk.com/user/getUserToken` or `/v1.0/oauth2/userAccessToken` with authCode
     - Return `{"userId": "...", "name": "...", "avatar": "..."}`
  4. Frontend: Store user info in IndexedDB. Pass `userId` in subsequent API calls.
  5. Must work with `dd.requestAuthCode()` (H5微应用 version), NOT `dd.getAuthCode()` (mini-program version).
  6. Must handle auth code expiration (5-min TTL) gracefully and retry.
  7. Must NOT require user to manually log in.
  
  Parallelization: Wave 4 | Blocked by: 1, 7 | Blocks: 9

  References (executor has NO interview context - be exhaustive):
  - H5微应用 免登: dd.requestAuthCode() docs at https://developers.dingtalk.com/document/development/jsapi-request-auth-code
  - Server-side token exchange: DingTalk OAuth API docs
  - CorpId is available from DingTalk admin console
  - Client ID + Client Secret from DingTalk app credential page
  - Auth code is valid for 5 minutes, single-use (from bg_f72565c1)
  
  Acceptance criteria (agent-executable):
  1. Frontend detects DingTalk runtime → calls dd.requestAuthCode() → gets auth code
  2. Server POST /api/auth/exchange with valid authCode → returns user info JSON
  3. Frontend stores userId → includes in subsequent API calls
  4. Auth code expired → frontend retries with new code
  
  QA scenarios:
  - happy: full 免登 flow works in DingTalk app
  - failure: outside DingTalk (browser dev) → show mock/demo data, "请在钉钉内打开"
  - failure: invalid auth code → server returns 401, frontend retries
  
  Commit: Y | feat(auth): add DingTalk 免登 integration (dd.requestAuthCode + server exchange)

- [ ] 9. Final integration, testing, and deployment
  What to do / Must NOT do: End-to-end verification and go-live:
  1. Run all previous acceptance criteria end-to-end.
  2. Test on actual DingTalk app (not browser dev):
     - Use DingTalk intranet penetration tool for testing: `./ding -config=./ding.cfg -subdomain=laowang 8766`
     - Verify dd.scan(), dd.requestAuthCode() work in DingTalk webview
  3. Create dingtalk-h5-app.md documentation in .omo/ with:
     - Setup steps (Nginx, SSL, DingTalk registration, cron)
     - Architecture overview (client-cache, endpoints, data flow)
     - Maintenance guide (CSV import failures, cache clearing, version updates)
  4. Verify existing QQ/WeChat channels still work (run QA: `python3 /root/老王3.0/scripts/qa_runner.py`)
  5. Verify MCP Server restart: `systemctl restart laowang3-mcp` → both /mcp and /api/* still respond
  6. Must NOT break existing system. Run all existing QA tests before declaring done.
  
  Parallelization: Wave 4 | Blocked by: ALL (run last) | Blocks: —

  References (executor has NO interview context - be exhaustive):
  - QA script: `/root/老王3.0/scripts/qa_runner.py`
  - QA edge: `/root/老王3.0/scripts/qa_search_edge.py`
  - Health check: `/root/老王3.0/scripts/health_check.sh`
  - DingTalk intranet penetration: https://developers.dingtalk.com/document/resourcedownload/http-intranet-penetration
  - MCP Server restart: `systemctl restart laowang3-mcp`
  
  Acceptance criteria (agent-executable):
  1. `python3 /root/老王3.0/scripts/qa_runner.py` — all 15/15 pass
  2. `python3 /root/老王3.0/scripts/qa_search_edge.py` — all 20/20 pass
  3. `curl -s http://localhost:8766/api/sync | python3 -c "..."` — sync endpoint works
  4. `curl -s -X POST http://localhost:8766/api/agent -d '...'` — agent endpoint works
  5. DingTalk intranet tunnel works (verified manually or via Playwright automation)
  6. `systemctl is-active laowang3-mcp` — service running
  7. `systemctl is-active laowang3-import-grasp.timer` — timer active
  
  QA scenarios:
  - happy: full system works — MCP + REST + DingTalk app all functional
  - failure: DingTalk JSAPI not available (browser) → app shows "请在钉钉中打开" gracefully
  
  Commit: Y | chore(deploy): final integration testing + documentation + go-live

## Final verification wave
> Runs in parallel after ALL todos. ALL must APPROVE. Surface results and wait for the user's explicit okay before declaring complete.
- [ ] F1. Plan compliance audit: verify every acceptance criterion is met, no scope creep
- [ ] F2. Code quality review: verify MCP Server changes don't break existing tools, no hardcoded secrets in code
- [ ] F3. Real manual QA: open DingTalk H5 app, test full flow (search → scan → AI chat → sales record → daily total)
- [ ] F4. Scope fidelity: verify NOTHING in Must Not Have was implemented

## Commit strategy
- One commit per todo, following conventional commits format
- MCP Server changes commit to `/root/.openclaw/workspace/laowang3/` git repo
- Scripts/documentation commits to `/root/老王3.0/` git repo
- Frontend code (Vue SPA) lives under MCP Server workspace, committed there
- Each commit message format: `type(scope): description`
  - `feat(server): add REST sync/agent/sales endpoints`
  - `feat(import): add Playwright CSV import from 管家婆`
  - `feat(frontend): Vue 3 + Vant SPA with IndexedDB cache`
  - `feat(frontend): add 全局老王 chat window`
  - `feat(frontend): add offline sales recording queue`
  - `feat(infra): add Nginx reverse proxy + SSL`
  - `chore(deploy): final integration and docs`

## Success criteria
- DingTalk H5微应用 loads in DingTalk app
- Product search works instantly offline (from IndexedDB cache)
- Barcode scan → product detail in <1s
- 全局老王 chat window provides full AI conversation
- Mini老王 appears inline in search results for question-like queries
- Sales recording works offline, syncs when online
- Daily inventory alerts from local cache
- Location management from local cache
- Daily CSV import runs at 3am without manual intervention
- Existing QQ/WeChat channels continue working (QA all pass)
- Systemd services and timers all active
