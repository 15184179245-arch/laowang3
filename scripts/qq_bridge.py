#!/usr/bin/env python3
"""
QQ Bot 接待员桥接 — 简单够用五金店AI店员助手

架构: 用户 → QQ → 接待员(快模型) → 查价/代理 → 回复 → 用户

接待员路由:
- 打招呼 → 自然回应
- 商品查价 → 直连查价或交代理处理
- 其他 → 简短回应
"""

import asyncio
import json
import logging
import os
import re
import signal
import sys
import time
from collections import defaultdict
from typing import Any, Optional

import aiohttp

# ─── 配置 ────────────────────────────────────────────────────────────────────

QQ_APP_ID = os.getenv("QQ_APP_ID", "1904262882")
QQ_APP_SECRET = os.getenv("QQ_APP_SECRET", "Qj3Ni4RoCb1RsKmFjEjFmKsR1cDpS6kP")

# MCP Server（老王核心）
MCP_HOST = "127.0.0.1"
MCP_PORT = 18766

# QQ API endpoints
QQ_TOKEN_URL = "https://bots.qq.com/app/getAppAccessToken"
QQ_GATEWAY_URL = "https://api.sgroup.qq.com/gateway"
QQ_API_BASE = "https://api.sgroup.qq.com"

# Intents: GROUP_AND_C2C_EVENT (1<<25) = 33554432
QQ_INTENTS = 1 << 25

# 心跳间隔(毫秒)
HEARTBEAT_INTERVAL = 45000

# 日志配置
LOG_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "logs")
os.makedirs(LOG_DIR, exist_ok=True)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[
        logging.StreamHandler(sys.stdout),
        logging.FileHandler(
            os.path.join(LOG_DIR, "qq_bridge.log"),
            encoding="utf-8",
        ),
    ],
)
logger = logging.getLogger("qq_bridge")

# ─── 简单消息快速回复 ─────────────────────────────────────────────────────────

# 简单消息快速回复映射 - 这些消息不需要调用模型API
QUICK_REPLIES: dict[str, str] = {
    "在吗": "在的，有什么需要帮忙的？",
    "在不在": "在的，有什么需要帮忙的？",
    "你好": "你好！有什么可以帮你的？",
    "您好": "您好！有什么可以帮你的？",
    "hi": "你好！有什么可以帮你的？",
    "hello": "你好！有什么可以帮你的？",
    "嗨": "嗨！有什么可以帮你的？",
    "喂": "在的，有什么需要帮忙的？",
    "有人吗": "在的，有什么需要帮忙的？",
    "在么": "在的，有什么需要帮忙的？",
    "在嘛": "在的，有什么需要帮忙的？",
}


def get_quick_reply(message: str) -> Optional[str]:
    """检查是否为简单消息，返回快速回复内容。不匹配则返回None。"""
    normalized = message.strip().lower()
    return QUICK_REPLIES.get(normalized)


def _format_batch_reply(items: list[dict]) -> str:
    found = []
    missed = []
    for r in items:
        if r.get("found"):
            name = r.get("name", "?")
            spec = r.get("spec", "")
            up = r.get("unit_price", 0)
            qty = r.get("qty", 1)
            st = r.get("subtotal", 0)
            spec_str = f"（{spec}）" if spec else ""
            found.append(f"· {name}{spec_str}  ¥{up}/单位 × {qty}  = ¥{st}")
        else:
            missed.append(r.get("name", "?"))

    reply = "报价清单：\n" + "\n".join(found) if found else ""
    total = sum(r.get("subtotal", 0) for r in items if r.get("found"))
    if total:
        reply += f"\n合计: ¥{round(total, 2)}"

    if missed:
        missed_str = "、".join(missed)
        reply += f"\n\n【智能体继续帮我找：{missed_str}】"

    return reply or "没查到。换个说法试试。"


# ─── QQ Token 管理 ────────────────────────────────────────────────────────────


