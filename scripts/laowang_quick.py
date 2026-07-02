"""老王快查 v2 — 直调 MCP quick_pricing + LLM 回退"""
import json, http.client, sys, re, time, urllib.request

MCP = ("127.0.0.1", 18766)
LLM_KEY = "sk-naxovegktcserogeosvtoqghvxccysgmcjheihewhilvalmh"
LLM_URL = "https://api.siliconflow.cn/v1/chat/completions"

def sse_parse(raw):
    for block in raw.split("\r\n\r\n"):
        if not block.strip(): continue
        for line in block.split("\r\n"):
            if line.startswith("data: "):
                return json.loads(line[6:])
    return json.loads(raw)

def mcp_call(method, params=None, sid=None):
    conn = http.client.HTTPConnection(*MCP, timeout=15)
    body = {"jsonrpc": "2.0", "id": 1, "method": method}
    if params: body["params"] = params
    hdrs = {"Content-Type": "application/json", "Accept": "application/json, text/event-stream"}
    if sid: hdrs["mcp-session-id"] = sid
    conn.request("POST", "/mcp", json.dumps(body).encode(), hdrs)
    resp = conn.getresponse()
    raw = resp.read().decode()
    new_sid = resp.getheader("mcp-session-id")
    conn.close()
    return sse_parse(raw), new_sid

def init():
    r, sid = mcp_call("initialize", {"protocolVersion": "2024-11-05", "capabilities": {},
                                     "clientInfo": {"name": "laowang_q", "version": "2"}})
    if sid:
        mcp_call("notifications/initialized", None, sid)
    return sid or ""

def call_tool(name, args, sid):
    r, _ = mcp_call("tools/call", {"name": name, "arguments": args}, sid)
    for c in r.get("result", {}).get("content", []):
        if c.get("type") == "text":
            txt = c["text"]
            raw = txt[18:] if txt.startswith("structuredContent:") else txt
            try:
                d = json.loads(raw)
                if d.get("success"):
                    return d["data"]
            except: pass
    return None

def qp_price(items, sid):
    data = call_tool("quick_pricing", {"items": items}, sid)
    if data and "items" in data:
        return data["items"], data.get("grand_total", 0)
    return [], 0

def search_candidates(kw, sid):
    data = call_tool("search_products", {"keyword": kw, "limit": 8}, sid)
    return data if isinstance(data, list) else []

def needs_review(item_name, best, score):
    if not best or score < 80:
        return True
    core = re.sub(r'\d+(?:\.\d+)?\s*(分|寸|mm|米|A|V|W|P|平方|位|厘|毫|微)', '', item_name).strip()
    core = re.sub(r'^\d+', '', core).strip()
    query_parts = re.findall(r'[\u4e00-\u9fff]+', core)
    match_name = best.get('match_name', '')
    for part in query_parts:
        if part in match_name:
            return False
    return bool(query_parts)

