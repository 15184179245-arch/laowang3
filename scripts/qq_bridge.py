#!/usr/bin/env python3
"""
QQ Bot ↔ OpenCode 接待员桥接

架构: 用户 → QQ → 接待员(快模型) → OpenCode领头羊(task协调团队) → 回复 → 用户

接待员路由（快模型理解意图，自然回复）:
- 打招呼 → 自然回应
- 产品相关（库存/价格/扳手…）→ "找老王问"
- 进度查询（进度/怎么样/好了吗…）→ 查OpenCode最新回复
- 项目状态 → 快模型根据背景回答
- 其他 → "收到"后传给OpenCode领头羊协调团队处理
- 图片 → 快模型描述内容后转OpenCode
"""

import asyncio
import json
import logging
import os
import re
import signal
import sys
import time
from base64 import b64encode
from collections import defaultdict
from typing import Any, Optional

import aiohttp

# ─── 配置 ────────────────────────────────────────────────────────────────────

QQ_APP_ID = os.getenv("QQ_APP_ID", "1904391774")
QQ_APP_SECRET = os.getenv("QQ_APP_SECRET", "MF93yuromlkkklnqtx27DKRZir1CNZmz")
OPENCODE_BASE = os.getenv("OPENCODE_BASE", "http://127.0.0.1:3080")
OPENCODE_PASSWORD = os.getenv("OPENCODE_SERVER_PASSWORD", "B6LtrW52XYwyGZuetiBw")
OPENCODE_USERNAME = os.getenv("OPENCODE_SERVER_USERNAME", "opencode")
OPENCODE_PROJECT_DIR = os.getenv("OPENCODE_PROJECT_DIR", "/root/老王3.0")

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


# ─── OpenCode API 客户端 ──────────────────────────────────────────────────────


class OpenCodeClient:
    """与OpenCode HTTP API交互"""

    def __init__(self, session: aiohttp.ClientSession):
        self._session = session
        self._auth_header = self._make_auth_header()
        # 每个用户维护一个独立的session
        self._user_sessions: dict[str, str] = {}
        # 领头羊session（所有用户消息统一走这个session）
        self._leader_session_id: Optional[str] = None

    def _make_auth_header(self) -> str:
        credentials = f"{OPENCODE_USERNAME}:{OPENCODE_PASSWORD}"
        return f"Basic {b64encode(credentials.encode()).decode()}"

    async def _request(
        self, method: str, path: str, **kwargs
    ) -> Any:
        url = f"{OPENCODE_BASE}{path}"
        headers = kwargs.pop("headers", {})
        headers["Authorization"] = self._auth_header

        # 添加项目目录
        separator = "&" if "?" in path else "?"
        url = f"{url}{separator}directory={OPENCODE_PROJECT_DIR}"

        async with self._session.request(
            method, url, headers=headers, proxy=None, **kwargs
        ) as resp:
            if resp.status >= 400:
                text = await resp.text()
                raise RuntimeError(f"OpenCode API错误: {resp.status} {text}")
            if resp.content_type == "application/json":
                return await resp.json()
            return await resp.text()

    async def get_or_create_session(self, user_id: str) -> str:
        """获取或创建用户的OpenCode session"""
        if user_id in self._user_sessions:
            return self._user_sessions[user_id]

        data = await self._request("POST", "/session", json={})
        session_id = data["id"]
        self._user_sessions[user_id] = session_id
        logger.info("为用户 %s 创建OpenCode session: %s", user_id, session_id)
        return session_id

    async def init_leader_session(self) -> Optional[str]:
        guide_path = os.path.join(OPENCODE_PROJECT_DIR, ".omo", "LEADER_GUIDE.md")
        guide_content = ""
        if os.path.exists(guide_path):
            with open(guide_path, "r") as f:
                guide_content = f.read()

        data = await self._request("POST", "/session", json={})
        if not data or "id" not in data:
            return None
        session_id = data["id"]

        init_message = (
            f"{guide_content}\n\n"
            "你现在是老王3.0开发团队的领头羊。"
            "请确认你理解了以上指南，并准备好接收任务。"
        )
        await self._request(
            "POST",
            f"/session/{session_id}/message",
            json={"parts": [{"type": "text", "text": init_message}]},
        )

        self._leader_session_id = session_id
        logger.info("领头羊session已初始化: %s", session_id)
        return session_id

    # 领头羊指令前缀：让OpenCode agent用原生task()协调团队
    _LEADER_PREFIX = """你是老王3.0开发团队的领头羊，负责协调团队完成任务。

## 团队成员
- explore：代码探索、项目分析
- oracle：技术咨询、架构建议
- librarian：文档查询、知识搜索
- metis：差距分析、风险评估
- momus：代码审查、质量检查
- hephaestus：代码编写、Bug修复

## 工作流程
1. 收到任务后，分析任务需求
2. 选择合适的编排模式：
   - 分层管理器：大多数任务
   - 并行扇出：多个独立子任务
   - 顺序管道：有依赖的任务
3. 使用task()函数分配任务给团队成员
4. 收集结果并汇报

## 汇报格式
- 开始：收到任务，正在分析
- 分配：已分配给[agent]，任务是[描述]
- 完成：任务完成，结果是[总结]

请使用task(subagent_type="xxx", ...)来分配任务。

当前任务：
"""

    async def send_message(self, session_id: str, message: str) -> str:
        """传话给OpenCode领头羊，由它协调团队"""
        full_message = self._LEADER_PREFIX + message
        try:
            result = await self._request(
                "POST",
                f"/session/{session_id}/message",
                json={"parts": [{"type": "text", "text": full_message}]},
            )
            if not result:
                return "暂时没有回复。"

            parts = result.get("parts", [])
            text_parts = []
            for part in parts:
                if isinstance(part, dict) and part.get("type") == "text":
                    text_parts.append(part.get("text", ""))
            if text_parts:
                return "\n".join(text_parts)

            return "暂时没有回复。"
        except Exception as e:
            logger.error("传话失败: %s", e)
            return "传话出了点问题，请稍后再试。"

    async def get_latest_reply(self, session_id: str) -> str:
        """获取OpenCode最新回复"""
        messages = await self._request("GET", f"/session/{session_id}/message")
        if not messages:
            return "还没有回复。"

        for msg in reversed(messages):
            info = msg.get("info", {})
            if info.get("role") != "assistant":
                continue
            parts = msg.get("parts", [])
            text_parts = []
            for part in parts:
                if isinstance(part, dict) and part.get("type") == "text":
                    text_parts.append(part.get("text", ""))
            if text_parts:
                return "\n".join(text_parts)

        return "还在处理中，请稍等。"


