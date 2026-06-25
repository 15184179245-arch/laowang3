# Phase 5: Docker Build with Pre-cached Model

## 1. Fix stale docstring in MCP Server
- **Where:** `/root/.openclaw/workspace/laowang3/src/mcp_server.py` line 1
- **What:** `"老王3.0 MCP Server — 20 tools"` → `"老王3.0 MCP Server — 31 tools"`
- **Why:** Docstring mismatches actual tool count

## 2. Update Dockerfile for pre-cached model
- **Where:** `/root/.openclaw/workspace/laowang3/Dockerfile`
- **Changes:**
  - Add `ENV FASTEMBED_CACHE_PATH=/app/models`
  - Add `COPY models/ /app/models/` **before** `RUN pip install`
  - Keep model COPY before pip to avoid re-download
- **Why:** 91MB model already cached locally at `/root/.openclaw/workspace/laowang3/models/`

## 3. Build and test Docker image
```bash
docker build -t laowang3-mcp:test /root/.openclaw/workspace/laowang3
```
- Timeout: 300s (pip install fastembed without model download)
- Verify: `echo '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"health_check","arguments":{}}}' | docker run --rm -i laowang3-mcp:test python3 src/mcp_server.py`

## 4. Verify MCP Server in Docker
- Health check returns `tools_count: 31`
- Search works: `search_products`
- Vector search works: `semantic_search`

## Acceptance Criteria
- [ ] Docker build succeeds within 300s
- [ ] Container starts and handles health_check
- [ ] tools_count = 31
- [ ] FTS5 search works
- [ ] Vector search works
