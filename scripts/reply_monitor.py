#!/usr/bin/env python3
"""Monitor QQ bot replies and MCP tool anomalies.

Two sources:
  1. Session JSONL — watch agent session files for `role: assistant` replies
  2. MCP journalctl — detect empty results / errors / candidates
"""

import json, os, re, sqlite3, subprocess, sys, glob

DB_PATH = "/root/老王3.0/data/monitor.db"
SERVICE = "laowang3-mcp"
LOOKBACK_MINUTES = 5
MAX_LINE_LENGTH = 5000
SESSIONS_DIR = "/root/.openclaw/agents/main/sessions"
STATE_PATH = os.path.join(os.path.dirname(DB_PATH), ".reply_monitor_state.json")

TABLE_SQL = """
CREATE TABLE IF NOT EXISTS tool_calls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tool_name TEXT NOT NULL,
    params TEXT,
    result_success INTEGER DEFAULT 1,
    result_empty INTEGER DEFAULT 0,
    result_has_error INTEGER DEFAULT 0,
    result_has_candidates INTEGER DEFAULT 0,
    result_summary TEXT,
    raw_line TEXT,
    logged_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS anomalies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tool_call_id INTEGER,
    anomaly_type TEXT NOT NULL,
    detail TEXT,
    acknowledged INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (tool_call_id) REFERENCES tool_calls(id)
);
CREATE TABLE IF NOT EXISTS replies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    msg_id TEXT UNIQUE,
    session_id TEXT,
    reply_text TEXT,
    model TEXT,
    input_tokens INTEGER,
    output_tokens INTEGER,
    created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_anomalies_type ON anomalies(anomaly_type);
CREATE INDEX IF NOT EXISTS idx_anomalies_ack ON anomalies(acknowledged);
CREATE INDEX IF NOT EXISTS idx_tool_calls_time ON tool_calls(logged_at);
CREATE INDEX IF NOT EXISTS idx_replies_time ON replies(created_at);
"""

EMPTY_PATTERNS = [
    re.compile(r'"data"\s*:\s*\[\s*\]'),
    re.compile(r'"total"\s*:\s*0\b'),
]
CANDIDATES_PATTERN = re.compile(r'"candidates"\s*:\s*\[')
ERROR_PATTERN = re.compile(r'"error"\s*:\s*"[^"]+')


def ensure_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.executescript(TABLE_SQL)
    conn.commit()
    return conn


def get_active_session():
    """Find the most recent active session JSONL (non-cron, agent:main:main)."""
    sf = os.path.join(SESSIONS_DIR, "sessions.json")
    if not os.path.exists(sf):
        return None
    with open(sf) as f:
        data = json.load(f)
    main = data.get("agent:main:main")
    if not main:
        return None
    sid = main.get("sessionId")
    if not sid:
        return None
    path = os.path.join(SESSIONS_DIR, f"{sid}.jsonl")
    return path if os.path.exists(path) else None


def load_state():
    if os.path.exists(STATE_PATH):
        with open(STATE_PATH) as f:
            return json.load(f)
    return {}


def save_state(state):
    os.makedirs(os.path.dirname(STATE_PATH), exist_ok=True)
    with open(STATE_PATH, "w") as f:
        json.dump(state, f)


def extract_text(content):
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        texts = []
        for item in content:
            if isinstance(item, dict) and item.get("type") == "text":
                texts.append(item.get("text", ""))
        return "\n".join(texts)
    return str(content)


