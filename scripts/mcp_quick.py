"""Quick MCP caller - bypass agent, call wujin MCP tools directly.
Usage: python3 mcp_quick.py "single query" or pipe multi-line items
   or: python3 mcp_quick.py batch_price "item1: qty\nitem2: qty"
"""
import json, http.client, sys, os

MCP_HOST = "127.0.0.1"
MCP_PORT = 18766

def sse_parse(raw):
    for block in raw.split("\r\n\r\n"):
        if not block.strip():
            continue
        for line in block.split("\r\n"):
            if line.startswith("data: "):
                return json.loads(line[6:])
    return json.loads(raw)

def mcp_call(method, params=None, sess_id=None):
    conn = http.client.HTTPConnection(MCP_HOST, MCP_PORT, timeout=30)
    body = {"jsonrpc": "2.0", "id": 1, "method": method}
    if params:
        body["params"] = params
    hdrs = {"Content-Type": "application/json", "Accept": "application/json, text/event-stream"}
    if sess_id:
        hdrs["mcp-session-id"] = sess_id
    conn.request("POST", "/mcp", json.dumps(body).encode(), hdrs)
    resp = conn.getresponse()
    raw = resp.read().decode()
    sid = resp.getheader("mcp-session-id")
    return sse_parse(raw), sid

def get_session():
    r, sid = mcp_call("initialize", {
        "protocolVersion": "2024-11-05",
        "capabilities": {},
        "clientInfo": {"name": "mcp_quick", "version": "1"}
    })
    mcp_call("notifications/initialized", None, sid)
    return sid

def format_batch(data):
    items = data.get("items", [])
    if not items:
        print("(no results)")
        return
    total = 0
    print(f"{'':>3} {'品名':<24} {'数量':>6} {'单价':>8} {'小计':>8} {'状态':>6}")
    print("-" * 60)
    for i, it in enumerate(items, 1):
        name = it.get("name", "?")
        qty = it.get("qty", 1)
        qty_s = f"{qty:.0f}" if qty == int(qty) else f"{qty}"
        found = it.get("found", False)
        candidates = it.get("candidates", [])
        status = "✓" if found else ("~" if candidates else "✗")
        if found:
            p = it.get("product", candidates[0] if candidates else {})
            price = p.get("sell_price", 0)
            sub = price * qty
            total += sub
            loc = p.get("location") or ""
            print(f"{i:>3} {name:<24} {qty_s:>6} ¥{price:<6.2f} ¥{sub:<6.2f} {status:>6}")
            if loc:
                print(f"    {'':>24} {'':>6} 位置: {loc}")
        elif candidates:
            cand = candidates[0]
            price = cand.get("sell_price", 0)
            sub = price * qty
            total += sub
            t = f"→ {cand.get('name','?')}"[:24]
            print(f"{i:>3} {t:<24} {qty_s:>6} ¥{price:<6.2f} ¥{sub:<6.2f} {status:>6}")
            if len(candidates) > 1:
                others = ", ".join(c.get("name","?") for c in candidates[1:3])
                print(f"    {'':>24} {'':>6} 也可: {others}")
        else:
            print(f"{i:>3} {name:<24} {qty_s:>6} {'':>8} {'':>8} {status:>6}")
            err = it.get("error", "")
            if err:
                print(f"    {'':>24} {'':>6} {err}")
    print("-" * 60)
    print(f"{'':>3} {'合计':>24} {'':>6} {'':>8} ¥{total:<6.2f}")

if __name__ == "__main__":
    import time
    args = sys.argv[1:]

    if not args or args[0] in ("-h", "--help"):
        print(__doc__)
        sys.exit(0)

    if args[0] == "batch_price":
        text = " ".join(args[1:]) if len(args) > 1 else sys.stdin.read()
    else:
        text = " ".join(args)

    # Determine tool
    if args[0] == "batch_price":
        tool, kwarg = "batch_price", "items_text"
    elif args[0] in ("search", "s"):
        tool, kwarg = "search_products", "keyword"
    else:
        tool, kwarg = "search_products", "keyword"
        text = " ".join(args)

    t0 = time.time()
    sess = get_session()
    init_ms = (time.time() - t0) * 1000

    t1 = time.time()
    r, _ = mcp_call("tools/call", {"name": tool, "arguments": {kwarg: text}}, sess)
    call_ms = (time.time() - t1) * 1000

    result = r.get("result", {})
    content = result.get("content", [])
    is_error = result.get("isError", False)

    for c in content:
        if c.get("type") == "text":
            txt = c["text"]
            # Strip structuredContent: prefix if present
            raw_json = txt[18:] if txt.startswith("structuredContent:") else txt
            try:
                d = json.loads(raw_json)
            except json.JSONDecodeError:
                print(txt[:1000])
                continue
            if d.get("success"):
                dd = d["data"]
                if tool == "batch_price" and "items" in dd:
                    format_batch(dd)
                else:
                    prods = dd.get("products", dd.get("data", []))
                    if isinstance(prods, list) and prods:
                        print(f"找到 {len(prods)} 个结果:")
                        for p in prods[:20]:
                            loc = p.get("location") or ""
                            loc_s = f" | {loc}" if loc else ""
                            print(f"  {p.get('barcode','?'):<16} ¥{p.get('sell_price',0):<6.2f} 库存{p.get('stock_qty','?'):>4}{loc_s}  {p.get('name','?')}")
                    else:
                        print(json.dumps(dd, ensure_ascii=False)[:500])
            else:
                print(f"错误: {d.get('error', 'unknown')}")

    total_ms = (time.time() - t0) * 1000
    print(f"\ninit={init_ms:.0f}ms call={call_ms:.0f}ms total={total_ms:.0f}ms")
