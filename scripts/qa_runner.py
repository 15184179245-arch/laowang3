#!/usr/bin/env python3
"""QA runner for 老王3.0 — tests MCP tools via HTTP streamable-http."""
import json, sys, os
from http.client import HTTPConnection

MCP_HOST = "127.0.0.1"
MCP_PORT = 18766
PASS = FAIL = SKIP = 0

def mcp(method, params=None, sess_id=None):
    body = {"jsonrpc": "2.0", "id": 2, "method": method}
    if params:
        body["params"] = params
    conn = HTTPConnection(MCP_HOST, MCP_PORT, timeout=15)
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

def test_search_products(keyword, sess):
    r, _ = mcp("tools/call", {"name": "search_products", "arguments": {"keyword": keyword}}, sess)
    err = r.get("error")
    if err:
        return {"ok": False, "error": err.get("message", str(err))}
    content = r.get("result", {}).get("content", [])
    if not content:
        return {"ok": False, "error": "no content"}
    text = content[0].get("text", "{}")
    try:
        data = json.loads(text)
    except:
        return {"ok": False, "error": f"parse: {text[:100]}"}
    results = data.get("data", []) if isinstance(data, dict) else data
    return {"ok": True, "count": len(results) if isinstance(results, list) else 0}

def test_search_knowledge(query, sess):
    r, _ = mcp("tools/call", {"name": "search_knowledge", "arguments": {"query": query}}, sess)
    err = r.get("error")
    if err:
        return {"ok": False, "error": err.get("message", str(err))}
    content = r.get("result", {}).get("content", [])
    if not content:
        return {"ok": False, "error": "no content"}
    text = content[0].get("text", "{}")
    try:
        data = json.loads(text)
    except:
        return {"ok": False, "error": f"parse: {text[:100]}"}
    results = data if isinstance(data, list) else data.get("data", data.get("results", []))
    return {"ok": True, "count": len(results) if isinstance(results, list) else 0}

def test_match_scenario(query, sess):
    r, _ = mcp("tools/call", {"name": "match_scenario", "arguments": {"query": query}}, sess)
    err = r.get("error")
    if err:
        return {"ok": False, "error": err.get("message", str(err))}
    content = r.get("result", {}).get("content", [])
    if not content:
        return {"ok": False, "error": "no content"}
    text = content[0].get("text", "{}")
    try:
        data = json.loads(text)
    except:
        return {"ok": False, "error": f"parse: {text[:100]}"}
    results = data if isinstance(data, list) else data.get("data", data.get("results", []))
    return {"ok": True, "count": len(results) if isinstance(results, list) else 0}

TESTERS = {
    "search": test_search_products,
    "knowledge": test_search_knowledge,
    "scenario": test_match_scenario,
}
# Map category → tool name for expected_tool validation
TOOL_NAMES = {
    "search": "search_products",
    "knowledge": "search_knowledge",
    "scenario": "match_scenario",
}

def run_tests(test_file):
    global PASS, FAIL, SKIP
    with open(test_file) as f:
        suite = json.load(f)

    r, sess = mcp("initialize", {"protocolVersion": "2024-11-05", "capabilities": {}, "clientInfo": {"name": "qa", "version": "1"}})
    err = r.get("error")
    if err or not sess:
        print(f"FATAL: Cannot create session: {err}")
        return False

    print(f"QA Test Suite v{suite.get('version', '?')} ({suite.get('generated_at', '?')})")
    print(f"Session: {sess[:8]}... | Cases: {len(suite['test_cases'])}\n")

    for tc in suite["test_cases"]:
        tid = tc["id"]
        cat = tc["category"]
        inp = tc["input"]

        tester = TESTERS.get(cat)
        if not tester:
            print(f"  {tid} SKIP ({cat}): no tester")
            SKIP += 1
            continue

        # Validate expected_tool matches the tool this tester calls
        expected_tool = tc.get("expected_tool")
        actual_tool = TOOL_NAMES.get(cat)
        if expected_tool and actual_tool and expected_tool != actual_tool:
            print(f"  {tid} FAIL ({inp}): expected_tool={expected_tool}, but category '{cat}' calls {actual_tool}")
            FAIL += 1
            continue

        try:
            result = tester(inp, sess)
        except Exception as e:
            print(f"  {tid} FAIL: {e}")
            FAIL += 1
            continue

        if not result["ok"]:
            print(f"  {tid} FAIL ({inp}): {result.get('error', '?')}")
            FAIL += 1
            continue

        count = result["count"]
        min_results = tc.get("expected_min_results", 1)

        if min_results == 0 and count == 0:
            print(f"  {tid} PASS ({inp}): no results (expected)")
            PASS += 1
        elif min_results == 0 and count > 0:
            print(f"  {tid} WARN ({inp}): expected 0, got {count}")
            PASS += 1
        elif count >= min_results:
            print(f"  {tid} PASS ({inp}): {count} results")
            PASS += 1
        else:
            print(f"  {tid} FAIL ({inp}): got {count}, expected min {min_results}")
            FAIL += 1

    print(f"\n{'='*40}")
    print(f"PASS: {PASS}  FAIL: {FAIL}  SKIP: {SKIP}")
    return FAIL == 0

if __name__ == "__main__":
    tf = sys.argv[1] if len(sys.argv) > 1 else "/root/老王3.0/data/qa_testset.json"
    sys.exit(0 if run_tests(tf) else 1)
