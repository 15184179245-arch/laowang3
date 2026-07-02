#!/usr/bin/env python3
"""Batch enrichment of jieba_tokens with semantic use-case terms for ALL 11655 products.
Run once. ~10-15 minutes for full dataset."""
import json, re, sqlite3, time, sys
from urllib.request import Request, urlopen
from urllib.error import URLError

API_URL = "https://api.siliconflow.cn/v1/chat/completions"
API_KEY = "sk-naxovegktcserogeosvtoqghvxccysgmcjheihewhilvalmh"
MODEL = "deepseek-ai/DeepSeek-V4-Flash"
BATCH_SIZE = 50
MAX_RETRIES = 2
TIMEOUT = 60

DB_PATH = "/root/.openclaw/workspace/laowang3/data/wujin.db"

PROMPT_TEMPLATE = """你是五金店AI助手。下面是一批五金产品名称。
对每个产品，生成3-5个顾客可能会用来搜索这个产品的"用途描述词"或"同义词"。
要求：
- 词要覆盖：用途场景（如"固定柜门""缠管子"）、同义词（如"铰链""水胶带"）、常见搜索词
- 每个词2-6个字
- 不要输出产品名本身

输出格式（每行一个，产品名→词1,词2,词3）：
产品名→用途词,同义词,搜索词

产品列表：
{products}

输出："""

def call_llm(products_str: str) -> str:
    prompt = PROMPT_TEMPLATE.format(products=products_str)
    body = json.dumps({
        "model": MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.1,
        "max_tokens": 4096
    }).encode()
    req = Request(API_URL, data=body, headers={
        "Content-Type": "application/json",
        "Authorization": f"Bearer {API_KEY}"
    })
    for attempt in range(MAX_RETRIES + 1):
        try:
            resp = urlopen(req, timeout=TIMEOUT)
            text = json.loads(resp.read())["choices"][0]["message"]["content"]
            return text
        except Exception as e:
            err = str(e)[:80]
            if attempt < MAX_RETRIES:
                print(f"(retry {attempt+1}/{MAX_RETRIES}: {err})", end=" ", flush=True)
                time.sleep(3)
                continue
            print(f"(GAVE UP: {err})", end=" ", flush=True)
            return ""
    return ""

def parse_response(text: str, batch_lookup: dict) -> dict:
    """Parse LLM response. batch_lookup: name -> [id, ...]"""
    result = {}  # name -> tokens
    for line in text.strip().split("\n"):
        line = line.strip()
        if not line or "→" not in line:
            continue
        parts = line.split("→", 1)
        name = parts[0].strip()
        tokens = parts[1].strip()
        if name in batch_lookup:
            token_list = re.split(r'[,，、\s]+', tokens)
            token_list = [t.strip() for t in token_list if len(t.strip()) >= 2]
            if token_list:
                result[name] = token_list
    return result

def update_db(db, enriched: dict, batch_lookup: dict):
    cur = db.cursor()
    for name, new_tokens in enriched.items():
        ids = batch_lookup[name]
        old = cur.execute("SELECT jieba_tokens FROM products WHERE id=?", (ids[0],)).fetchone()
        if old is None:
            continue
        old_tokens = (old[0] or "").strip()
        existing_set = set(old_tokens.split()) if old_tokens else set()
        to_add = [t for t in new_tokens if t not in existing_set]
        if to_add:
            new_val = old_tokens + " " + " ".join(to_add) if old_tokens else " ".join(to_add)
            for pid in ids:
                cur.execute("UPDATE products SET jieba_tokens=? WHERE id=?", (new_val.strip(), pid))

def main():
    db = sqlite3.connect(DB_PATH)
    db.execute("PRAGMA journal_mode=WAL")
    
    all_products = db.execute(
        "SELECT id, name, category FROM products ORDER BY id"
    ).fetchall()
    total = len(all_products)
    print(f"Total products: {total}")
    
    batched = 0
    enriched_count = 0
    failed_batches = 0
    t_start = time.time()
    
    for i in range(0, total, BATCH_SIZE):
        batch = all_products[i:i + BATCH_SIZE]
        # Build name->[ids] lookup for this batch (handles duplicates)
        batch_lookup = {}
        for pid, name, cat in batch:
            batch_lookup.setdefault(name, []).append(pid)
        batch_names = list(batch_lookup.keys())
        products_str = "\n".join(batch_names)
        
        print(f"  [{i+1}-{i+len(batch)}/{total}] ({len(batch_names)} unique) LLM...", end=" ", flush=True)
        t0 = time.time()
        text = call_llm(products_str)
        
        if text:
            enriched = parse_response(text, batch_lookup)
            hit = len(enriched)
            if enriched:
                update_db(db, enriched, batch_lookup)
                db.commit()
            enriched_count += hit
            if hit < len(batch_names):
                print(f"OK ({time.time()-t0:.0f}s) → {hit}/{len(batch_names)} enriched, {len(batch_names)-hit} skipped", end="")
                if len(batch_names) - hit > 5:
                    missing = [n for n in batch_names if n not in enriched]
                    print(f" [{missing[:3]}...]", end="")
            else:
                print(f"OK ({time.time()-t0:.0f}s) → {hit}/{len(batch_names)}", end="")
        else:
            failed_batches += 1
            print(f"FAIL (retried {MAX_RETRIES}x)", end="")
        print()
        batched += len(batch)
    
    elapsed = time.time() - t_start
    print(f"\nDone in {elapsed/60:.0f}m {elapsed%60:.0f}s")
    print(f"Enriched unique names: {enriched_count}/{len(set(r[1] for r in all_products))}")
    print(f"Failed batches: {failed_batches}/{ (total + BATCH_SIZE - 1) // BATCH_SIZE }")
    
    db.close()

if __name__ == "__main__":
    main()