class QQTokenManager:
    """管理QQ access_token的获取和刷新"""

    def __init__(self, session: aiohttp.ClientSession):
        self._session = session
        self._token: Optional[str] = None
        self._expires_at: float = 0

    async def get_token(self) -> str:
        if self._token and time.time() < self._expires_at - 60:
            return self._token
        return await self._refresh_token()

    async def _refresh_token(self) -> str:
        logger.info("刷新QQ access_token...")
        payload = {"appId": QQ_APP_ID, "clientSecret": QQ_APP_SECRET}
        async with self._session.post(QQ_TOKEN_URL, json=payload) as resp:
            if resp.status != 200:
                text = await resp.text()
                raise RuntimeError(f"获取token失败: {resp.status} {text}")
            data = await resp.json()
            self._token = data["access_token"]
            self._expires_at = time.time() + int(data.get("expires_in", 7200))
            logger.info("QQ access_token刷新成功, 有效期: %ss", data.get("expires_in"))
            return self._token


# ─── MCP 工具客户端 ────────────────────────────────────────────────────────────


class McpClient:
    """MCP工具客户端 - 直接调用老王MCP Server"""

    def __init__(self, session: aiohttp.ClientSession):
        self._session = session
        self._sid: Optional[str] = None

    async def _mcp_call(self, method: str, params: dict = None) -> dict:
        url = f"http://{MCP_HOST}:{MCP_PORT}/mcp"
        body = {"jsonrpc": "2.0", "id": 1, "method": method}
        if params:
            body["params"] = params
        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
        }
        if self._sid:
            headers["mcp-session-id"] = self._sid

        async with self._session.post(url, json=body, headers=headers) as resp:
            self._sid = resp.headers.get("mcp-session-id", self._sid)
            raw = await resp.text()
            for block in raw.split("\r\n\r\n"):
                if not block.strip():
                    continue
                for line in block.split("\r\n"):
                    if line.startswith("data: "):
                        return json.loads(line[6:])
            return json.loads(raw)

    async def init(self):
        r = await self._mcp_call("initialize", {
            "protocolVersion": "2024-11-05",
            "capabilities": {},
            "clientInfo": {"name": "qq_bridge", "version": "1"},
        })
        await self._mcp_call("notifications/initialized")
        return self._sid

    async def call_tool(self, name: str, args: dict):
        r = await self._mcp_call("tools/call", {"name": name, "arguments": args})
        for c in r.get("result", {}).get("content", []):
            if c.get("type") == "text":
                txt = c["text"]
                raw = txt[18:] if txt.startswith("structuredContent:") else txt
                try:
                    d = json.loads(raw)
                    if d.get("success"):
                        return d["data"]
                except:
                    pass
        return None

    async def search_products(self, keyword: str, limit: int = 5) -> list:
        data = await self.call_tool("search_products", {"keyword": keyword, "limit": limit})
        return data if isinstance(data, list) else []

    async def quick_pricing(self, items: list) -> tuple[list, float]:
        data = await self.call_tool("quick_pricing", {"items": items})
        if data and "items" in data:
            return data["items"], data.get("grand_total", 0)
        return [], 0.0

    async def search_knowledge(self, query: str) -> list:
        data = await self.call_tool("search_knowledge", {"query": query})
        return data if isinstance(data, list) else []


# ─── 快模型客户端（接待员） ────────────────────────────────────────────────────


