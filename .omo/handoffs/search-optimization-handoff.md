# 搜索优化阶段交接文档

> 日期: 2026-06-25 | 状态: 核心修复完成，2个小问题待跟踪
> 交接目的: 团队开发到搜索阶段后，直接按本文档继续工作

---

## 1. 我们做了什么

### 1.1 LLM 查询改写（核心改动）

在 `_search_single()` 入口增加 LLM 改写层（Layer 0），调用 Siliconflow DeepSeek V4 Flash：

- **位置**: `_search_single` 第1行（exact match 之前）
- **功能**: `_llm_rewrite(kw)` → `{"rewrite":["term1","term2"],"verdict":"has"|"none"|"unknown"}`
- **verdict:"none"** → 直接返回 `[]`，绕过整条管线（解决"楼梯"误炸）
- **rewrite != [kw]** → 递归调用 `_search_single(term)` 用标准词搜索
- **3 秒超时** → 失败降级到原管线
- **LRU 缓存** 1000 条 + inflight guard 防递归

**为什么不用规则补丁**: 11655 种产品的黑话变体太多，规则永远追不上。LLM 一次性解决"打混凝土的钻头→钻头"、"楼梯→无此商品"、"燕尾钉→外六角燕尾螺丝"类语义问题。

### 1.2 initials 子串误炸修复（P0）

- **问题**: `LIKE '%lt%'` 匹配了 `kjkltgd`（可久可亮投光灯）
- **修复**: 非 CJK 查询才走 initials，改用 `initials=? OR initials LIKE 'lt %'`（精确或前缀匹配）
- **效果**: "楼梯"→0 条，"燕尾钉"→不再混入"一位电脑带电话插座"

### 1.3 _is_relevant_result 收紧→放松

1. 最初: 从 ≥1 收紧到 ≥2 token 匹配
2. 发现: "灯泡 灯头"被挡（灯泡 token 匹配灯头产品，但不满足 ≥2）
3. 回退: 恢复为 ≥1

### 1.4 Colloquial 展开增强

- SYNONYM_EXPANSIONS 支持多值 `|` 分隔: `"插线板":"插排|插座"`
- 合并所有展开词结果（原来只返回第一个命中的展开词）
- 新增 3 条映射: 管卡炮钉→管卡钉、双86盒→86组合线盒、断路器2P→小型断路器

### 1.5 测试体系建设

新建 `data/qa_testset_search_edge.json` + `scripts/qa_search_edge.py`:
- 20 条 edge case 覆盖: 歪词、俗语、特殊符号(1*1)、多词查询、空结果
- 每条用例测试结果商品名包含预期商品
- 运行: `python3 /root/老王3.0/scripts/qa_search_edge.py`

---

## 2. 当前搜索管线（最终版）

```
search_products (入口):
  kw → _correct_search_query(typo+homophone+pinyin)
    → _intent_search(kw)
      → _search_single(kw)
        Layer 0: LLM Rewrite —— _llm_rewrite → verdict:"none"→[] / rewrite:[标准词]→递归
        Layer 1: Exact match —— name=? / barcode=? COLLATE NOCASE
        Layer 2: LIKE fuzzy —— name/spec/barcode LIKE '%kw%'
        Layer 3: Colloquial —— SYNONYM_EXPANSIONS 展开, 所有展开词合并
        Layer 4: FTS5+Vector RRF —— _fts5_safe_query(kw) MATCH + vec0 RRF(k=60)
        Layer 5: Pinyin full —— pinyin LIKE '%py%'
        Layer 6: Pinyin initials —— initials=? / initials LIKE 'kw%' (ASCII only)
        Layer 7: Category —— category=?
        Layer 8: Jieba tokens —— per-token LIKE name/spec/description
        → return []
```