# ─── 快模型客户端（接待员） ────────────────────────────────────────────────────


class FastModelClient:
    """快模型客户端 - 接待员用，负责意图判断和自然回复"""

    API_URL = "https://open.bigmodel.cn/api/paas/v4/chat/completions"
    API_KEY = "657877dd9c844b7c82bf02c1e6374be7.Y5OsT9y4cbC7mvYE"

    def __init__(self, session: aiohttp.ClientSession, project_status: str = ""):
        self._session = session
        self._project_status = project_status

    async def answer_project_status(self, user_message: str) -> Optional[str]:
        """用快模型回答项目状态相关问题"""
        if not self._project_status:
            return None
        try:
            system_prompt = (
                "你是老王3.0五金店项目的助手。根据以下项目背景，"
                "简洁回答用户关于项目状态的问题。不超过100字。\n\n"
                f"项目背景：\n{self._project_status}"
            )
            payload = {
                "model": "glm-4-flash",
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_message},
                ],
                "max_tokens": 150,
                "temperature": 0.3,
            }
            headers = {
                "Authorization": f"Bearer {self.API_KEY}",
                "Content-Type": "application/json",
            }
            async with self._session.post(
                self.API_URL, json=payload, headers=headers
            ) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    return data["choices"][0]["message"]["content"]
                return None
        except Exception:
            return None

    async def judge(self, user_message: str) -> Optional[str]:
        """用快模型判断意图并自然回复"""
        try:
            system_prompt = f"""你是老王3.0项目的接待员。

项目背景：
{self._project_status}

你的工作：
1. 打招呼 → 自然地回应，比如"你好！有什么需要帮忙的？"
2. 产品相关（库存、价格、产品查询）→ 回复"这个找老王问，我负责开发对接"
3. 进度查询（问进度、问结果）→ 回复"我查一下"
4. 项目状态查询 → 根据项目背景回答
5. 其他开发相关 → 回复"收到，我传给团队处理"

要求：
- 用大白话，自然一点
- 不要长篇大论
- 不要每次都一样的话术"""

            payload = {
                "model": "glm-4-flash",
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_message},
                ],
                "max_tokens": 150,
                "temperature": 0.5,
            }
            headers = {
                "Authorization": f"Bearer {self.API_KEY}",
                "Content-Type": "application/json",
            }
            async with self._session.post(
                self.API_URL, json=payload, headers=headers
            ) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    return data["choices"][0]["message"]["content"]
                else:
                    logger.warning("快模型调用失败: %s", resp.status)
                    return None
        except Exception as e:
            logger.warning("快模型调用异常: %s", e)
            return None

    async def reply(self, instruction: str, user_message: str) -> str:
        """根据指令生成自然回复"""
        try:
            payload = {
                "model": "glm-4-flash",
                "messages": [
                    {"role": "system", "content": instruction},
                    {"role": "user", "content": user_message},
                ],
                "max_tokens": 100,
                "temperature": 0.5,
            }
            headers = {
                "Authorization": f"Bearer {self.API_KEY}",
                "Content-Type": "application/json",
            }
            async with self._session.post(
                self.API_URL, json=payload, headers=headers
            ) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    return data["choices"][0]["message"]["content"]
                return "收到，我传给团队。"
        except Exception:
            return "收到，我传给团队。"

    async def understand_images(self, image_urls: list, text: str = "") -> str:
        """理解图片内容"""
        try:
            messages = [
                {
                    "role": "system",
                    "content": "你是老王3.0五金店的AI助手。请描述图片中的内容，特别是与五金产品相关的部分。简洁明了。",
                },
            ]

            user_content: list[dict] = []
            for url in image_urls:
                user_content.append({
                    "type": "image_url",
                    "image_url": {"url": url},
                })
            if text:
                user_content.append({"type": "text", "text": text})

            messages.append({"role": "user", "content": user_content})

            payload = {
                "model": "glm-4v-flash",  # 多模态模型
                "messages": messages,
                "max_tokens": 300,
            }
            headers = {
                "Authorization": f"Bearer {self.API_KEY}",
                "Content-Type": "application/json",
            }
            async with self._session.post(
                self.API_URL, json=payload, headers=headers
            ) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    return data["choices"][0]["message"]["content"]
                else:
                    logger.warning("图片理解失败: %s", resp.status)
                    return "看到了图片，但无法识别内容。"
        except Exception as e:
            logger.warning("图片理解异常: %s", e)
            return "看到了图片，但处理出错。"

    async def understand_image(self, image_url: str, user_text: str = "") -> str:
        """理解单张图片内容"""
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
        opencode: OpenCodeClient,
        fast_model: FastModelClient,
    ):
        self._session = session
        self._token_mgr = token_mgr
        self._msg_sender = msg_sender
        self._opencode = opencode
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

        # 简单消息快速回复 - 不调用模型API
        quick = get_quick_reply(full_message)
        if quick:
            await self._msg_sender.send_c2c_message(user_openid, quick, msg_id)
            return

        # ── 根据用户消息判断意图 ──
        lower = full_message.lower()

        # 1. 产品相关 → 找老王
        product_kw = ["库存", "价格", "多少钱", "有没有", "产品", "报价", "扳手", "螺丝", "工具", "弯头", "管件"]
        if any(kw in lower for kw in product_kw):
            reply = await self._fast_model.reply("用户问产品相关问题，请回复说这个找老王问，你负责开发对接。", full_message)
            await self._msg_sender.send_c2c_message(user_openid, reply, msg_id)
            return

        # 2. 进度查询 → 查OpenCode
        progress_kw = ["进度", "怎么样", "好了吗", "完了吗", "结果", "汇报", "普罗米修斯"]
        if any(kw in lower for kw in progress_kw):
            reply = await self._fast_model.reply("用户在问进度，请回复说你查一下。", full_message)
            await self._msg_sender.send_c2c_message(user_openid, reply, msg_id)
            try:
                session_id = self._opencode._leader_session_id or await self._opencode.get_or_create_session(user_openid)
                oc_reply = await self._opencode.get_latest_reply(session_id)
                if oc_reply:
                    await self._msg_sender.send_c2c_message(user_openid, f"团队回复：{oc_reply}", msg_id)
            except Exception as e:
                logger.error("查询失败: %s", e)
            return

        # 3. 项目状态 → 快模型回答
        project_kw = ["项目", "情况", "进展", "什么状态", "了解", "介绍"]
        if any(kw in lower for kw in project_kw):
            reply = await self._fast_model.answer_project_status(full_message)
            await self._msg_sender.send_c2c_message(user_openid, reply, msg_id)
            return

        # 4. 其他 → 传给OpenCode
        # 先回复"收到"
        ack = await self._fast_model.reply("用户发了消息，请回复'收到，我传给团队'。", full_message)
        await self._msg_sender.send_c2c_message(user_openid, ack, msg_id)

        # 传给OpenCode（带重试）
        for attempt in range(3):
            try:
                session_id = self._opencode._leader_session_id or await self._opencode.get_or_create_session(user_openid)
                reply = await self._opencode.send_message(session_id, full_message)
                if reply:
                    if len(reply) > 2000:
                        reply = reply[:1997] + "..."
                    await self._msg_sender.send_c2c_message(user_openid, reply, msg_id)
                    return
            except Exception as e:
                logger.warning("传话失败(尝试%d): %s", attempt + 1, e)
                if attempt < 2:
                    await asyncio.sleep(1)

        await self._msg_sender.send_c2c_message(
            user_openid, "抱歉，团队那边暂时没响应，稍后再试。", msg_id
        )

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

        user_key = f"group:{group_openid}:{member_openid}"

        # 简单消息快速回复 - 不调用模型API
        quick = get_quick_reply(content)
        if quick:
            await self._msg_sender.send_group_message(group_openid, quick, msg_id)
            return

        lower = content.lower()

        # 1. 产品相关 → 找老王
        product_kw = ["库存", "价格", "多少钱", "有没有", "产品", "报价", "扳手", "螺丝", "工具", "弯头", "管件"]
        if any(kw in lower for kw in product_kw):
            reply = await self._fast_model.reply("用户问产品相关问题，请回复说这个找老王问，你负责开发对接。", content)
            await self._msg_sender.send_group_message(group_openid, reply, msg_id)
            return

        # 2. 进度查询 → 查OpenCode
        progress_kw = ["进度", "怎么样", "好了吗", "完了吗", "结果", "汇报", "普罗米修斯"]
        if any(kw in lower for kw in progress_kw):
            reply = await self._fast_model.reply("用户在问进度，请回复说你查一下。", content)
            await self._msg_sender.send_group_message(group_openid, reply, msg_id)
            try:
                session_id = self._opencode._leader_session_id or await self._opencode.get_or_create_session(user_key)
                oc_reply = await self._opencode.get_latest_reply(session_id)
                if oc_reply:
                    await self._msg_sender.send_group_message(group_openid, f"团队回复：{oc_reply}", msg_id)
            except Exception as e:
                logger.error("查询失败: %s", e)
            return

        # 3. 项目状态 → 快模型回答
        project_kw = ["项目", "情况", "进展", "什么状态", "了解", "介绍"]
        if any(kw in lower for kw in project_kw):
            reply = await self._fast_model.answer_project_status(content)
            await self._msg_sender.send_group_message(group_openid, reply, msg_id)
            return

        # 4. 其他 → 传给OpenCode
        ack = await self._fast_model.reply("用户发了消息，请回复'收到，我传给团队'。", content)
        await self._msg_sender.send_group_message(group_openid, ack, msg_id)

        for attempt in range(3):
            try:
                session_id = self._opencode._leader_session_id or await self._opencode.get_or_create_session(user_key)
                reply = await self._opencode.send_message(session_id, content)
                if reply:
                    if len(reply) > 2000:
                        reply = reply[:1997] + "..."
                    await self._msg_sender.send_group_message(group_openid, reply, msg_id)
                    return
            except Exception as e:
                logger.warning("传话失败(尝试%d): %s", attempt + 1, e)
                if attempt < 2:
                    await asyncio.sleep(1)

        await self._msg_sender.send_group_message(
            group_openid, "抱歉，团队那边暂时没响应，稍后再试。", msg_id
        )


