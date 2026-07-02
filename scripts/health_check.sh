#!/bin/bash
# Health check for 老王3.0 MCP Server
FAIL=0

SERVICE="laowang3-mcp"
DB="/root/.openclaw/workspace/laowang3/data/wujin.db"

# 1. Process check
if ! systemctl is-active --quiet "$SERVICE"; then
  echo "CRITICAL: $SERVICE not running"
  FAIL=1
fi

# 2. Port check
if ! ss -tlnp | grep -q ":18766.*python3"; then
  echo "CRITICAL: Port 18766 not listening"
  FAIL=1
fi

# 3. DB check
if [ ! -f "$DB" ]; then
  echo "CRITICAL: Database not found"
  FAIL=1
fi

# 4. Memory check (warning only)
MEM=$(ps -o rss= -p $(systemctl show -p MainPID "$SERVICE" 2>/dev/null | cut -d= -f2) 2>/dev/null)
if [ -n "$MEM" ] && [ "$MEM" -gt 512000 ]; then
  echo "WARNING: Memory >500MB ($((MEM/1024))MB)"
fi

if [ "$FAIL" -eq 1 ]; then
  systemctl restart "$SERVICE"
  sleep 2
  systemctl is-active --quiet "$SERVICE" && exit 0 || exit 1
fi

exit 0
