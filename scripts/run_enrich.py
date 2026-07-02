#!/usr/bin/env python3
"""
自动化同义词蒸馏脚本。
从 /root/老王3.0/data/enrich_chunks/chunk_NNNN_api.txt 读取产品名，
经大模型API生成同义词/用途词，汇总后 UPDATE jieba_tokens。

支持：DeepSeek V4 Flash（主）、Qwen3（备）
支持断点续跑（按 chunk 粒度记录进度）
"""
import json, re, sqlite3, time, os, sys

CHUNKS_DIR = "/root/老王3.0/data/enrich_chunks"
PROGRESS_FILE = "/tmp/enrich_progress.json"
DB_PATH = "/tmp/enrich_work.db"

BATCH_INTERVAL = 0.5  # sec between batches to avoid rate limit

MODELS = [
    {
        "name": "deepseek-ai/DeepSeek-V4-Flash",
        "url": "https://api.siliconflow.cn/v1/chat/completions",
        "key": "sk-naxovegktcserogeosvtoqghvxccysgmcjheihewhilvalmh",
    },
    {
        "name": "Qwen/Qwen3-VL-30B-A3B-Instruct",
        "url": "https://api.siliconflow.cn/v1/chat/completions",
        "key": "sk-naxovegktcserogeosvtoqghvxccysgmcjheihewhilvalmh",
    },
]

PROMPT_TEMPLATE = """你是五金店AI专家。下面是一批五金产品名称（共{total}个）。
对每个产品，生成3-5个顾客实际会用来搜索这个产品的"用途描述词"或"同义词"。
要求：覆盖用途场景、同义词、常见搜索词；每个词2-6个字；通俗易懂；不要输出产品名本身。

输出格式（每行一个，严格以下格式）：
产品名→词1,词2,词3,词4,词5

产品列表：
{products}

输出："""

import urllib.request as ur

def call_llm(names_batch: list[str], model_cfg: dict) -> str | None:
    products_str = "\n".join(names_batch)
    prompt = PROMPT_TEMPLATE.format(total=len(names_batch), products=products_str)
    body = json.dumps({
        "model": model_cfg["name"],
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.1,
        "max_tokens": 4096,
    }).encode()
    req = ur.Request(model_cfg["url"], data=body, headers={
        "Content-Type": "application/json",
        "Authorization": f"Bearer {model_cfg['key']}"
    })
    try:
        resp = ur.urlopen(req, timeout=120)
        text = json.loads(resp.read())["choices"][0]["message"]["content"]
        return text
    except Exception as e:
        return None

def parse_response(text: str) -> dict[str, list[str]]:
    result = {}
    for line in text.strip().split("\n"):
        line = line.strip()
        if not line or "→" not in line:
            continue
        parts = line.split("→", 1)
        name, tokens_str = parts[0].strip(), parts[1].strip()
        tokens = [t.strip() for t in re.split(r'[,，、\s]+', tokens_str) if len(t.strip()) >= 2]
        if tokens:
            result[name] = tokens
    return result

def load_progress() -> dict:
    if os.path.exists(PROGRESS_FILE):
        with open(PROGRESS_FILE) as f:
            return json.load(f)
    return {"done": [], "failed": [], "results": {}}

def save_progress(progress: dict):
    with open(PROGRESS_FILE, "w") as f:
        json.dump(progress, f, ensure_ascii=False)

def process_chunk(chunk_path: str, names: list[str], model_cfg: dict, max_retries=3) -> dict | None:
    for attempt in range(max_retries):
        if attempt > 0:
            time.sleep(5)
        text = call_llm(names, model_cfg)
        if text:
            result = parse_response(text)
            if len(result) >= len(names) * 0.5:  # at least 50% success
                return result
    return None

def get_db():
    db = sqlite3.connect(DB_PATH, timeout=10)
    db.execute("PRAGMA journal_mode=WAL")
    db.execute("PRAGMA busy_timeout=5000")
    return db

def main():
    progress = load_progress()
    
    chunk_files = sorted([f for f in os.listdir(CHUNKS_DIR) if f.endswith("_api.txt")])
    total_chunks = len(chunk_files)
    print(f"Total chunks: {total_chunks}, Already done: {len(progress['done'])}")
    
    for i, fname in enumerate(chunk_files):
        chunk_id = fname.replace("_api.txt", "")
        if chunk_id in progress["done"] or chunk_id in progress["failed"]:
            continue
        
        path = os.path.join(CHUNKS_DIR, fname)
        with open(path) as f:
            names = [line.strip() for line in f if line.strip()]
        
        if not names:
            progress["done"].append(chunk_id)
            save_progress(progress)
            continue
        
        print(f"[{i+1}/{total_chunks}] {chunk_id} ({len(names)} names)...", end=" ", flush=True)
        t0 = time.time()
        
        success = False
        for model_cfg in MODELS:
            result = process_chunk(path, names, model_cfg)
            if result:
                # Update DB (open/close per chunk to avoid lock conflicts)
                db = get_db()
                try:
                    updated = 0
                    for name, tokens in result.items():
                        old = db.execute("SELECT jieba_tokens FROM products WHERE name=?", (name,)).fetchall()
                        if not old:
                            continue
                        for row in old:
                            existing = set((row[0] or "").split())
                            to_add = [t for t in tokens if t not in existing]
                            if to_add:
                                new_val = (row[0] or "") + " " + " ".join(to_add)
                                db.execute("UPDATE products SET jieba_tokens=? WHERE name=?", (new_val.strip(), name))
                                updated += 1
                    if updated > 0:
                        db.commit()
                finally:
                    db.close()
                
                progress["results"].update(result)
                progress["done"].append(chunk_id)
                save_progress(progress)
                print(f"✓ {model_cfg['name']} ({time.time()-t0:.0f}s, +{len(result)} enriched)")
                success = True
                break
        
        if not success:
            progress["failed"].append(chunk_id)
            save_progress(progress)
            print(f"✗ ALL MODELS FAILED ({time.time()-t0:.0f}s)")
        
        time.sleep(BATCH_INTERVAL)
    
    print(f"\nDone. Remaining: {len(progress['failed'])} failed chunks")
    print(f"Run again to retry failed chunks (they'll be re-processed)")

if __name__ == "__main__":
    main()
