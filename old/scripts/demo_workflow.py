#!/usr/bin/env python3
"""演示多agent编排工作流"""

import asyncio
import aiohttp
import json

OPENCODE_BASE = "http://127.0.0.1:3080"
OPENCODE_USERNAME = "opencode"
OPENCODE_PASSWORD = "B6LtrW52XYwyGZuetiBw"
OPENCODE_PROJECT_DIR = "/root/老王3.0"

async def demo():
    """演示编排工作流"""
    from base64 import b64encode
    auth = f"Basic {b64encode(f'{OPENCODE_USERNAME}:{OPENCODE_PASSWORD}'.encode()).decode()}"
    
    async with aiohttp.ClientSession() as session:
        # 创建session
        async with session.post(
            f"{OPENCODE_BASE}/session?directory={OPENCODE_PROJECT_DIR}",
            headers={"Authorization": auth}
        ) as resp:
            session_data = await resp.json()
            session_id = session_data.get("id")
        
        # 发送任务
        task = """分析老王3.0项目的代码质量，找出潜在问题并给出改进建议。
        
请使用并行扇出模式：
1. explore：分析代码结构
2. metis：分析代码质量
3. oracle：给出改进建议

请使用task()函数分配任务。"""
        
        async with session.post(
            f"{OPENCODE_BASE}/session/{session_id}/message?directory={OPENCODE_PROJECT_DIR}",
            headers={"Authorization": auth},
            json={"parts": [{"type": "text", "text": task}]}
        ) as resp:
            result = await resp.json()
            print("结果：", json.dumps(result, indent=2, ensure_ascii=False))

if __name__ == "__main__":
    asyncio.run(demo())