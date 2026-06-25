#!/usr/bin/env python3
"""老王3.0 数据库构建脚本
从 Excel 源数据构建 5,154+ 条产品的生产数据库。
保留现有 76 条种子数据（CROSS_SELL/INSTALL_TIPS/description）。

用法: python3 scripts/build_database.py
"""

import sqlite3
import signal
import os
import sys
import re
import json
import shutil
from collections import Counter, defaultdict

import openpyxl

# ─── 路径配置 ──────────────────────────────────────────────────────────────────
EXCEL_商品 = "/root/2026-06-19商品639174243396215149.xlsx"
EXCEL_库存 = "/root/2026-06-21库存状况表639176017632355063.xlsx"
DB_PATH = "/root/.openclaw/workspace/laowang3/data/wujin.db"

# ─── 分类关键词映射（从已有分类+名称学习） ─────────────────────────────────────
CATEGORY_KEYWORDS = {
    "电气": ["开关", "插座", "断路器", "漏电", "接触器", "继电器", "变压器", "熔断器",
             "隔离开关", "双控", "五孔", "一开", "调速", "电磁阀", "线圈", "接线端子",
             "插头", "电源", "配电箱", "电表", "互感器", "避雷", "浪涌"],
    "电线电缆": ["电线", "电缆", "护套线", "网线", "电话线", "视频线", "音响线",
                "RVV", "BV", "BVR", "RVVP", "SYV", "同轴", "屏蔽线", "花线",
                "双绞线", "水晶头", "跳线", "光纤"],
    "手动工具": ["扳手", "螺丝刀", "钳", "锤", "锯", "锉", "钻头", "套筒", "批头",
                "六角", "梅花", "内六角", "活动扳手", "钢丝钳", "尖嘴钳", "斜口钳",
                "剥线钳", "管钳", "拉铆枪", "螺丝批", "起子", "羊角锤", "橡皮锤",
                "钢锯", "手锯", "卷尺", "水平尺", "卡尺", "电笔", "测电笔", "万用表"],
    "灯具照明": ["LED", "灯", "灯泡", "灯管", "吸顶", "筒灯", "射灯", "镇流器",
                "灯带", "灯条", "日光灯", "节能灯", "E27", "E14", "T8", "T5",
                "球泡", "投光灯", "应急灯", "疏散灯", "灯头", "启辉器"],
    "金属耗材": ["管", "弯头", "三通", "直接", "管箍", "接头", "阀门", "法兰",
                "堵头", "补芯", "大小头", "异径", "外丝", "内丝", "活接", "对丝",
                "不锈钢", "镀锌", "铜接头", "快速接头", "水嘴"],
    "水暖卫浴": ["水龙头", "角阀", "软管", "生料带", "下水", "马桶", "水箱", "花洒",
                "喷头", "混水阀", "进水阀", "排水阀", "面盆", "菜盆"],
    "紧固件": ["螺丝", "螺栓", "螺母", "垫圈", "弹垫", "平垫", "螺柱", "螺帽",
               "膨胀", "螺钉", "自攻", "机螺丝", "膨胀螺栓", "塑料膨胀"],
    "建材五金": ["钉", "挂钩", "合页", "门吸", "拉手", "锁", "铰链", "滑轨",
                "抽屉", "门锁", "挂锁", "插销", "铁丝", "钢丝", "链条", "网格"],
    "焊接材料": ["焊条", "焊丝", "焊枪", "焊机", "切割片", "打磨片", "砂轮",
                "电焊", "二保焊", "氩弧焊", "气割", "割炬"],
    "安全警示": ["灭火器", "消防", "烟感", "报警", "警示", "反光", "安全帽",
                "灭火器箱", "消防水带", "应急灯", "疏散", "隔离", "警戒"],
    "劳保土杂": ["手套", "口罩", "防护", "工作服", "安全绳", "耳塞", "防护镜",
                "劳保", "棉纱", "围裙", "袖套", "雨鞋", "雨衣", "防尘"],
    "工具配件": ["砂纸", "磨片", "抛光", "钻夹头", "钥匙铣刀", "锯片", "铣刀",
                "铰刀", "丝锥", "板牙", "拉马", "顶拔器", "磁座"],
    "办公用品": ["纸", "笔", "文件夹", "档案盒", "打印", "订书", "回形针", "胶带",
                "美工刀", "剪刀", "计算器", "白板", "板擦", "修正", "胶水"],
    "土杂百货": ["纸杯", "保鲜膜", "垃圾袋", "扫把", "拖把", "抹布", "洗洁精",
                "垃圾桶", "衣架", "收纳", "纸巾", "一次性", "保鲜袋"],
    "密封胶粘": ["胶布", "防水胶布", "胶水", "密封胶", "硅胶", "玻璃胶", "结构胶",
                "AB胶", "502", "热熔胶", "胶棒", "泡沫胶"],
    "油漆涂料": ["油漆", "乳胶漆", "腻子", "滚筒刷", "油漆刷", "稀释剂", "固化剂",
                "自喷漆", "原子灰", "补土", "墙面漆", "底漆", "面漆"],
}