class FastModelClient:
    """快模型客户端 - 接待员用，负责意图判断和自然回复"""

    API_URL = "https://api.siliconflow.cn/v1/chat/completions"
    API_KEY = "sk-naxovegktcserogeosvtoqghvxccysgmcjheihewhilvalmh"
    MODEL = "deepseek-ai/DeepSeek-V4-Flash"

    def __init__(self, session: aiohttp.ClientSession):
        self._session = session

    async def _call(self, messages: list, max_tokens: int = 150, temperature: float = 0.5) -> Optional[str]:
        try:
            payload = {
                "model": self.MODEL,
                "messages": messages,
                "max_tokens": max_tokens,
                "temperature": temperature,
            }
            headers = {
                "Authorization": f"Bearer {self.API_KEY}",
                "Content-Type": "application/json",
            }
            async with self._session.post(self.API_URL, json=payload, headers=headers) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    return data["choices"][0]["message"]["content"]
                logger.warning("模型调用失败: %s", resp.status)
                return None
        except Exception as e:
            logger.warning("模型调用异常: %s", e)
            return None

    async def judge(self, user_message: str) -> Optional[str]:
        system_prompt = "你是老王五金店AI店员。没查到就说没查到，别编。"
        return await self._call([
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message},
        ], max_tokens=50, temperature=0.1)

    async def understand_images(self, image_urls: list, text: str = "") -> str:
        try:
            messages = [
                {"role": "system", "content": "你是老王3.0五金店的AI助手。请描述图片中的内容，特别是与五金产品相关的部分。简洁明了。"},
            ]
            user_content: list[dict] = []
            for url in image_urls:
                user_content.append({"type": "image_url", "image_url": {"url": url}})
            if text:
                user_content.append({"type": "text", "text": text})
            messages.append({"role": "user", "content": user_content})
            payload = {
                "model": self.MODEL,
                "messages": messages,
                "max_tokens": 300,
            }
            headers = {
                "Authorization": f"Bearer {self.API_KEY}",
                "Content-Type": "application/json",
            }
            async with self._session.post(self.API_URL, json=payload, headers=headers) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    return data["choices"][0]["message"]["content"]
                logger.warning("图片理解失败: %s", resp.status)
                return "看到了图片，但无法识别内容。"
        except Exception as e:
            logger.warning("图片理解异常: %s", e)
            return "看到了图片，但处理出错。"

    async def understand_image(self, image_url: str, user_text: str = "") -> str:
        return await self.understand_images([image_url], user_text)


# ─── QQ 消息发送 ──────────────────────────────────────────────────────────────


class QQMessageSender:
    """发送QQ消息"""

    def __init__(self, session: aiohttp.ClientSession, token_mgr: QQTokenManager):
        self._session = session
        self._token_mgr = token_mgr
        self._msg_seq_counter: dict[str, int] = defaultdict(int)

    async def _get_headers(self) -> dict:
        token = await self._token_mgr.get_token()
        return {
            "Authorization": f"QQBot {token}",
            "Content-Type": "application/json",
        }

    async def send_c2c_message(
        self,
        user_openid: str,
        content: str,
        msg_id: Optional[str] = None,
    ) -> None:
        """发送单聊消息"""
        headers = await self._get_headers()
        url = f"{QQ_API_BASE}/v2/users/{user_openid}/messages"

        self._msg_seq_counter[user_openid] += 1
        payload: dict[str, Any] = {
            "content": content,
            "msg_type": 0,  # 文本消息
            "msg_seq": self._msg_seq_counter[user_openid],
        }
        if msg_id:
            payload["msg_id"] = msg_id

        async with self._session.post(url, headers=headers, json=payload) as resp:
            if resp.status != 200:
                text = await resp.text()
                logger.error("发送单聊消息失败: %s %s", resp.status, text)
            else:
                logger.info("单聊消息发送成功: %s", user_openid[:8] + "...")

    async def send_group_message(
        self,
        group_openid: str,
        content: str,
        msg_id: Optional[str] = None,
    ) -> None:
        """发送群聊消息"""
        headers = await self._get_headers()
        url = f"{QQ_API_BASE}/v2/groups/{group_openid}/messages"

        self._msg_seq_counter[group_openid] += 1
        payload: dict[str, Any] = {
            "content": content,
            "msg_type": 0,
            "msg_seq": self._msg_seq_counter[group_openid],
        }
        if msg_id:
            payload["msg_id"] = msg_id

        async with self._session.post(url, headers=headers, json=payload) as resp:
            if resp.status != 200:
                text = await resp.text()
                logger.error("发送群聊消息失败: %s %s", resp.status, text)
            else:
                logger.info("群聊消息发送成功: %s", group_openid[:8] + "...")


# ─── WebSocket 客户端 ─────────────────────────────────────────────────────────