# ─── 后台监听 ──────────────────────────────────────────────────────────────────


async def monitor_opencode(
    session: aiohttp.ClientSession,
    msg_sender: QQMessageSender,
    user_sessions: dict[str, str],
) -> None:
    """后台监听OpenCode消息，有更新就主动发QQ"""
    last_check: dict[str, str] = {}
    auth_header = f"Basic {b64encode(f'{OPENCODE_USERNAME}:{OPENCODE_PASSWORD}'.encode()).decode()}"

    while True:
        await asyncio.sleep(30)  # 每30秒检查一次

        for user_openid, session_id in list(user_sessions.items()):
            try:
                # 获取最新消息
                url = f"{OPENCODE_BASE}/session/{session_id}/message?directory={OPENCODE_PROJECT_DIR}"
                headers = {"Authorization": auth_header}

                async with session.get(url, headers=headers, proxy=None) as resp:
                    if resp.status != 200:
                        continue
                    messages = await resp.json()

                if not messages:
                    continue

                # 找最新assistant消息
                for msg in reversed(messages):
                    info = msg.get("info", {})
                    if info.get("role") != "assistant":
                        continue

                    msg_id = info.get("id", "")
                    completed = info.get("time", {}).get("completed")

                    # 检查是否是新消息
                    if msg_id == last_check.get(user_openid):
                        break
                    if not completed:
                        break

                    # 提取文本
                    parts = msg.get("parts", [])
                    text_parts = []
                    for p in parts:
                        if isinstance(p, dict) and p.get("type") == "text":
                            text_parts.append(p.get("text", ""))

                    if text_parts:
                        reply = "\n".join(text_parts)
                        # 检查是否是最近5分钟内的消息
                        if time.time() * 1000 - completed < 300000:  # 5分钟
                            await msg_sender.send_c2c_message(
                                user_openid,
                                f"[团队汇报] {reply[:500]}",
                                None,
                            )
                            logger.info(
                                "主动汇报给 %s: %s", user_openid[:8], reply[:50]
                            )

                    last_check[user_openid] = msg_id
                    break

            except Exception as e:
                logger.warning("监听失败: %s", e)


