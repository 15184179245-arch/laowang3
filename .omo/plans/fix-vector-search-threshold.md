# fix-vector-search-threshold - Work Plan

## TL;DR (For humans)

**What you'll get:** 向量搜索加距离阈值，不相关的搜索不会匹配到商品。`never_say_no` 搜不到就是搜不到，不走假匹配。

**Why this approach:** `_vector_search` 没有distance cutoff，任何输入都返回K个最近邻。加阈值≥0.7的抛弃，真正做到"没有就是没有"。

**Effort:** Quick
**Risk:** Low — 单处修改，加一行 filter

## Scope
### Must have
- `_vector_search()` 增加 `max_distance=0.7` 阈值，超过的抛弃
- `never_say_no()` 中向量搜索匹配阈值内的才走 Layer 2，否则走 Layer 3

### Must NOT have
- 不改搜索主流程 `_search_single()` 的退化链
- 不改数据库
- 不改其他工具

## Todos
- [ ] 1. 给 `_vector_search()` 加距离阈值过滤
   What to do: 在返回前加 `if d["_vec_distance"] >= 0.7: continue` 或 `filter`
   References: `mcp_server.py:243-270`
   Acceptance:
   ```bash
   python3 -c "
   # 验证古怪输入不再返回结果
   import subprocess, json, time
   p = subprocess.Popen(['python3','src/mcp_server.py'], stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
   p.stdin.write(json.dumps({'jsonrpc':'2.0','id':1,'method':'initialize','params':{}})+'\n'); p.stdin.flush(); time.sleep(1); p.stdout.readline()
   p.stdin.write(json.dumps({'jsonrpc':'2.0','id':2,'method':'tools/call','params':{'name':'never_say_no','arguments':{'keyword':'!@#'}}})+'\n'); p.stdin.flush(); time.sleep(1)
   r=json.loads(p.stdout.readline())
   c=json.loads(r['result']['content'][0]['text'])
   assert c['data']['layer'] == 3, f'Expected layer 3, got {c[\"data\"][\"layer\"]}'
   print('✅ 无匹配走Layer 3调货')
   p.terminate()
   "
   ```