def llm_resolve(items_data):
    if not items_data:
        return {}
    prompt = "你是五金店店员。客户在找以下商品，请从搜索结果中选最合适的替代品。只回复编号或\"未找到\"。\n\n"
    for idx, item in items_data:
        prompt += f"[{idx}] {item['name']} x{item['qty']}\n"
        for j, c in enumerate(item['candidates'][:8]):
            prompt += f"  {j+1}. {c['name']} ¥{c['sell_price']} 库存{c['stock_qty']} 类目{c.get('category','')}\n"
        prompt += f"回复格式: [{idx}] 编号 (或 未找到)\n\n"

    body = json.dumps({
        "model": "deepseek-ai/DeepSeek-V4-Flash",
        "messages": [
            {"role": "system", "content": "五金商品匹配专家。从搜索结果中选出最合适的匹配，或回复\"未找到\"。"},
            {"role": "user", "content": prompt}
        ],
        "temperature": 0.1, "max_tokens": 500
    }).encode()
    req = urllib.request.Request(LLM_URL, data=body,
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {LLM_KEY}"})
    try:
        resp = urllib.request.urlopen(req, timeout=30)
        data = json.loads(resp.read())
        reply = data["choices"][0]["message"]["content"]
    except Exception as e:
        print(f"  [LLM ERR] {e}", file=sys.stderr)
        return {}

    result = {}
    for idx, item in items_data:
        cands = item['candidates']
        m = re.search(rf'\[{idx}\][：:\s]*(\d+|未找到)', reply)
        if m:
            val = m.group(1)
            if val == '未找到':
                result[idx] = None
            elif val.isdigit():
                ci = int(val) - 1
                if 0 <= ci < len(cands):
                    result[idx] = cands[ci]
        for j, c in enumerate(cands):
            cn = c['name'].lower().replace(" ", "")
            in_ = item['name'].lower().replace(" ", "")
            if cn == in_:
                result[idx] = c
                break
    return result

def format_line(i, item, qp_result, llm_best):
    name = item["name"]
    qty = item["qty"]
    if qp_result and qp_result.get("found"):
        r = qp_result
        price = r.get("unit_price", 0)
        sub = price * qty
        loc = r.get("location") or ""
        cn = r.get("match_name", "?").replace(" ", "")
        exact = cn.lower() == name.lower()
        prefix = "✓" if exact else "→"
        label = f"{prefix}{r.get('match_name', '?')}"
        score = r.get("score", 0)
        return (f"{i:>3} {name:<22} {qty:>5.0f}  ¥{price:<6.2f}  ¥{sub:<7.2f}  {label:<22} [{score}]", sub, loc)
    elif llm_best:
        price = llm_best.get("sell_price", 0)
        sub = price * qty
        loc = llm_best.get("location") or ""
        label = f"✨{llm_best.get('name', '?')}"
        return (f"{i:>3} {name:<22} {qty:>5.0f}  ¥{price:<6.2f}  ¥{sub:<7.2f}  {label:<22} [LLM]", sub, loc)
    else:
        score = qp_result.get("score", 0) if qp_result else 0
        return (f"{i:>3} {name:<22} {qty:>5.0f}     —        —        ✗ 未找到 [{score}]", 0, "")

def main():
    items = []
    if sys.argv[1:]:
        args = sys.argv[1:]
        i = 0
        while i < len(args):
            if i + 1 < len(args) and re.match(r'^\d+(?:\.\d+)?$', args[i+1]):
                items.append({"name": args[i], "qty": float(args[i+1])})
                i += 2
            else:
                items.append({"name": args[i], "qty": 1})
                i += 1
    else:
        text = sys.stdin.read().strip()
        if not text:
            print("用法: echo '品名1：数量\n品名2：数量' | python3 laowang_quick.py")
            return
        for line in text.split("\n"):
            line = line.strip()
            if not line: continue
            m = re.match(r'^[：:\s]*([^：:]+?)[：:\s]*(\d+(?:\.\d+)?)\s*(个|根|米|袋|卷|桶|套|条|盘|盒|只)?\s*$', line)
            if m:
                items.append({"name": m.group(1).strip(), "qty": float(m.group(2))})
            else:
                items.append({"name": line, "qty": 1})

    t0 = time.time()
    sess = init()

    # Phase 1: Heuristic via quick_pricing
    qp_results, grand_total = qp_price(items, sess)

    # Build lookup
    qp_map = {r["query"]: r for r in qp_results}

    # Phase 2: LLM fallback for low-confidence items
    low_conf = [(i, item) for i, item in enumerate(items)
                if needs_review(item["name"], qp_map.get(item["name"]), (qp_map.get(item["name"]) or {}).get("score", 0))]
    llm_picks = {}
    if low_conf:
        items_data = []
        for i, item in low_conf:
            cands = search_candidates(item["name"], sess)
            items_data.append({"name": item["name"], "qty": item["qty"], "candidates": cands})
        llm_picks = llm_resolve(list(zip([i for i, _ in low_conf], items_data)))

    total_price = 0
    lines = []
    for i, item in enumerate(items):
        qp_r = qp_map.get(item["name"])
        llm_b = llm_picks.get(i)
        line, subtotal, loc = format_line(i+1, item, qp_r, llm_b)
        total_price += subtotal
        lines.append((line, loc, qp_r, llm_b))

    elapsed = (time.time() - t0) * 1000

    print(f"\n{'':>3} {'品名':<22} {'数量':>5} {'单价':>7} {'小计':>8} {'匹配/说明':<26}")
    print("  " + "-" * 76)
    for line, loc, qp_r, llm_b in lines:
        print(line)
        if loc:
            print(f"{'':>4} {'':<22} {'':>5} {'':>7} {'':>8}  位置: {loc}")
        best = qp_r if (qp_r and qp_r.get("found")) else llm_b
        if best:
            stock = best.get("stock") if qp_r and qp_r.get("found") else best.get("stock_qty", 0)
            if stock < 5 and stock > 0:
                print(f"{'':>4} {'':<22} {'':>5} {'':>7} {'':>8}  ⚠️ 仅剩 {stock}")
    print("  " + "-" * 76)
    print(f"{'':>3} {'合计':>22} {'':>5} {'':>7}  ¥{total_price:<7.2f}")
    print(f"\n查询耗时: {elapsed:.0f}ms  项目: {len(items)}  LLM回退: {len(low_conf)}")

if __name__ == "__main__":
    main()