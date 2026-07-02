#!/usr/bin/env python3
"""
本地算法化 jieba_tokens 同义词扩展。
不依赖任何外部 API，纯本地计算。
策略：
  1. Token 共现：同 products 中共享 token 的其他产品名
  2. 同品类名称：同 category 的产品名关键词
  3. 字符 n-gram 模糊匹配
  4. 规格/型号关键词提取
"""
import sqlite3, re, json, sys
from collections import defaultdict

DB_PATH = "/data/wujin.db"
OUT_PATH = "/tmp/enriched_jieba_mapping.json"

def tokenize(name: str) -> list[str]:
    """Simple tokenization: split by non-CJK chars and extract 2+ char CJK segments."""
    tokens = []
    for seg in re.split(r'[\(\)（）\[\]【】\s\-_/\\,，.。:：;；#*+=\d"\'"「」]+', name):
        seg = seg.strip()
        if len(seg) >= 2:
            tokens.append(seg)
        # Also split long CJK strings into 2-char segments for wider matching
        if len(seg) >= 4:
            for i in range(len(seg) - 1):
                bigram = seg[i:i+2]
                if len(bigram) >= 2 and bigram not in tokens:
                    tokens.append(bigram)
    return tokens

def extract_substrings(name: str, min_len=2, max_len=4) -> list[str]:
    """Extract all substrings of CJK text."""
    results = set()
    # Find CJK sequences
    for m in re.finditer(r'[\u4e00-\u9fff]+', name):
        s = m.group()
        for i in range(len(s)):
            for j in range(i+min_len, min(i+max_len+1, len(s)+1)):
                results.add(s[i:j])
    return list(results)

def main():
    db = sqlite3.connect(DB_PATH)
    db.execute("PRAGMA query_only=1")
    
    # Load all products
    products = db.execute(
        "SELECT id, name, category, spec, jieba_tokens FROM products ORDER BY id"
    ).fetchall()
    
    total = len(products)
    print(f"Total products: {total}")
    
    # Build indices
    # 1. token -> list of (id, name)
    token_to_products = defaultdict(list)
    # 2. category -> list of (id, name)
    category_to_products = defaultdict(list)
    
    for pid, name, cat, spec, jt in products:
        tokens = tokenize(name)
        for t in set(tokens):
            token_to_products[t].append((pid, name))
        if cat:
            category_to_products[cat].append((pid, name))
    
    print(f"Unique tokens: {len(token_to_products)}")
    print(f"Categories: {len(category_to_products)}")
    
    # Process each product
    enriched = {}  # name -> list of new tokens
    batch_size = 500
    for idx, (pid, name, cat, spec, jt) in enumerate(products):
        if idx % batch_size == 0 and idx > 0:
            print(f"  [{idx}/{total}] processed...")
        
        new_tokens = set()
        base_tokens = set(tokenize(name))
        
        # Strategy 1: Token co-occurrence — other products sharing ANY token
        for t in base_tokens:
            for other_pid, other_name in token_to_products.get(t, []):
                if other_pid != pid:
                    other_tokens = tokenize(other_name)
                    for ot in other_tokens:
                        if ot not in base_tokens and len(ot) >= 2:
                            new_tokens.add(ot)
        
        # Strategy 2: Same category — add sibling product names' base tokens
        if cat:
            siblings = category_to_products.get(cat, [])
            sibling_names = [n for cid, n in siblings if cid != pid]
            # Extract most common sibling tokens (limit to 10)
            seen = set()
            for sn in sibling_names:
                for t in tokenize(sn):
                    if t not in base_tokens and len(t) >= 2 and t not in seen:
                        seen.add(t)
                        new_tokens.add(t)
                        if len(seen) >= 15:
                            break
                if len(seen) >= 15:
                    break
        
        # Strategy 3: Character substrings for partial matching
        substrings = extract_substrings(name, min_len=2, max_len=4)
        for ss in substrings:
            if ss not in base_tokens:
                new_tokens.add(ss)
        
        # Strategy 4: Spec field if useful
        if spec:
            spec_tokens = [s.strip() for s in re.split(r'[,，、\s]+', spec) if len(s.strip()) >= 2]
            for st in spec_tokens:
                if st not in base_tokens:
                    new_tokens.add(st)
        
        # Filter out numeric-only and very long tokens
        final = [t for t in new_tokens 
                 if len(t) >= 2 and len(t) <= 8 
                 and not re.match(r'^\d+$', t)
                 and not re.match(r'^[\*\.\-\s#]+$', t)]
        
        if final:
            enriched[name] = final
    
    print(f"\nEnriched {len(enriched)}/{total} unique names")
    
    # Save mapping
    with open(OUT_PATH, "w") as f:
        json.dump(enriched, f, ensure_ascii=False, indent=2)
    print(f"Saved mapping to {OUT_PATH}")
    
    # Now apply to DB
    db2 = sqlite3.connect(DB_PATH)
    db2.execute("PRAGMA journal_mode=WAL")
    updated = 0
    for name, new_tokens in enriched.items():
        rows = db2.execute("SELECT jieba_tokens FROM products WHERE name=?", (name,)).fetchall()
        for row in rows:
            old = (row[0] or "").strip()
            existing = set(old.split())
            to_add = [t for t in new_tokens if t not in existing]
            if to_add:
                new_val = old + " " + " ".join(to_add) if old else " ".join(to_add)
                db2.execute("UPDATE products SET jieba_tokens=? WHERE name=?", (new_val.strip(), name))
                updated += 1
    db2.commit()
    db2.close()
    
    print(f"DB updated: {updated} rows")

if __name__ == "__main__":
    main()
