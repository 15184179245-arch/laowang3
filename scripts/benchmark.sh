#!/bin/bash

if ! ss -tlnp 2>/dev/null | grep -q ':18766.*python3'; then
    echo "ERROR: MCP Server not running on port 18766" >&2
    exit 1
fi

exec python3 << 'PYEOF'
import json, time, os, sys
from http.client import HTTPConnection, HTTPException
from socket import timeout as SocketTimeout

HOST, PORT = "127.0.0.1", 18766
TERMS = ["水龙头", "PPR水管", "电工胶带", "三角阀", "生料带"]
CALLS = 20
TIMEOUT_S = 15
DB_PATH = "/root/.openclaw/workspace/laowang3/data/wujin.db"

def req(body, sess=""):
    c = HTTPConnection(HOST, PORT, timeout=TIMEOUT_S)
    hdrs = {"Content-Type": "application/json", "Accept": "application/json, text/event-stream"}
    if sess:
        hdrs["Mcp-Session-Id"] = sess
    c.request("POST", "/mcp", body, hdrs)
    r = c.getresponse()
    data = r.read()
    sid = r.getheader("Mcp-Session-Id", "")
    c.close()
    return data, sid

body = json.dumps({"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"benchmark","version":"1"}}}).encode()
data, sess = req(body)

body = json.dumps({"jsonrpc":"2.0","method":"notifications/initialized"}).encode()
req(body, sess)

results = {}
for term in TERMS:
    lats = []
    for i in range(CALLS):
        body = json.dumps({"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"search_products","arguments":{"keyword":term}}}).encode()
        try:
            start = time.time()
            data, _ = req(body, sess)
            elapsed = int((time.time() - start) * 1000)
            lats.append(elapsed)
        except (HTTPException, SocketTimeout, ConnectionRefusedError, OSError):
            continue
    if lats:
        lats.sort()
        avg = int(sum(lats) / len(lats))
        p50 = lats[min(len(lats)-1, int(len(lats)*0.5))]
        p99 = lats[min(len(lats)-1, int(len(lats)*0.99))]
        results[term] = {"avg": avg, "p50": p50, "p99": p99, "calls": len(lats)}
    else:
        results[term] = {"avg": "TIMEOUT", "p50": "TIMEOUT", "p99": "TIMEOUT", "calls": 0}

db_size = "N/A"
if os.path.exists(DB_PATH):
    sz = os.path.getsize(DB_PATH)
    if sz > 1048576:
        db_size = f"{sz/1048576:.1f} MB"
    elif sz > 1024:
        db_size = f"{sz/1024:.1f} KB"
    else:
        db_size = f"{sz} B"

mem = "N/A"
try:
    import subprocess
    r = subprocess.run(["pgrep", "-f", "mcp_server.py"], capture_output=True, text=True, timeout=5)
    if r.returncode == 0 and r.stdout.strip():
        pid = r.stdout.strip().split("\n")[0]
        ri = subprocess.run(["ps", "-p", pid, "-o", "rss="], capture_output=True, text=True, timeout=5)
        if ri.returncode == 0 and ri.stdout.strip():
            mem_kb = int(ri.stdout.strip())
            mem = f"{mem_kb // 1024} MB"
except Exception:
    pass

ts = time.strftime("%Y-%m-%d %H:%M:%S")
output = f"# Benchmark Results — {ts}\n"
output += "| Keyword | Avg Latency (ms) | P50 (ms) | P99 (ms) | Calls |\n"
output += "|---------|-----------------|----------|----------|-------|\n"
for term in TERMS:
    r = results[term]
    output += f"| {term} | {r['avg']} | {r['p50']} | {r['p99']} | {r['calls']} |\n"
output += "\n"
output += f"**DB Size:** {db_size}\n"
output += f"**Memory (RSS):** {mem}\n"
output += "\n"

print(output)

log_path = "/root/老王3.0/benchmark_history.log"
with open(log_path, "a", encoding="utf-8") as f:
    f.write(output)
PYEOF