# 注意: CATEGORY_KEYWORDS 的顺序决定了优先级——在前面的分类优先匹配
CATEGORY_ORDER = list(CATEGORY_KEYWORDS.keys())

# 品牌关键词
BRAND_KEYWORDS = {
    "公牛": ["公牛"],
    "德力西": ["德力西"],
    "正泰": ["正泰"],
    "东成": ["东成"],
    "金田": ["金田"],
    "得力": ["得力"],
    "三和": ["三和"],
    "日丰": ["日丰"],
    "联塑": ["联塑"],
    "宝钢": ["宝钢"],
    "晋亿": ["晋亿"],
    "远大": ["远大"],
    "世达": ["世达"],
    "真彩": ["真彩"],
    "博士": ["博士", "博世"],
    "牧田": ["牧田"],
    "日立": ["日立"],
    "长城": ["长城"],
    "奥尔特": ["奥尔特"],
    "荣事达": ["荣事达"],
    "上海人民": ["上海人民"],
    "圣罗兰": ["圣罗兰"],
}

# 单位映射
UNIT_MAP = {
    "Pcs": "个", "PCS": "个", "pcs": "个",
    "kg": "千克", "KG": "千克", "公斤": "千克",
    "m": "米", "M": "米",
    "cm": "厘米", "CM": "厘米",
    "mm": "毫米", "MM": "毫米",
}


def normalize_unit(u):
    """归一化单位"""
    if not u:
        return "个"
    u = str(u).strip()
    if u in UNIT_MAP:
        return UNIT_MAP[u]
    return u


def classify_by_name(name):
    """根据产品名称自动归类"""
    if not name:
        return ""
    name_lower = name.lower()
    for cat in CATEGORY_ORDER:
        keywords = CATEGORY_KEYWORDS[cat]
        for kw in keywords:
            if kw.lower() in name_lower:
                return cat
    return ""


def extract_brand(name, source_brand=""):
    """从名称中提取品牌，优先使用已有品牌"""
    if source_brand and source_brand != "默认品牌":
        return source_brand
    if not name:
        return ""
    name_lower = name.lower()
    for brand, keywords in BRAND_KEYWORDS.items():
        for kw in keywords:
            if kw.lower() in name_lower:
                return brand
    return ""


def classify_from_multi(categories):
    """从多个分类中选最优"""
    real = [c for c in categories if c and c != "默认分类"]
    if not real:
        return ""
    # 返回出现最多的真实分类
    return Counter(real).most_common(1)[0][0]


def load_existing_products(db_path):
    """读取现有数据库中的 76 条种子产品"""
    if not os.path.exists(db_path):
        return []
    try:
        conn = sqlite3.connect(db_path)
        conn.row_factory = sqlite3.Row
        rows = conn.execute("SELECT * FROM products").fetchall()
        conn.close()
        return [dict(r) for r in rows]
    except Exception as e:
        print(f"  读取现有数据库失败: {e}")
        return []


def read_excel_safe(wb, attr, default=""):
    """安全读取单元格值"""
    val = getattr(wb, attr, None) if isinstance(wb, dict) else wb[attr] if isinstance(wb, (list, tuple)) and len(wb) > attr else default
    return val


