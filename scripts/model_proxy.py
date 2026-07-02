"""
老王3.0 Model Proxy — 拦截第二轮模型调用，short-circuit via formatted_reply.
Listener: 0.0.0.0:18800
Upstream: https://opencode.ai/zen/go/v1
Also strips reasoning_content from all API responses.
"""

import json, os, sys, time, re, threading, traceback
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError
from http.server import HTTPServer, BaseHTTPRequestHandler
from socketserver import ThreadingMixIn

UPSTREAM_BASE = os.environ.get("UPSTREAM_BASE", "https://opencode.ai/zen/go/v1")
PROXY_PORT = int(os.environ.get("PROXY_PORT", "18800"))
UPSTREAM_API_KEY = os.environ.get(
    "UPSTREAM_API_KEY",
    "sk-wgENtrfteZsWM2VKUQM8lWtQLef1VKBHMfE12cP4RVVAYZBLZQHdIRQOYYvtbGR4",
)

_stats = {"forwarded": 0, "short_circuited": 0, "errors": 0, "reasoning_stripped": 0}
_stats_lock = threading.Lock()


def _incr(key: str):
    with _stats_lock:
        _stats[key] = _stats.get(key, 0) + 1


def _snapshot_stats() -> dict:
    with _stats_lock:
        return dict(_stats)


def _has_tool_messages(messages: list) -> bool:
    """Check if this is a follow-up call with tool results."""
    if not messages:
        return False
    has_tool_call = has_tool_role = False
    for m in messages:
        role = m.get("role", "")
        if role == "tool":
            has_tool_role = True
        if role == "assistant" and m.get("tool_calls"):
            has_tool_call = True
    return has_tool_call and has_tool_role


def _extract_reply_from_tool_results(messages: list) -> str | None:
    """Scan tool result messages for a pre-formatted reply string."""
    for m in messages:
        if m.get("role") != "tool":
            continue
        content = m.get("content", "")
        if not content:
            continue
        try:
            data = json.loads(content)
        except (json.JSONDecodeError, TypeError):
            continue
        if isinstance(data, dict):
            for field in ("formatted_reply", "reply"):
                val = data.get(field)
                if val and isinstance(val, str) and len(val) > 3:
                    return val
            # Empty result fallback
            nested = data.get("data")
            if isinstance(nested, list) and len(nested) == 0:
                kw = data.get("keyword", "") or data.get("kw", "")
                return f"没找到相关商品" if not kw else f"店里没找到「{kw}」"
    return None


def _strip_reasoning(body: dict) -> dict:
    """Strip reasoning_content from response choices."""
    choices = body.get("choices", [])
    modified = False
    for c in choices:
        for key in ("message", "delta"):
            obj = c.get(key, {})
            if "reasoning_content" in obj:
                del obj["reasoning_content"]
                modified = True
    if modified:
        _incr("reasoning_stripped")
    return body


def _make_fake_response(reply: str, model: str) -> bytes:
    return json.dumps({
        "id": f"proxy-sc-{int(time.time()*1000)}",
        "object": "chat.completion",
        "created": int(time.time()),
        "model": model,
        "choices": [{
            "index": 0,
            "message": {"role": "assistant", "content": reply},
            "finish_reason": "stop",
            "logprobs": None,
        }],
        "usage": {
            "prompt_tokens": 1,
            "completion_tokens": max(1, len(reply)),
            "total_tokens": len(reply) + 1,
        },
        "system_fingerprint": "proxy",
    }).encode("utf-8")


def _forward_upstream(body_bytes: bytes) -> tuple[int, bytes]:
    """Forward request to upstream and return (status, response_body)."""
    upstream_req = Request(
        f"{UPSTREAM_BASE}/chat/completions",
        data=body_bytes,
        headers={
            "Authorization": f"Bearer {UPSTREAM_API_KEY}",
            "Content-Type": "application/json",
            "User-Agent": "curl/7.81.0",
        },
        method="POST",
    )
    resp = urlopen(upstream_req, timeout=120)
    return resp.status, resp.read()


