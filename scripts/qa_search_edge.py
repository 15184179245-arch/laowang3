#!/usr/bin/env python3
"""Edge-case search test runner — calls real MCP server, reports PASS/FAIL."""
import json, sys, time
from http.client import HTTPConnection

HOST = "127.0.0.1"
PORT = 18766

def mcp(method, params=None, sess_id=None):
    body = {"jsonrpc": "2.0", "id": 2, "method": method}
    if params:
        body["params"] = params
    conn = HTTPConnection(HOST, PORT, timeout=60)
    hdrs = {"Content-Type": "application/json", "Accept": "application/json, text/event-stream"}
    if sess_id:
        hdrs["Mcp-Session-Id"] = sess_id
    conn.request("POST", "/mcp", json.dumps(body).encode(), hdrs)
    resp = conn.getresponse()
    sid = resp.getheader("Mcp-Session-Id", "")
    data = resp.read().decode()
    conn.close()
    for line in data.split("\n"):
        line = line.strip()
        if line.startswith("data: "):
            return json.loads(line[6:]), sid
    return json.loads(data), sid

def search(keyword, sess):
    r, _ = mcp("tools/call", {"name": "search_products", "arguments": {"keyword": keyword}}, sess)
    err = r.get("error")
    if err:
        return {"ok": False, "error": err.get("message", str(err)), "count": 0}
    content = r.get("result", {}).get("content", [])
    if not content:
        return {"ok": False, "error": "no content", "count": 0}
    text = content[0].get("text", "{}")
    try:
        data = json.loads(text)
    except:
        return {"ok": False, "error": f"parse: {text[:100]}", "count": 0}
    results = data.get("data", []) if isinstance(data, dict) else data
    count = len(results) if isinstance(results, list) else 0
    names = [r["name"] for r in results[:3]] if isinstance(results, list) else []
    return {"ok": True, "count": count, "names": names, "data": data}

def run():
    tf = json.load(open("/root/老王3.0/data/qa_testset_search_edge.json"))
    r, sess = mcp("initialize", {"protocolVersion": "2024-11-05", "capabilities": {}, "clientInfo": {"name": "qa-edge", "version": "1"}})
    mcp("notifications/initialized", None, sess)
    passed = failed = 0
    details = []
    print(f"QA Edge Search Tests — {len(tf)} cases\n")
    for tc in tf:
        kw = tc["q"]
        expects_empty = "应返回空" in tc.get("expected", "")
        r = search(kw, sess)
        ok = r.get("ok", False)
        n = r.get("count", 0)
        if expects_empty:
            status = "PASS" if n == 0 else "FAIL（应有0条）"
        else:
            status = "PASS" if n > 0 else "FAIL"
        if status.startswith("PASS"):
            passed += 1
        else:
            failed += 1
        names = r.get("names", [])
        extra = "（应空）" if expects_empty else ""
        print(f"  {status} {tc['id']} ({kw}): {n}条 {extra}")
        if names:
            print(f"         → {', '.join(names)}")
        details.append({"id": tc["id"], "q": kw, "status": status, "count": n, "names": names})
    print(f"\n{'='*40}")
    print(f"PASS: {passed}  FAIL: {failed}")
    if failed:
        print("\nFailed cases:")
        for d in details:
            if "FAIL" in d["status"]:
                print(f"  {d['id']} ({d['q']}): {d['count']}条")
    return failed == 0

if __name__ == "__main__":
    sys.exit(0 if run() else 1)