def main():
    print("=" * 60)
    print("老王3.0 数据库构建")
    print("=" * 60)

    # ─── Step 1: 读取 Excel 数据 ────────────────────────────────────────────────
    print("\n[1/6] 读取源数据...")

    # 读取商品表
    print("  读取商品表...")
    wb1 = openpyxl.load_workbook(EXCEL_商品, read_only=True, data_only=True)
    ws1 = wb1.active
    products_data = []
    for row in ws1.iter_rows(min_row=2, values_only=True):
        row = list(row)
        name = str(row[2]).strip() if row[2] else ""
        if not name:
            continue
        products_data.append({
            "name": name,
            "category": str(row[3]).strip() if row[3] else "",
            "brand": str(row[4]).strip() if row[4] else "",
            "unit": str(row[7]).strip() if row[7] else "",
            "price": float(row[8]) if row[8] is not None and str(row[8]).strip() and float(row[8]) > 0 else 0,
            "cost": float(row[10]) if row[10] is not None and str(row[10]).strip() and float(row[10]) > 0 else 0,
        })
    wb1.close()
    print(f"  商品表: {len(products_data)} 行")

    # 读取库存表
    print("  读取库存表...")
    wb2 = openpyxl.load_workbook(EXCEL_库存, read_only=True, data_only=True)
    ws2 = wb2.active
    stock_data = []
    for row in ws2.iter_rows(min_row=2, values_only=True):
        row = list(row)
        name = str(row[2]).strip() if row[2] else ""
        if not name:
            continue
        barcode = str(row[0]).strip() if row[0] else ""
        unit = str(row[3]).strip() if row[3] else ""
        stock_qty = float(row[4]) if row[4] is not None and str(row[4]).strip() else 0
        cost = float(row[5]) if row[5] is not None and str(row[5]).strip() and float(row[5]) > 0 else 0
        stock_data.append({
            "name": name,
            "barcode": barcode,
            "unit": unit,
            "stock": int(stock_qty),
            "cost": cost,
        })
    wb2.close()
    print(f"  库存表: {len(stock_data)} 行")

    # ─── Step 2: 按名称聚合 ──────────────────────────────────────────────────────
    print("\n[2/6] 按名称聚合数据...")

    # 聚合商品表（同名产品取价格最高的那条）
    prod_by_name = {}
    for p in products_data:
        name = p["name"]
        if name not in prod_by_name:
            prod_by_name[name] = p
        else:
            existing = prod_by_name[name]
            # 保留价格更高的那条
            if p["price"] > existing["price"]:
                # 但也保留已有分类
                if existing["category"] and existing["category"] != "默认分类":
                    p["category"] = existing["category"]
                if existing["brand"] and existing["brand"] != "默认品牌":
                    p["brand"] = existing["brand"]
                prod_by_name[name] = p
            else:
                # 补充分类/品牌
                if p["category"] and p["category"] != "默认分类" and existing["category"] == "默认分类":
                    existing["category"] = p["category"]
                if p["brand"] and p["brand"] != "默认品牌" and existing["brand"] == "默认品牌":
                    existing["brand"] = p["brand"]
    print(f"  商品表唯一名称: {len(prod_by_name)}")

    # 聚合库存表（同名产品累积库存，保留第一个条码和成本）
    stock_by_name = {}
    for s in stock_data:
        name = s["name"]
        if name not in stock_by_name:
            stock_by_name[name] = {
                "name": name,
                "barcode": s["barcode"],
                "stock": s["stock"],
                "cost": s["cost"],
                "unit": s["unit"],
            }
        else:
            existing = stock_by_name[name]
            existing["stock"] += s["stock"]
            # 如果有条码但现有没有，补充
            if s["barcode"] and not existing["barcode"]:
                existing["barcode"] = s["barcode"]
            # 如果有成本单价但现有没有，补充
            if s["cost"] > 0 and existing["cost"] == 0:
                existing["cost"] = s["cost"]
    print(f"  库存表唯一名称: {len(stock_by_name)}")

    # ─── Step 3: INNER JOIN ──────────────────────────────────────────────────────
    print("\n[3/6] INNER JOIN 合并...")

    common_names = set(prod_by_name.keys()) & set(stock_by_name.keys())
    print(f"  名称重叠: {len(common_names)}")

    merged = []
    for name in sorted(common_names):
        p = prod_by_name[name]
        s = stock_by_name[name]

        # 分类
        category = p["category"] if (p["category"] and p["category"] != "默认分类") else ""
        if not category:
            category = classify_by_name(name)

        # 品牌
        brand = extract_brand(name, p["brand"])

        # 单位
        unit = normalize_unit(p["unit"] or s["unit"])

        # 价格
        sell_price = p["price"]
        cost_price = s["cost"] if s["cost"] > 0 else p["cost"]
        if sell_price <= 0 and cost_price > 0:
            sell_price = round(cost_price * 1.2, 2)

        merged.append({
            "name": name,
            "barcode": s["barcode"] or None,
            "category": category,
            "brand": brand,
            "unit": unit,
            "sell_price": sell_price,
            "cost_price": cost_price,
            "stock_qty": s["stock"],
            "spec": "",
            "description": "",
            "min_stock": 10,
            "warehouse": "",
            "location": "",
        })

    print(f"  合并后: {len(merged)} 条记录")

    # ─── 分类统计 ────────────────────────────────────────────────────────────────
    cat_counts = Counter(m["category"] for m in merged)
    print("\n  分类分布:")
    for cat, cnt in cat_counts.most_common(20):
        pct = cnt / len(merged) * 100
        print(f"    {cat or '(未分类)'}: {cnt} ({pct:.1f}%)")

    # ─── Step 4: 构建数据库 ──────────────────────────────────────────────────────
    print("\n[4/6] 构建数据库...")

    bak_path = DB_PATH + ".bak.phase4"

    # 备份现有数据库（如果不存在备份文件）
    if os.path.exists(DB_PATH) and not os.path.exists(bak_path):
        shutil.copy2(DB_PATH, bak_path)
        print(f"  已备份现有数据库到: {bak_path}")
    elif os.path.exists(bak_path):
        print(f"  使用现有备份: {bak_path}")

    # 读取现有种子数据：优先从备份读取（原始76条种子）
    if os.path.exists(bak_path):
        existing = load_existing_products(bak_path)
        print(f"  从备份读取种子数据: {len(existing)} 条")
    elif os.path.exists(DB_PATH):
        existing = load_existing_products(DB_PATH)
        print(f"  从当前数据库读取: {len(existing)} 条")
    else:
        existing = []
        print("  无现有数据")
    print(f"  现有种子产品: {len(existing)} 条")

    # 删除旧数据库
    for f in [DB_PATH, DB_PATH + "-shm", DB_PATH + "-wal"]:
        if os.path.exists(f):
            os.remove(f)

    # 创建新数据库
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    conn.row_factory = sqlite3.Row

    # 建表（保持与 mcp_server.py 兼容的 schema）
    conn.execute("""
        CREATE TABLE products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            barcode TEXT,
            name TEXT NOT NULL,
            spec TEXT,
            unit TEXT NOT NULL DEFAULT '个',
            category TEXT,
            brand TEXT,
            cost_price REAL,
            sell_price REAL,
            stock_qty INTEGER DEFAULT 0,
            min_stock INTEGER DEFAULT 10,
            warehouse TEXT,
            description TEXT,
            pinyin TEXT,
            initials TEXT,
            location TEXT,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # ─── Step 4a: 插入现有种子数据 ────────────────────────────────────────────
    print("  插入现有种子产品...")
    seed_inserted = 0
    seed_name_map = {}
    for prod in existing:
        name = prod["name"]
        spec = prod.get("spec", "") or ""
        if name not in seed_name_map:
            seed_name_map[name] = []
        seed_name_map[name].append((spec, prod))

    for name, spec_prods in seed_name_map.items():
        # 检查是否有 merged 匹配
        merged_match = next((m for m in merged if m["name"] == name), None)

        if merged_match and len(spec_prods) == 1:
            # 只有一个种子记录且名称匹配 -> 合并
            _, prod = spec_prods[0]
            conn.execute("""
                INSERT INTO products (barcode, name, spec, unit, category, brand,
                    cost_price, sell_price, stock_qty, min_stock, warehouse,
                    description, pinyin, initials, location)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                merged_match["barcode"] or prod.get("barcode") or None,
                name,
                prod.get("spec", merged_match.get("spec", "")),
                merged_match["unit"] or prod.get("unit", "个"),
                merged_match["category"] or prod.get("category", ""),
                merged_match["brand"] or prod.get("brand", ""),
                merged_match["cost_price"] or prod.get("cost_price", 0),
                merged_match["sell_price"] or prod.get("sell_price", 0),
                merged_match["stock_qty"] or prod.get("stock_qty", 0),
                prod.get("min_stock", 10),
                prod.get("warehouse", ""),
                prod.get("description", merged_match.get("description", "")),
                prod.get("pinyin", ""),
                prod.get("initials", ""),
                prod.get("location", ""),
            ))
            seed_inserted += 1
        elif merged_match and len(spec_prods) > 1:
            # 多个种子记录同名不同规格 -> 各保留，但用合并数据更新第一个的品类/品牌
            for i, (spec, prod) in enumerate(spec_prods):
                conn.execute("""
                    INSERT INTO products (barcode, name, spec, unit, category, brand,
                        cost_price, sell_price, stock_qty, min_stock, warehouse,
                        description, pinyin, initials, location)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    prod.get("barcode") or None,
                    name,
                    prod.get("spec", ""),
                    prod.get("unit", merged_match.get("unit", "个")),
                    merged_match["category"] if i == 0 else prod.get("category", ""),
                    merged_match["brand"] if i == 0 else prod.get("brand", ""),
                    merged_match["cost_price"] if i == 0 else prod.get("cost_price", 0),
                    merged_match["sell_price"] if i == 0 else prod.get("sell_price", 0),
                    merged_match["stock_qty"] if i == 0 else prod.get("stock_qty", 0),
                    prod.get("min_stock", 10),
                    prod.get("warehouse", ""),
                    prod.get("description", ""),
                    prod.get("pinyin", ""),
                    prod.get("initials", ""),
                    prod.get("location", ""),
                ))
                seed_inserted += 1
        else:
            # 种子数据独有的，直接保留
            for spec, prod in spec_prods:
                conn.execute("""
                    INSERT INTO products (barcode, name, spec, unit, category, brand,
                        cost_price, sell_price, stock_qty, min_stock, warehouse,
                        description, pinyin, initials, location)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    prod.get("barcode") or None,
                name,
                prod.get("spec", ""),
                prod.get("unit", "个"),
                prod.get("category", ""),
                prod.get("brand", ""),
                prod.get("cost_price", 0),
                prod.get("sell_price", 0),
                prod.get("stock_qty", 0),
                prod.get("min_stock", 10),
                prod.get("warehouse", ""),
                prod.get("description", ""),
                prod.get("pinyin", ""),
                prod.get("initials", ""),
                prod.get("location", ""),
            ))
            seed_inserted += 1
    print(f"  已插入种子产品: {seed_inserted}")

    # ─── Step 4b: 插入新合并数据（跳过已在种子中的） ──────────────────────────
    print("  插入新合并数据...")
    existing_names = set(p["name"] for p in existing)
    new_inserted = 0
    for m in merged:
        if m["name"] not in existing_names:
            conn.execute("""
                INSERT INTO products (barcode, name, spec, unit, category, brand,
                    cost_price, sell_price, stock_qty, min_stock, warehouse, description)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                m["barcode"],
                m["name"],
                m["spec"],
                m["unit"],
                m["category"],
                m["brand"],
                m["cost_price"],
                m["sell_price"],
                m["stock_qty"],
                m["min_stock"],
                m["warehouse"],
                m["description"],
            ))
            new_inserted += 1

    conn.commit()
    print(f"  已插入新产品: {new_inserted}")

    total = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
    print(f"  数据库总产品数: {total}")

    # ─── Step 5: FTS5 全文索引 ──────────────────────────────────────────────────
    print("\n[5/6] 创建索引...")

    print("  创建 FTS5 全文索引...")
    conn.execute("""
        CREATE VIRTUAL TABLE IF NOT EXISTS products_fts USING fts5(
            name, spec, category, brand, description,
            content='products',
            content_rowid='id',
            tokenize='unicode61'
        )
    """)

    # FTS5 同步触发器
    conn.executescript("""
        CREATE TRIGGER IF NOT EXISTS products_ai AFTER INSERT ON products BEGIN
            INSERT INTO products_fts(rowid, name, spec, category, brand, description)
            VALUES (new.id, new.name, new.spec, new.category, new.brand, new.description);
        END;
        CREATE TRIGGER IF NOT EXISTS products_ad AFTER DELETE ON products BEGIN
            INSERT INTO products_fts(products_fts, rowid, name, spec, category, brand, description)
            VALUES ('delete', old.id, old.name, old.spec, old.category, old.brand, old.description);
        END;
        CREATE TRIGGER IF NOT EXISTS products_au AFTER UPDATE ON products BEGIN
            INSERT INTO products_fts(products_fts, rowid, name, spec, category, brand, description)
            VALUES ('delete', old.id, old.name, old.spec, old.category, old.brand, old.description);
            INSERT INTO products_fts(rowid, name, spec, category, brand, description)
            VALUES (new.id, new.name, new.spec, new.category, new.brand, new.description);
        END;
    """)

    # 初始填充 FTS5
    conn.execute("""
        INSERT INTO products_fts(rowid, name, spec, category, brand, description)
        SELECT id, name, spec, category, brand, description FROM products
    """)
    conn.commit()
    print("  FTS5 索引完成")

    # ─── Step 5a-bis: B+树索引（加速精确查询） ───────────────────────────────────
    print("  创建 B+树索引...")
    for col in ("name", "category", "pinyin", "initials", "barcode", "brand", "spec"):
        conn.execute(f"CREATE INDEX IF NOT EXISTS idx_products_{col} ON products({col})")
    conn.commit()
    print("  B+树索引完成（7列）")

    # ─── Step 5b: 向量索引 (带120秒超时保护) ──────────────────────────────────────
    print("  创建向量索引...")
    def _build_vector_index():
        import sqlite_vec
        conn.enable_load_extension(True)
        sqlite_vec.load(conn)
        conn.enable_load_extension(False)

        conn.execute("""
            CREATE VIRTUAL TABLE IF NOT EXISTS products_vec USING vec0(
                product_id INTEGER PRIMARY KEY,
                embedding float[512] distance_metric=cosine
            )
        """)

        from fastembed import TextEmbedding
        model = TextEmbedding("BAAI/bge-small-zh-v1.5", max_length=512)
        rows = conn.execute(
            "SELECT id, name, category, brand, spec, description FROM products"
        ).fetchall()

        indexed = 0
        for row in rows:
            text = f"{row['name']} {row['spec'] or ''} {row['category'] or ''} {row['brand'] or ''} {row['description'] or ''}"
            vectors = list(model.embed(text))
            if vectors:
                vec = vectors[0]
                conn.execute(
                    "INSERT OR REPLACE INTO products_vec (product_id, embedding) VALUES (?, ?)",
                    (row["id"], vec)
                )
                indexed += 1

        conn.commit()
        return indexed, len(rows)

    def _timeout_handler(signum, frame):
        raise TimeoutError("向量索引超时")

    old_handler = signal.signal(signal.SIGALRM, _timeout_handler)
    signal.alarm(120)  # 120秒超时
    try:
        indexed, total = _build_vector_index()
        signal.alarm(0)  # 取消定时器
        print(f"  向量索引完成: {indexed}/{total} 条")
    except TimeoutError:
        signal.alarm(0)
        print("  [WARN] 向量索引超时(120秒)，跳过向量索引，FTS5已就绪")
    except Exception as e:
        signal.alarm(0)
        print(f"  向量生成失败（可跳过）: {e}")
    finally:
        signal.signal(signal.SIGALRM, old_handler)

    conn.close()

    # ─── Step 6: 验证 ─────────────────────────────────────────────────────────
    print("\n[6/6] 验证数据库...")
    verify_db(DB_PATH)

    print("\n" + "=" * 60)
    print("数据库构建完成！")
    print(f"输出: {DB_PATH}")
    print("=" * 60)


def verify_db(db_path):
    """验证数据库完整性"""
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row

    total = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
    print(f"  总记录数: {total}")

    # 分类覆盖率
    categories = conn.execute(
        "SELECT category, COUNT(*) as cnt FROM products WHERE category != '' AND category IS NOT NULL GROUP BY category ORDER BY cnt DESC"
    ).fetchall()
    print(f"  已分类产品: {sum(r['cnt'] for r in categories)}")
    print("  分类分布:")
    for r in categories[:20]:
        print(f"    {r['category']}: {r['cnt']}")

    no_cat = conn.execute(
        "SELECT COUNT(*) as cnt FROM products WHERE category IS NULL OR category = ''"
    ).fetchone()["cnt"]
    print(f"  未分类产品: {no_cat}")

    # 有无零售价
    no_price = conn.execute(
        "SELECT COUNT(*) as cnt FROM products WHERE sell_price IS NULL OR sell_price <= 0"
    ).fetchone()["cnt"]
    print(f"  无零售价产品: {no_price}")

    # 搜索测试
    for test_kw in ["螺丝", "水管", "电线", "开关", "灯"]:
        r = conn.execute(
            f"SELECT name, sell_price, stock_qty FROM products WHERE name LIKE '%{test_kw}%' LIMIT 5"
        ).fetchall()
        print(f"  搜索 '{test_kw}': {len(r)} 条")
        for row in r[:3]:
            print(f"    - {row['name']} ¥{row['sell_price']} 库存:{row['stock_qty']}")

    conn.close()


if __name__ == "__main__":
    main()