class QQWebSocketClient:
    """QQ Bot WebSocket客户端"""

    def __init__(
        self,
        session: aiohttp.ClientSession,
        token_mgr: QQTokenManager,
        msg_sender: QQMessageSender,
        mcp: McpClient,
        fast_model: FastModelClient,
    ):
        self._session = session
        self._token_mgr = token_mgr
        self._msg_sender = msg_sender
        self._mcp = mcp
        self._fast_model = fast_model
        self._ws: Optional[aiohttp.ClientWebSocketResponse] = None
        self._heartbeat_task: Optional[asyncio.Task] = None
        self._session_id: Optional[str] = None
        self._last_seq: Optional[int] = None
        self._running = False
        # 并发任务跟踪
        self._active_tasks: set[asyncio.Task] = set()

    async def connect(self) -> None:
        """连接到QQ WebSocket Gateway"""
        # 获取gateway地址
        token = await self._token_mgr.get_token()
        headers = {"Authorization": f"QQBot {token}"}

        async with self._session.get(QQ_GATEWAY_URL, headers=headers) as resp:
            if resp.status != 200:
                text = await resp.text()
                raise RuntimeError(f"获取gateway失败: {resp.status} {text}")
            data = await resp.json()
            gateway_url = data["url"]
            logger.info("获取到gateway地址: %s", gateway_url)

        # 建立WebSocket连接
        self._ws = await self._session.ws_connect(gateway_url)
        logger.info("WebSocket连接已建立")
        self._running = True

    async def run(self) -> None:
        """主运行循环"""
        self._running = True
        retry_delay = 1
        max_retry_delay = 60

        while self._running:
            try:
                await self.connect()
                retry_delay = 1  # 连接成功, 重置重试延迟

                async for msg in self._ws:
                    if msg.type == aiohttp.WSMsgType.TEXT:
                        await self._handle_message(msg.data)
                    elif msg.type == aiohttp.WSMsgType.ERROR:
                        logger.error("WebSocket错误: %s", self._ws.exception())
                        break
                    elif msg.type in (
                        aiohttp.WSMsgType.CLOSED,
                        aiohttp.WSMsgType.CLOSING,
                    ):
                        logger.warning("WebSocket连接关闭")
                        break

            except Exception as e:
                logger.error("连接异常: %s", e)

            finally:
                await self._cleanup()

            if not self._running:
                break

            logger.info("将在 %d 秒后重连...", retry_delay)
            await asyncio.sleep(retry_delay)
            retry_delay = min(retry_delay * 2, max_retry_delay)

    async def stop(self) -> None:
        """停止客户端"""
        self._running = False
        await self._cleanup()

    async def _cleanup(self) -> None:
        """清理连接资源"""
        if self._heartbeat_task and not self._heartbeat_task.done():
            self._heartbeat_task.cancel()
            try:
                await self._heartbeat_task
            except asyncio.CancelledError:
                pass
        if self._ws and not self._ws.closed:
            await self._ws.close()
        for task in self._active_tasks:
            task.cancel()
        for task in list(self._active_tasks):
            try:
                await task
            except asyncio.CancelledError:
                pass
        self._active_tasks.clear()

    async def _handle_message(self, raw: str) -> None:
        """处理收到的WebSocket消息"""
        try:
            data = json.loads(raw)
        except json.JSONDecodeError:
            logger.warning("无法解析消息: %s", raw[:200])
            return

        op = data.get("op")
        d = data.get("d")
        t = data.get("t")
        s = data.get("s")

        if s is not None:
            self._last_seq = s

        if op == 10:  # Hello
            heartbeat_interval = d.get("heartbeat_interval", HEARTBEAT_INTERVAL)
            logger.info("收到Hello, 心跳间隔: %dms", heartbeat_interval)
            self._heartbeat_task = asyncio.create_task(
                self._heartbeat_loop(heartbeat_interval / 1000)
            )
            await self._identify()

        elif op == 11:  # Heartbeat ACK
            logger.debug("心跳确认")

        elif op == 0:  # Dispatch
            await self._handle_dispatch(t, d)

        elif op == 7:  # Reconnect
            logger.warning("服务端要求重连")
            if self._ws and not self._ws.closed:
                await self._ws.close()

        elif op == 9:  # Invalid Session
            logger.error("无效会话, 将重新连接")
            self._session_id = None
            if self._ws and not self._ws.closed:
                await self._ws.close()

    async def _identify(self) -> None:
        """发送鉴权请求"""
        token = await self._token_mgr.get_token()
        identify = {
            "op": 2,
            "d": {
                "token": f"QQBot {token}",
                "intents": QQ_INTENTS,
                "shard": [0, 1],
                "properties": {
                    "$os": "linux",
                    "$browser": "qq_bridge",
                    "$device": "qq_bridge",
                },
            },
        }
        await self._ws.send_json(identify)
        logger.info("已发送鉴权请求")

    async def _heartbeat_loop(self, interval: float) -> None:
        """心跳循环"""
        try:
            while self._running and self._ws and not self._ws.closed:
                heartbeat = {"op": 1, "d": self._last_seq}
                await self._ws.send_json(heartbeat)
                logger.debug("发送心跳")
                await asyncio.sleep(interval)
        except asyncio.CancelledError:
            pass
        except Exception as e:
            logger.error("心跳异常: %s", e)

    def _spawn_task(self, coro) -> None:
        """创建并发任务并跟踪，异常安全"""
        task = asyncio.create_task(coro)
        self._active_tasks.add(task)
        task.add_done_callback(self._active_tasks.discard)
        task.add_done_callback(self._handle_task_exception)

    def _handle_task_exception(self, task: asyncio.Task) -> None:
        if task.cancelled():
            return
        exc = task.exception()
        if exc:
            logger.error("并发任务异常: %s", exc)

    async def _handle_dispatch(self, event_type: str, data: dict) -> None:
        """处理Dispatch事件"""
        if event_type == "READY":
            self._session_id = data.get("session_id")
            user = data.get("user", {})
            logger.info(
                "机器人已就绪: %s (ID: %s), session: %s",
                user.get("username"),
                user.get("id"),
                self._session_id,
            )

        elif event_type == "C2C_MESSAGE_CREATE":
            self._spawn_task(self._handle_c2c_message(data))

        elif event_type == "GROUP_AT_MESSAGE_CREATE":
            self._spawn_task(self._handle_group_message(data))

        elif event_type == "FRIEND_ADD":
            logger.info("新好友添加: %s", data.get("author", {}).get("user_openid"))

        elif event_type == "GROUP_ADD_ROBOT":
            logger.info("机器人被添加到群: %s", data.get("group_openid"))

    async def _handle_c2c_message(self, data: dict) -> None:
        """处理单聊消息"""
        author = data.get("author", {})
        user_openid = author.get("user_openid", "")
        content = data.get("content", "").strip()
        msg_id = data.get("id", "")
        attachments = data.get("attachments", [])

        # 处理附件（图片）
        image_desc = ""
        for att in attachments:
            if att.get("content_type") == "image":
                url = att.get("url", "")
                if url:
                    logger.info("收到图片: %s", url[:50])
                    image_desc = await self._fast_model.understand_image(url, content)

        # 组合消息
        full_message = ""
        if image_desc:
            full_message += f"[图片: {image_desc}] "
        if content:
            full_message += content

        if not full_message:
            return

        logger.info("收到消息 [%s]: %s", user_openid[:8], full_message[:50])

        # 简单消息快速回复
        quick = get_quick_reply(full_message)
        if quick:
            await self._msg_sender.send_c2c_message(user_openid, quick, msg_id)
            return

        # 先搜产品（客户说用途，搜索层能匹配到商品）
        try:
            results = await self._mcp.search_products(full_message, 30)
            if results:
                is_batch = len(results) > 0 and "found" in results[0]
                if is_batch:
                    reply = _format_batch_reply(results)
                else:
                    lines = []
                    for r in results[:5]:
                        name = r.get("name", "?")
                        price = r.get("sell_price", r.get("price", "?"))
                        stock = r.get("stock_qty", r.get("stock", "?"))
                        lines.append(f"· {name} — ¥{price}  库存{stock}")
                    reply = "找到这些：\n" + "\n".join(lines)
                if len(reply) > 2000:
                    reply = reply[:1997] + "..."
                await self._msg_sender.send_c2c_message(user_openid, reply, msg_id)
                return
        except Exception as e:
            logger.warning("搜产品失败: %s", e)

        # 产品没结果 → 查知识库
        try:
            results = await self._mcp.search_knowledge(full_message)
            if results:
                lines = []
                for r in results[:3]:
                    q = r.get("question", "")
                    a = r.get("answer", "")
                    if q and a:
                        lines.append(f"{q}\n{a}")
                    elif a:
                        lines.append(a)
                reply = "\n\n".join(lines)[:2000]
            else:
                reply = "没查到。换个说法试试。"
        except Exception as e:
            logger.warning("知识库查询失败: %s", e)
            reply = "查不到。"
        await self._msg_sender.send_c2c_message(user_openid, reply, msg_id)

    async def _handle_group_message(self, data: dict) -> None:
        """处理群聊@消息"""
        author = data.get("author", {})
        member_openid = author.get("member_openid", "")
        group_openid = data.get("group_openid", "")
        content = data.get("content", "").strip()
        msg_id = data.get("id", "")

        if not content:
            return

        content = re.sub(r"<@!\w+>", "", content).strip()

        if not content:
            return

        logger.info(
            "收到群聊消息 [%s/%s]: %s",
            group_openid[:8],
            member_openid[:8],
            content[:50],
        )

        # 简单消息快速回复
        quick = get_quick_reply(content)
        if quick:
            await self._msg_sender.send_group_message(group_openid, quick, msg_id)
            return

        # 先搜产品（客户说用途，搜索层能匹配到商品）
        try:
            results = await self._mcp.search_products(content, 30)
            if results:
                is_batch = len(results) > 0 and "found" in results[0]
                if is_batch:
                    reply = _format_batch_reply(results)
                else:
                    lines = []
                    for r in results[:5]:
                        name = r.get("name", "?")
                        price = r.get("sell_price", r.get("price", "?"))
                        stock = r.get("stock_qty", r.get("stock", "?"))
                        lines.append(f"· {name} — ¥{price}  库存{stock}")
                    reply = f"@{member_openid[:6]} 找到这些：\n" + "\n".join(lines)
                if len(reply) > 2000:
                    reply = reply[:1997] + "..."
                await self._msg_sender.send_group_message(group_openid, reply, msg_id)
                return
        except Exception as e:
            logger.warning("搜产品失败: %s", e)

        # 产品没结果 → 查知识库
        try:
            results = await self._mcp.search_knowledge(content)
            if results:
                lines = []
                for r in results[:3]:
                    q = r.get("question", "")
                    a = r.get("answer", "")
                    if q and a:
                        lines.append(f"{q}\n{a}")
                    elif a:
                        lines.append(a)
                reply = "\n\n".join(lines)[:2000]
                if member_openid:
                    reply = f"@{member_openid[:6]}\n{reply}"
            else:
                reply = f"@{member_openid[:6]} 没查到。换个说法试试。"
        except Exception as e:
            logger.warning("知识库查询失败: %s", e)
            reply = f"@{member_openid[:6]} 查不到。"
        await self._msg_sender.send_group_message(group_openid, reply, msg_id)


