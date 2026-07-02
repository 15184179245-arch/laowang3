"""
老王3.0 — QQ自动化测试脚本

用"模拟客户"bot 发消息到群，观察"老王"bot 的回复，分析速度和回复质量。

用法:
  python3 qq_auto_test.py --appid <test_bot_appid> --secret <test_bot_secret> --group <group_openid>
  python3 qq_auto_test.py --appid 1904391774 --secret 0vqmifcaZYYYZacehkosx28ELTbkt3DO --group <group_id>

环境变量代替: QQ_TEST_APPID, QQ_TEST_SECRET, QQ_TEST_GROUP

可选:
  --session <session_jsonl_path>  老王bot的session文件 (默认: 自动找最新的)
  --cases <n>                     只跑前n条测试
  --report <path>                 报告输出路径 (默认: data/qq_test_report.json)
  --interval <sec>                消息间隔秒数 (默认: 15，防频率限制)
"""

import argparse, json, os, sys, time, re, urllib.request, urllib.error
from datetime import datetime, timezone
from pathlib import Path

QQ_API_BASE = "https://api.sgroup.qq.com"
TOKEN_URL = "https://bots.qq.com/app/getAppAccessToken"

# ── 测试用例 ──────────────────────────────────────────────────────────
TEST_CASES = [
    {"id":"TC-001","query":"水笼头","desc":"错别字纠错: 水笼头→水龙头"},
    {"id":"TC-002","query":"三角阀","desc":"同义词扩展: 三角阀→角阀"},
    {"id":"TC-003","query":"DN20是什么规格","desc":"知识库查询: DN20规格"},
    {"id":"TC-005","query":"PPR水管","desc":"常规产品搜索"},
    {"id":"TC-006","query":"生料带","desc":"常规产品搜索: 生料带"},
    {"id":"TC-007","query":"不存在之商品xxxx","desc":"不存在商品降级"},
    {"id":"TC-008","query":"4分管","desc":"规格搜索: 4分管"},
    {"id":"TC-010","query":"PVC三通","desc":"产品搜索: PVC管件"},
    {"id":"TC-012","query":"电工胶带","desc":"常规产品搜索"},
    {"id":"TC-013","query":"水嘴","desc":"同义词搜索: 水嘴→水龙头"},
    {"id":"TC-015","query":"球阀","desc":"常规产品搜索: 球阀"},
    {"id":"TC-016","query":"你好","desc":"非搜索类对话"},
    {"id":"TC-017","query":"发泡胶多少钱","desc":"价格查询"},
    {"id":"TC-018","query":"有没有不锈钢的角阀","desc":"属性限定搜索"},
]

def fetch_token(appid: str, secret: str) -> str:
    body = json.dumps({"appId": appid, "clientSecret": secret}).encode()
    req = urllib.request.Request(TOKEN_URL, data=body,
        headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=10) as resp:
        data = json.loads(resp.read())
    token = data.get("access_token")
    if not token:
        raise RuntimeError(f"Token fetch failed: {data}")
    return token

def send_group_message(token: str, group_id: str, text: str) -> dict:
    url = f"{QQ_API_BASE}/v2/groups/{group_id}/messages"
    body = json.dumps({"content": text, "msg_type": 0}).encode()
    req = urllib.request.Request(url, data=body, headers={
        "Authorization": f"QQBot {token}",
        "Content-Type": "application/json",
    })
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return json.loads(resp.read())
    except urllib.error.HTTPError as e:
        err_body = e.read().decode()
        return {"error": f"HTTP {e.code}", "detail": err_body}

SESSION_DIR = Path(os.path.expanduser(
    "~/.openclaw/agents/main/sessions"))

def find_laowang_session() -> str | None:
    sessions = sorted(SESSION_DIR.glob("*.jsonl"),
        key=lambda p: p.stat().st_mtime, reverse=True)
    return str(sessions[0]) if sessions else None

def get_latest_response(session_path: str, before_ts: float) -> str | None:
    """从session文件读取最新的 assistant 回复（时间 > before_ts）"""
    if not session_path or not os.path.exists(session_path):
        return None
    try:
        with open(session_path) as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    m = json.loads(line)
                except json.JSONDecodeError:
                    continue
                msg = m.get("message", {})
                if msg.get("role") != "assistant":
                    continue
                ts_raw = m.get("timestamp", "")
                ts = 0
                if isinstance(ts_raw, (int, float)):
                    ts = ts_raw / 1000
                elif isinstance(ts_raw, str) and len(ts_raw) > 10:
                    try:
                        ts = datetime.fromisoformat(
                            ts_raw.replace("Z","+00:00")).timestamp()
                    except:
                        continue
                if ts <= before_ts:
                    continue
                content = msg.get("content", "")
                if isinstance(content, list):
                    texts = [x.get("text","") for x in content
                             if isinstance(x, dict) and x.get("type")=="text"]
                    content = " ".join(texts)
                if content and content.strip():
                    return content.strip()
    except Exception:
        pass
    return None

# ── 质量检查 ──────────────────────────────────────────────────────────