关键函数:
| 函数 | 行号 | 说明 |
|------|------|------|
| `_llm_rewrite()` | 42 | LLM 查询改写 |
| `_search_single()` | 1045 | 8层降级链主体 |
| `_expand_colloquial()` | 452 | 俗语展开 |
| `_fts5_safe_query()` | 1039 | FTS5 特殊字符逃逸 |
| `_is_relevant_result()` | 1023 | 相关性过滤（≥1 jieba token） |
| `_intent_search()` | 1156 | 意图展开（装修→管件+电线+开关...）|

---

## 3. 余留问题

### P1: "灯泡 灯头" 首个结果是 "吹气枪"
- **症状**: `search_products("灯泡 灯头")` → 第1个商品是"吹气枪 ¥45"
- **根因猜测**: LLM 改写可能包含无关展开词，或 FTS5 OR 展开匹配了"吹气"+"枪"的个别字
- **建议**: 增加 LLM rewrite 后过滤，或提高 FTS5 结果的相关性阈值

### P2: "SMD泛光灯1*1" 混入无关商品
- **症状**: 搜索后结果包含"四位双控开关"、"10A二三极插座"
- **根因**: `_fts5_safe_query` 将 `1*1` 拆成 `1 1` → FTS5 OR 匹配任何含"1"的商品
- **影响**: 低，因为这些商品排名靠后

### P2: QA 测试集 15 条未覆盖搜索 edge case
- 原 QA 测试集（15条）只覆盖了3/33工具
- 已建 20 条 edge case 但尚未合并到主测试流程

### P2: spec 字段 100% 空
- 同名不同规格商品无法区分
- 需要人工数据录入（非代码能解决）

---

## 4. 验证方法

```bash
# QA 15/15 基线
python3 /root/老王3.0/scripts/qa_runner.py

# Edge case 20/20
python3 /root/老王3.0/scripts/qa_search_edge.py

# 重启 MCP 后验证
systemctl restart laowang3-mcp.service

# 手工验证关键用例
python3 << 'EOF'
# 测试专用代码（见 scripts/qa_search_edge.py）
EOF
```

---

## 5. 关键配置

| 配置 | 文件位置 | 说明 |
|------|---------|------|
| LLM API URL | `mcp_server.py:28` | Siliconflow API |
| LLM API KEY | `openclaw.json` | 从 openclaw.json 读取 |
| LLM 超时 | `mcp_server.py:36` | `LLM_TIMEOUT = 3.0` |
| LLM 缓存上限 | `mcp_server.py:38` | `_LLM_REWRITE_CACHE_MAX = 1000` |
| SYNONYM_EXPANSIONS | `mcp_server.py:195` | 267条映射 |
| QA edge 测试集 | `/root/老王3.0/data/qa_testset_search_edge.json` | 20条 |
| QA edge 运行器 | `/root/老王3.0/scripts/qa_search_edge.py` | 运行器 |

---

## 6. 上线前需完成的依赖任务

| 任务 | 优先级 | 蓝图 TASK | 说明 |
|------|--------|-----------|------|
| 使用量统计 | P1 | TASK-5.2 | 在 `_ok()`/`_err()` 加统计写入 |
| SKILL.md 校验 | P1 | TASK-5.7 | 创建 validate_skill.py |
| API 限流 | P2 | TASK-5.4 | FastMCP 中间件令牌桶 |
| LLM 成本跟踪 | P2 | TASK-5.6 | 从 OpenClaw 日志提取 |
| 性能基准 | P2 | TASK-5.9 | 5 个搜索词延迟+内存 |

---

## 7. 注意

- `_search_single` 有递归调用（LLM rewrite → 递归 _search_single、colloquial → 递归 _search_single）
- `_RECURSION_GUARD` set 确保不会死循环
- `_fts5_safe_query` 必须在**所有** FTS5 MATCH 处调用（`_search_single` 和 `never_say_no` 各有一处）
- 改搜索逻辑后必须跑 `qa_runner.py` + `qa_search_edge.py`