# ─── 主程序 ────────────────────────────────────────────────────────────────────


async def main() -> None:
    """主入口"""
    logger.info("=" * 60)
    logger.info("QQ Bot 桥接服务启动 — 直调MCP(18766)")
    logger.info("AppID: %s", QQ_APP_ID)
    logger.info("MCP: %s:%s", MCP_HOST, MCP_PORT)
    logger.info("=" * 60)

    async with aiohttp.ClientSession() as session:
        token_mgr = QQTokenManager(session)
        mcp = McpClient(session)
        fast_model = FastModelClient(session)
        msg_sender = QQMessageSender(session, token_mgr)
        ws_client = QQWebSocketClient(session, token_mgr, msg_sender, mcp, fast_model)

        # 信号处理
        loop = asyncio.get_running_loop()
        for sig in (signal.SIGINT, signal.SIGTERM):
            loop.add_signal_handler(sig, lambda: asyncio.create_task(ws_client.stop()))

        # 验证MCP连接
        try:
            await mcp.init()
            logger.info("MCP连接正常")
        except Exception as e:
            logger.error("无法连接MCP: %s", e)
            logger.info("将继续运行, 但查询可能失败")

        # 验证QQ Token
        try:
            await token_mgr.get_token()
            logger.info("QQ Token获取成功")
        except Exception as e:
            logger.error("无法获取QQ Token: %s", e)
            return

        # 启动WebSocket客户端
        await ws_client.run()

    logger.info("桥接服务已停止")


if __name__ == "__main__":
    asyncio.run(main())