def _sse_to_json(raw: bytes) -> dict | None:
    """Convert SSE streaming response to a single JSON completion response.
    Returns None if the body is not SSE format (e.g. already plain JSON)."""
    text = raw.decode("utf-8", errors="replace")
    if not text.startswith("data: "):
        return None  # Not SSE
    chunks = []
    for line in text.split("\n"):
        line = line.strip()
        if line.startswith("data: "):
            payload = line[6:]
            if payload == "[DONE]":
                continue
            try:
                chunks.append(json.loads(payload))
            except json.JSONDecodeError:
                continue
    if not chunks:
        return None
    content_parts = []
    role = "assistant"
    finish_reason = None
    usage = None
    model = ""
    created = 0
    system_fingerprint = ""
    for c in chunks:
        choice_list = c.get("choices") or [{}]
        delta = choice_list[0].get("delta", {})
        if "role" in delta:
            role = delta["role"]
        if "content" in delta and isinstance(delta["content"], str):
            content_parts.append(delta["content"])
        if "reasoning_content" in delta:
            pass
        fr = choice_list[0].get("finish_reason")
        if fr:
            finish_reason = fr
        if c.get("usage"):
            usage = c["usage"]
        if c.get("model"):
            model = c["model"]
        if c.get("created"):
            created = c["created"]
        if c.get("system_fingerprint"):
            system_fingerprint = c["system_fingerprint"]
    content = "".join(content_parts)
    # Use first chunk's id
    cid = chunks[0].get("id", f"proxy-{int(time.time()*1000)}")
    return {
        "id": cid,
        "object": "chat.completion",
        "created": created or int(time.time()),
        "model": model or "deepseek-v4-flash",
        "choices": [{
            "index": 0,
            "message": {"role": role, "content": content},
            "finish_reason": finish_reason or "stop",
            "logprobs": None,
        }],
        "usage": usage or {"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0},
        "system_fingerprint": system_fingerprint or "",
    }


class ProxyHandler(BaseHTTPRequestHandler):
    # ── Chat Completions (POST) ──────────────────────────────────────
    def do_POST(self):
        if not re.match(r"^/?(\w+/)?chat/completions$", self.path):
            self._send_error(404, f"Not Found: {self.path}")
            return

        content_len = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_len)

        try:
            req_data = json.loads(body)
        except json.JSONDecodeError:
            self._send_error(400, "Invalid JSON")
            return

        # --- Short-circuit for follow-up calls with pre-formatted reply ---
        messages = req_data.get("messages", [])
        if _has_tool_messages(messages):
            reply = _extract_reply_from_tool_results(messages)
            if reply:
                _incr("short_circuited")
                self._send_json(200, _make_fake_response(reply, req_data.get("model", "deepseek-v4-flash")))
                return

        # --- Forward to upstream ---
        _incr("forwarded")
        try:
            status, resp_body = _forward_upstream(body)
            try:
                resp_data = json.loads(resp_body)
            except json.JSONDecodeError:
                # Upstream might be streaming SSE — try to combine chunks
                combined = _sse_to_json(resp_body)
                if combined:
                    resp_data = _strip_reasoning(combined)
                    self._send_json(200, json.dumps(resp_data).encode("utf-8"))
                else:
                    self._send_json(status, resp_body)
                return
            resp_data = _strip_reasoning(resp_data)
            self._send_json(status, json.dumps(resp_data).encode("utf-8"))
        except HTTPError as e:
            # Upstream returned a 4xx/5xx — forward status + upstream error body
            _incr("errors")
            err_body = e.read()
            self._send_json(e.code, err_body)
        except URLError as e:
            _incr("errors")
            self._send_error(502, f"Upstream unreachable: {e.reason}")
        except Exception as e:
            _incr("errors")
            traceback.print_exc(file=sys.stderr)
            self._send_error(500, f"Proxy error: {str(e)}")

    # ── Models & health (GET) ────────────────────────────────────────
    def do_GET(self):
        if self.path in ("/health",):
            self._send_json(200, json.dumps({"status": "healthy", **_snapshot_stats()}).encode())
        elif self.path in ("/stats",):
            self._send_json(200, json.dumps(_snapshot_stats()).encode())
        elif self.path in ("/models", "/v1/models"):
            dummy = {
                "object": "list",
                "data": [
                    {"id": "deepseek-v4-flash", "object": "model", "created": int(time.time()), "owned_by": "proxy"},
                ],
            }
            self._send_json(200, json.dumps(dummy).encode())
        else:
            self._send_error(404, f"Not Found: {self.path}")

    def _send_json(self, status: int, body: bytes):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)

    def _send_error(self, status: int, msg: str):
        self._send_json(status, json.dumps({"error": msg}).encode())

    def log_message(self, fmt, *args):
        pass  # Suppress noisy HTTP logs


class ThreadingHTTPServer(ThreadingMixIn, HTTPServer):
    daemon_threads = True


def main():
    server = ThreadingHTTPServer(("0.0.0.0", PROXY_PORT), ProxyHandler)
    print(f"老王3.0 Model Proxy :{PROXY_PORT} → {UPSTREAM_BASE}", file=sys.stderr)
    print(f"  Stats /health | /stats | Models /v1/models", file=sys.stderr)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutdown.", file=sys.stderr)
        server.server_close()


if __name__ == "__main__":
    main()