def process_session_file(conn, state):
    path = get_active_session()
    if not path or not os.path.exists(path):
        return state
    st = os.stat(path)
    key = f"{path}:{st.st_ino}"
    prev = state.get(key, {})
    offset = prev.get("offset", 0)
    if st.st_size <= offset:
        state[key] = {"offset": st.st_size, "mtime": st.st_mtime}
        return state
    with open(path) as f:
        f.seek(offset)
        lines = f.readlines()
    for line in lines:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except json.JSONDecodeError:
            continue
        if msg.get("type") != "message":
            continue
        role = msg.get("message", {}).get("role")
        msg_id = msg.get("id")
        if not msg_id:
            continue
        exists = conn.execute("SELECT 1 FROM replies WHERE msg_id=?", (msg_id,)).fetchone()
        if exists:
            continue
        if role == "assistant":
            content = extract_text(msg["message"].get("content", ""))
            usage = msg["message"].get("usage", {})
            conn.execute(
                """INSERT OR IGNORE INTO replies
                   (msg_id, session_id, reply_text, model, input_tokens, output_tokens)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (msg_id, path, content, msg["message"].get("model", ""),
                 usage.get("input", 0), usage.get("output", 0)),
            )
            conn.commit()
        elif role == "user":
            pass
    new_offset = offset + sum(len(l) for l in lines)
    state[key] = {"offset": new_offset, "mtime": st.st_mtime}
    return state


def fetch_logs(minutes=LOOKBACK_MINUTES):
    since = f"{minutes} minutes ago"
    cmd = ["journalctl", "-u", SERVICE, "--since", since, "--no-pager", "-o", "cat"]
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
        return result.stdout
    except subprocess.TimeoutExpired:
        print("WARNING: journalctl timed out", file=sys.stderr)
        return ""


def parse_log_line(line):
    m = re.search(r'\[MCP\] \[tool\] (\w+)\((.+?)\) -> err=(\S+) result=(.+)', line)
    if not m:
        return None
    tool_name = m.group(1)
    params_raw = m.group(2)
    err_flag = m.group(3)
    result_raw = m.group(4)
    if len(result_raw) > MAX_LINE_LENGTH:
        result_raw = result_raw[:MAX_LINE_LENGTH] + "...[truncated]"
    try:
        result = json.loads(result_raw)
    except json.JSONDecodeError:
        result = {}
    success_val = result.get("success", True) if isinstance(result, dict) else True
    has_error = err_flag == "True" or (
        isinstance(result, dict) and result.get("error") is not None
    )
    data_field = result.get("data") if isinstance(result, dict) else None
    is_empty = data_field is not None and isinstance(data_field, list) and len(data_field) == 0
    has_candidates = bool(CANDIDATES_PATTERN.search(result_raw))
    summary = result_raw[:300]
    return {
        "tool_name": tool_name,
        "params": params_raw[:500],
        "success": 1 if success_val else 0,
        "empty": 1 if is_empty else 0,
        "error": 1 if has_error else 0,
        "candidates": 1 if has_candidates else 0,
        "summary": summary,
        "raw": line[:800],
    }


def insert_tool_call(conn, data):
    conn.execute(
        """INSERT INTO tool_calls
           (tool_name, params, result_success, result_empty,
            result_has_error, result_has_candidates, result_summary, raw_line)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
        (data["tool_name"], data["params"], data["success"],
         data["empty"], data["error"], data["candidates"],
         data["summary"], data["raw"]),
    )
    return conn.execute("SELECT last_insert_rowid()").fetchone()[0]


def detect_anomalies(data, call_id):
    anomalies = []
    if data["empty"]:
        anomalies.append(("empty_result",
                          f"Search '{data['tool_name']}' returned 0 results: {data['params']}"))
    if data["error"]:
        anomalies.append(("tool_error",
                          f"Tool '{data['tool_name']}' failed: {data['params']}"))
    if data["candidates"]:
        anomalies.append(("batch_candidates",
                          f"batch_price couldn't find product, suggested alternatives: {data['params']}"))
    return anomalies


def log_critical(msg):
    subprocess.run(
        ["logger", "-p", "user.crit", "-t", "reply-monitor", msg],
        timeout=5,
    )


def main():
    conn = ensure_db()
    state = load_state()
    new_anomalies = 0

    state = process_session_file(conn, state)
    save_state(state)

    logs = fetch_logs()
    if logs:
        seen = set()
        for row in conn.execute("SELECT raw_line FROM tool_calls ORDER BY id DESC LIMIT 200"):
            seen.add(row[0])
        for line in logs.split("\n"):
            line = line.strip()
            if not line or line in seen:
                continue
            data = parse_log_line(line)
            if not data:
                continue
            call_id = insert_tool_call(conn, data)
            for atype, adetail in detect_anomalies(data, call_id):
                conn.execute(
                    "INSERT INTO anomalies (tool_call_id, anomaly_type, detail) VALUES (?, ?, ?)",
                    (call_id, atype, adetail),
                )
                new_anomalies += 1
                msg = f"[{atype}] {adetail}"
                log_critical(msg)
                print(f"CRITICAL: {msg}")
    conn.commit()
    conn.close()

    reply_count = 0
    if os.path.exists(DB_PATH):
        reply_count = sqlite3.connect(DB_PATH).execute(
            "SELECT COUNT(*) FROM replies WHERE created_at > datetime('now', '-5 minutes')"
        ).fetchone()[0]

    if new_anomalies:
        log_critical(f"reply-monitor: {new_anomalies} new anomaly(ies) detected")
    print(f"OK: {reply_count} new replies, {new_anomalies} new anomalies")


if __name__ == "__main__":
    main()
