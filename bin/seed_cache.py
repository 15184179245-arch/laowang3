#!/usr/bin/env python3
"""播种查询缓存：对50个常用查询，调 search_products 生成预计算回复"""
import json, sqlite3, os, sys, re

DB = "/root/.openclaw/workspace/laowang3/data/wujin.db"
CACHE_FILE = "/root/老王3.0/data/query_cache.json"

# 50 common queries
COMMON_QUERIES = [
    # 焊材
    "有焊条吗", "焊条多少钱", "焊机多少钱", "切割片怎么卖", "焊丝有没有",
    "焊帽", "面罩", "焊把线", "导电嘴", "电焊手套",
    # 电工
    "2.5平方电线多少钱", "4平方电线", "空气开关多少钱", "漏电保护器",
    "配电箱", "BV电线", "断路器", "交流接触器", "86盒", "电线管",
    "插排", "绝缘胶带", "电缆", "时控开关", "接线端子",
    # 灯具
    "灯泡多少钱", "吸顶灯", "灯管", "LED灯", "投光灯",
    "射灯多少钱", "筒灯", "应急灯", "浴霸", "灯头",
    "LED灯带", "镇流器", "驱动电源",
    # 耗材
    "螺丝多少钱", "钻头多少钱", "生料带多少钱", "膨胀螺丝",
    "螺栓", "螺母", "砂纸", "玻璃胶", "双面胶", "扎带",
    "绝缘胶带怎么卖", "钢丝刷", "美纹纸", "磨片",
    # 简单查询
    "有水管吗", "水龙头多少钱", "阀门",
]

def search_products(keyword):
    """Direct DB search (same logic as MCP server's _intent_search → _search_single)"""
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    db = conn.cursor()

    COLS = "id, barcode, sku as product_code, name, spec, category, brand, description, unit, sell_price, cost_price, stock_qty, location"
    
    # Try exact match first
    rows = db.execute(f"SELECT {COLS} FROM products WHERE name LIKE ? LIMIT 5", (f"%{keyword}%",)).fetchall()
    if not rows:
        rows = db.execute(f"SELECT {COLS} FROM products WHERE spec LIKE ? LIMIT 5", (f"%{keyword}%",)).fetchall()
    if not rows:
        rows = db.execute(f"SELECT {COLS} FROM products WHERE category LIKE ? LIMIT 5", (f"%{keyword}%",)).fetchall()
    
    products = []
    seen = set()
    for r in rows:
        d = dict(r)
        if d["id"] not in seen:
            seen.add(d["id"])
            products.append(d)
    
    conn.close()
    return products

def format_reply(keyword, products):
    """Format reply like the agent would (teacher-style, short)"""
    if not products:
        return None
    
    p = products[0]
    name = p.get("name", keyword)
    spec = p.get("spec", "")
    price = p.get("sell_price")
    stock = p.get("stock_qty", 0)
    loc = p.get("location", "")
    brand = p.get("brand", "")
    category = p.get("category", "")
    
    # Build concise reply (1-2 sentences)
    price_str = f"¥{price}" if price else "价格待确认"
    loc_str = f"在{loc}" if loc else ""
    spec_str = f"({spec})" if spec and spec != name else ""
    
    if stock > 0:
        reply = f"有货！{name}{spec_str} {price_str}，库存{stock}个{loc_str}。"
    else:
        reply = f"有货{name}{spec_str} {price_str}{loc_str}，但库存不多。"
    
    # Add cross-sell if applicable
    cross_sell = {
        "焊": "要捎焊帽或焊丝不？",
        "电线": "捎卷胶布或接线端子不？",
        "开关": "配套配电箱也有，看看不？",
        "灯泡": "E27还是E14？要暖光还是白光？",
        "螺丝": "要多大规格？整盒拿更划算。",
    }
    for trigger, suggestion in cross_sell.items():
        if trigger in (name + spec + keyword):
            reply += f" {suggestion}"
            break
    
    return reply

def format_reply_strict(keyword, products):
    """Even shorter reply, guaranteed 2 sentences max"""
    if not products:
        return None
    p = products[0]
    name = p.get("name", keyword)
    spec = p.get("spec", "")
    price = p.get("sell_price", 0)
    stock = p.get("stock_qty", 0)
    loc = p.get("location", "")
    
    price_str = f"¥{price}" if price else "查价中"
    spec_str = f"({spec})" if spec and spec != name else ""
    loc_str = f"  {loc}" if loc else ""
    if stock > 0:
        reply = f"有货！{name}{spec_str} {price_str}，库存{stock}个{loc_str}"
    else:
        reply = f"{name}{spec_str} {price_str}{loc_str}"
    return reply[:200]  # cap at 200 chars

cache = {}
for q in COMMON_QUERIES:
    products = search_products(q)
    reply = format_reply_strict(q, products)
    if reply:
        cache[q] = {"reply": reply, "count": len(products), "cached_at": "2026-06-28"}
        print(f"  ✅ {q:<25} → {reply[:60]}...")
    else:
        cache[q] = {"reply": f"查" + q + "？我看看…", "count": 0, "cached_at": "2026-06-28"}
        print(f"  ⚠️ {q:<25} → 未找到精准产品，留占位")

os.makedirs(os.path.dirname(CACHE_FILE), exist_ok=True)
with open(CACHE_FILE, "w", encoding="utf-8") as f:
    json.dump(cache, f, ensure_ascii=False, indent=2)

print(f"\n缓存已生成: {CACHE_FILE}")
print(f"条目数: {len(cache)}")