def check_quality(response: str, query: str) -> dict:
    checks = {}

    # 1. 不用barcode而是product_code
    raw_barcode = bool(re.search(r'(?<![a-zA-Z])\d{6,}', response))
    has_product_code = bool(re.search(r'\d{2,3}\.\d{2,3}\.\d{3,}', response))
    checks["use_product_code"] = has_product_code or not raw_barcode
    checks["_note_barcode_raw"] = raw_barcode
    checks["_note_product_code_found"] = has_product_code

    # 2. 包含货架位置 (区-排-层-格)
    checks["has_location"] = bool(re.search(
        r'[区排层格\-]', response))

    # 3. 回复不含"我查一下""好的"等确认词（确认消息违规）
    confirm_words = r'(我查[一下看]|好的[，,!\s]|好的吧|稍等|让我[查看看])'
    checks["no_confirmation"] = not bool(
        re.search(confirm_words, response[:50]))

    # 4. 回复长度合理（不是空回复）
    checks["has_content"] = len(response) > 20

    # 5. 没有明显的数据编造（检查数字真实性）
    prices = re.findall(r'¥?(\d+\.?\d*)', response)
    suspicious_prices = [p for p in prices if float(p) > 1e6]
    checks["no_hallucinated_price"] = len(suspicious_prices) == 0

    # 6. 搜索类问题应包含匹配结果
    if "不存在" not in query and len(query) > 1:
        checks["has_results"] = bool(
            re.search(r'[✅有货查到找到匹配库存价格¥]', response))
    else:
        checks["has_results"] = True  # 不存在的商品不要求结果

    # 7. 回复中不含tool call残留
    checks["no_tool_residue"] = "search_products" not in response \
        and "toolResult" not in response

    score = sum(1 for k, v in checks.items()
                if not k.startswith("_") and v)
    return {
        "score": score,
        "total": sum(1 for k in checks.keys() if not k.startswith("_")),
        **checks,
    }

def main():
    parser = argparse.ArgumentParser(description="老王QQ自动化测试")
    parser.add_argument("--appid", default=os.environ.get("QQ_TEST_APPID"))
    parser.add_argument("--secret", default=os.environ.get("QQ_TEST_SECRET"))
    parser.add_argument("--group", default=os.environ.get("QQ_TEST_GROUP"))
    parser.add_argument("--session", default=None)
    parser.add_argument("--cases", type=int, default=None)
    parser.add_argument("--report", default="data/qq_test_report.json")
    parser.add_argument("--interval", type=int, default=15)
    args = parser.parse_args()

    if not args.appid or not args.secret:
        print("需要提供 --appid 和 --secret (或设 QQ_TEST_APPID/QQ_TEST_SECRET)")
        sys.exit(1)

    session_path = args.session or find_laowang_session()
    if not session_path:
        print("未找到老王bot的session文件")
        sys.exit(1)
    print(f"[*] 监控 session: {session_path}")

    cases = TEST_CASES[:args.cases] if args.cases else TEST_CASES
    print(f"[*] 测试用例: {len(cases)} 条")

    print("[*] 获取 token...")
    token = fetch_token(args.appid, args.secret)
    print(f"[*] Token 获取成功")

    results = []
    for i, tc in enumerate(cases, 1):
        print(f"\n{'='*50}")
        print(f"[{i}/{len(cases)}] {tc['id']}: {tc['query']}")
        print(f"      {tc['desc']}")

        last_ts = time.time()

        print(f"  → 发送消息: {tc['query']}")
        resp = send_group_message(token, args.group, tc['query'])
        if resp.get("error"):
            print(f"  ✗ 发送失败: {resp}")
            results.append({"id": tc["id"], "query": tc["query"],
                            "error": resp["error"], "speed": None, "quality": None})
            continue
        sent_ts = time.time()
        print(f"  ✓ 已发送 ({resp.get('id','?')})")

        # 等待回复
        reply = None
        max_wait = 60
        poll_start = time.time()
        while time.time() - poll_start < max_wait:
            reply = get_latest_response(session_path, sent_ts)
            if reply:
                received_ts = time.time()
                elapsed = received_ts - sent_ts
                print(f"  ✓ 收到回复 ({elapsed:.1f}s)")
                print(f"    回复前100字: {reply[:100]}")

                quality = check_quality(reply, tc['query'])
                results.append({
                    "id": tc["id"],
                    "query": tc["query"],
                    "response": reply,
                    "speed_seconds": round(elapsed, 1),
                    "quality": quality,
                })
                break
            time.sleep(1)
        else:
            print(f"  ✗ {max_wait}s内未收到回复")
            results.append({"id": tc["id"], "query": tc["query"],
                            "error": "timeout", "speed": None, "quality": None})

        # 间隔
        if i < len(cases):
            print(f"  等待 {args.interval}s...")
            time.sleep(args.interval)

    # ── 报告 ──
    print(f"\n{'='*50}")
    print("测试完成\n")

    passed = 0
    failed = 0
    speeds = []
    for r in results:
        sid = r["id"]
        if r.get("error"):
            print(f"  [{sid}] ✗ {r['error']}")
            failed += 1
            continue
        q = r["quality"]
        s = r["speed_seconds"]
        speeds.append(s)
        status = "✓" if q and q.get("score", 0) >= q.get("total", 1) * 0.6 else "△"
        print(f"  [{sid}] {status} 耗时{s:.1f}s 质量{q['score']}/{q['total']}")
        passed += 1

    avg_speed = round(sum(speeds)/len(speeds), 1) if speeds else 0
    print(f"\n汇总: {passed}通过/{failed}失败")
    print(f"平均回复速度: {avg_speed}s")

    if speeds:
        fast = [r for r in results if r.get("speed_seconds")
                and r["speed_seconds"] < 10]
        slow = [r for r in results if r.get("speed_seconds")
                and r["speed_seconds"] >= 30]
        print(f"  <10s: {len(fast)}条")
        print(f"  ≥30s: {len(slow)}条")

    report_path = Path(args.report)
    if not report_path.parent.exists():
        report_path.parent.mkdir(parents=True)
    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "summary": {"total": len(cases), "passed": passed, "failed": failed,
                     "avg_speed_seconds": avg_speed},
        "results": results,
    }
    with open(report_path, "w") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print(f"\n报告已保存: {report_path}")

if __name__ == "__main__":
    main()
