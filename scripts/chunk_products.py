#!/usr/bin/env python3
"""Chunk all 5158 unique product names into prompt files for batch enrichment.
Each file is ready to paste into any LLM web UI (DeepSeek, Qwen, GLM, etc.).
Output: /root/老王3.0/data/enrich_chunks/chunk_*.txt"""
import os, math

SRC = "/tmp/all_unique_products.txt"
OUT_DIR = "/root/老王3.0/data/enrich_chunks"
CHUNK_SIZE = 30

PROMPT_TEMPLATE = """你是五金店AI专家。下面是一批五金产品名称。
对每个产品，生成3-5个顾客实际会用来搜索这个产品的“用途描述词”或“同义词”。
要求：
- 覆盖：用途场景（如“固定柜门”“缠管子接口”）、同义词（如“铰链”“水胶带”）、常见搜索词
- 每个词2-6个字，通俗易懂
- 不要输出产品名本身
- 越贴近五金店顾客的真实说法越好

输出格式（每行一个，产品名→词1,词2,词3,词4,词5）：
产品名→用途词,同义词,搜索词,场景词,别名

不要输出任何其他文字，只输出这个映射列表。

产品列表（共{total}个）：
{products}"""

os.makedirs(OUT_DIR, exist_ok=True)

with open(SRC) as f:
    names = [line.strip() for line in f if line.strip()]

total = len(names)
num_chunks = math.ceil(total / CHUNK_SIZE)

for i in range(0, total, CHUNK_SIZE):
    chunk = names[i:i+CHUNK_SIZE]
    chunk_num = i // CHUNK_SIZE + 1
    products_str = "\n".join(f"{j+1}. {name}" for j, name in enumerate(chunk))
    prompt = PROMPT_TEMPLATE.format(total=len(chunk), products=products_str)
    
    out_path = f"{OUT_DIR}/chunk_{chunk_num:04d}.txt"
    with open(out_path, "w") as f:
        f.write(prompt)
    
    # Also create a condensed version for API (just product list)
    api_path = f"{OUT_DIR}/chunk_{chunk_num:04d}_api.txt"
    with open(api_path, "w") as f:
        f.write("\n".join(chunk))

print(f"Done: {num_chunks} chunks created in {OUT_DIR}")
print(f"Prompt files: chunk_NNNN.txt (for web UI)")
print(f"API input files: chunk_NNNN_api.txt (for automation)")