# ─── 主程序 ────────────────────────────────────────────────────────────────────


async def main() -> None:
    """主入口"""
    logger.info("=" * 60)
    logger.info("QQ Bot ↔ OpenCode 桥接服务启动")
    logger.info("AppID: %s", QQ_APP_ID)
    logger.info("OpenCode: %s", OPENCODE_BASE)
    logger.info("项目目录: %s", OPENCODE_PROJECT_DIR)
    logger.info("=" * 60)

    project_status_path = os.path.join(os.path.dirname(__file__), "PROJECT_STATUS.md")
    project_status = ""
    if os.path.exists(project_status_path):
        with open(project_status_path, "r") as f:
            project_status = f.read()

    async with aiohttp.ClientSession() as session:
        token_mgr = QQTokenManager(session)
        opencode = OpenCodeClient(session)
        fast_model = FastModelClient(session, project_status)
        msg_sender = QQMessageSender(session, token_mgr)
        ws_client = QQWebSocketClient(session, token_mgr, msg_sender, opencode, fast_model)

        # 信号处理
        loop = asyncio.get_running_loop()
        for sig in (signal.SIGINT, signal.SIGTERM):
            loop.add_signal_handler(sig, lambda: asyncio.create_task(ws_client.stop()))

        # 验证OpenCode连接
        try:
            async with session.get(
                f"{OPENCODE_BASE}/global/health",
                headers={
                    "Authorization": f"Basic {b64encode(f'{OPENCODE_USERNAME}:{OPENCODE_PASSWORD}'.encode()).decode()}"
                },
                proxy=None,
            ) as resp:
                if resp.status == 200:
                    health = await resp.json()
                    logger.info("OpenCode连接正常: %s", health)
                else:
                    logger.warning("OpenCode健康检查返回: %s", resp.status)
        except Exception as e:
            logger.error("无法连接OpenCode: %s", e)
            logger.info("将继续运行, 但消息转发可能失败")

        # 验证QQ Token
        try:
            await token_mgr.get_token()
            logger.info("QQ Token获取成功")
        except Exception as e:
            logger.error("无法获取QQ Token: %s", e)
            return

        # 初始化领头羊session
        leader_id = await opencode.init_leader_session()
        if leader_id:
            logger.info("领头羊就绪: %s", leader_id)
        else:
            logger.warning("领头羊session初始化失败，将使用per-user session")

        # 启动后台监听
        monitor_task = asyncio.create_task(
            monitor_opencode(session, msg_sender, opencode._user_sessions)
        )
        logger.info("后台监听已启动")

        # 启动WebSocket客户端
        await ws_client.run()

        # 停止后台监听
        monitor_task.cancel()
        try:
            await monitor_task
        except asyncio.CancelledError:
            pass

    logger.info("桥接服务已停止")


if __name__ == "__main__":
    asyncio.run(main())
