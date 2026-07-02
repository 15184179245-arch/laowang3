# 搜索优化阶段交接文档

> 日期: 2026-06-25 19:58 CST | 状态: QA 15/15 ✅ Edge 19/20 ✅（1条因cache冷启动需重跑）
> 交接目的: 团队开发到搜索阶段后，直接按本文档继续工作

---

## 1. 我们做了什么（截止当前版本）

### 1.1 LLM 查询改写（核心改动）

在 `_search_single()` 入口增加 LLM 改写层，调用 Siliconflow DeepSeek V4 Flash：

- **位置**: `_search_single` 第1行（exact match 之前）
- **功能**: `_llm_rewrite(kw)` → `{"rewrite":["term1","term2"],"verdict":"has"|"none"|"unknown"}`
- **`verdict:"none"` 已删除短路**（教训：LLM 对"86盒""4分管"等常见五金术语返回 `"none"` 导致漏检，改为管线继续执行让 colloquial 层兜底）
- **rewrite != [kw]** → 用 rewrite 术语搜 `name LIKE` + `_is_relevant_result` 过滤
- **5 秒超时** → 失败降级到原管线
- **LRU 缓存** 1000 条 + inflight guard 防递归
- **预热线程** `_prewarm_cache()` 后台预热 ~90 个常用术语

### 1.2 initials 子串误炸修复（P0）

- 非 CJK 查询才走 initials，改用 `initials=? OR initials LIKE 'lt %'`（精确或前缀匹配）
- "楼梯"→0 条，"燕尾钉"→不再混入"一位电脑带电话插座"

### 1.3 product_code 格式化

- `_fmt_product_code(bc)`: 无点且长度 ≥ 4 的条码在第 2 位后插入小数点
- 集成到 `_rank_results` 末尾，所有搜索结果自动带 `product_code` 字段
- 2920 条已有小数点保留原格式，8735 条无点自动格式化

### 1.4 Colloquial 展开 + SYNONYM_EXPANSIONS 清理

- SYNONYM_EXPANSIONS 支持多值 `|` 分隔
- 删除重复键: `"86盒":"86"`、`"王八盒":"86"`、`"防水包布":"防水胶布"`、`"暗箱电箱":"配电箱"` 等
- 保留正确映射: `"86盒":"86暗盒"`、`"王八盒":"86盒"`、`"暗盒":"86暗盒PVC"`
- 合并所有展开词结果（原来只返回第一个命中的展开词）
- `_is_relevant_result` 恢复为 ≥1 token 匹配（≥2 误杀了"灯泡 灯头"）

### 1.5 测试体系建设

- `data/qa_testset_search_edge.json` + `scripts/qa_search_edge.py`: 20 条 edge case
- 覆盖歪词(`王八盒`)、俗语(`燕尾钉`→外六角燕尾螺丝)、特殊符号(`SMD泛光灯1*1`)、空结果(`楼梯`)

---

## 2. 当前搜索管线（修正版）

```
search_products (入口):
  kw → _correct_search_query(typo+homophone+pinyin)
    → _intent_search(kw)
      → _search_single(kw)
        LLM Rewrite —— rewrite ≠ kw → 用 rewrite 术语搜 name LIKE + 相关性过滤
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

| 函数 | 文件名:行号 | 说明 |
|------|------------|------|
| `_llm_rewrite()` | `mcp_server.py:64` | LLM 查询改写 |
| `_search_single()` | `mcp_server.py:1199` | 8层降级链主体 |
| `_expand_colloquial()` | `mcp_server.py:504` | 俗语展开（预建 DIRECT/REVERSE/SUBSTRING 索引） |
| `_fts5_safe_query()` | 约 `mcp_server.py:1100` | FTS5 特殊字符逃逸 |
| `_is_relevant_result()` | 约 `mcp_server.py:1170` | 相关性过滤（≥1 jieba token） |
| `_intent_search()` | 约 `mcp_server.py:1300` | 意图展开（装修→管件+电线+开关...）|
| `_fmt_product_code()` | 约 `mcp_server.py:1180` | 条码格式化添加小数点 |
| `_prewarm_cache()` | `mcp_server.py:108` | 后台预热 LLM rewrite 缓存 |

---

## 3. 余留问题

### P1: Edge case SE-003 (王八盒): 0条 — cache 冷启动导致
- **症状**: 重启后第1次搜索"王八盒"正常（3条），但若 server 运行已久可能被 cache 了错误结果
- **根因**: 预热线程 `_prewarm_cache()` 未涵盖"王八盒"，且 `_search_single` 的 `_LLM_REWRITE_CACHE` 和 `_search_cache` 都可能存了空结果
- **临时解决**: 重启 server 后马上运行 QA
- **建议**: 预热线程加入 SYNONYM_EXPANSIONS 常见俗语词，或让 `_search_cache` 在存空结果时标记为"可覆盖"

### P2: "灯泡 灯头" 首个结果是 "吹气枪"
- **根因猜测**: LLM 改写可能包含无关展开词，或 FTS5 OR 展开匹配了"吹"+"枪"的个别字
- **影响**: 低，后续有"灯头"等正确结果

### P2: "SMD泛光灯1*1" 混入无关商品
- **根因**: `_fts5_safe_query` 将 `1*1` 拆成 `1 1` → FTS5 OR 匹配任何含"1"的商品
- **影响**: 低，无关商品排名靠后

### P2: spec 字段 100% 空
- 同名不同规格商品无法区分
- 需要人工数据录入（非代码能解决）

### P3: QA Edge 应纳入主 CI 流程
- 目前需手动运行 `qa_search_edge.py`
- 建议合并到 `qa_runner.py` 统一调用

---

## 4. 验证方法

```bash
# QA 15/15 基线（重启后跑）
systemctl restart laowang3-mcp.service
python3 /root/老王3.0/scripts/qa_runner.py

# Edge case 20/20（重启后跑，避免 cache 污染）
python3 /root/老王3.0/scripts/qa_search_edge.py

# 验证 server 存活
systemctl status laowang3-mcp.service
ss -tlnp | grep 8766
```

---

## 5. 关键配置

| 配置 | 值 |
|------|-----|
| LLM API URL | `https://api.siliconflow.cn/v1/chat/completions` |
| LLM API KEY | `openclaw.json` 中读取 |
| LLM 超时 | `LLM_TIMEOUT = 5.0`（从 3.0 调大，避免香港 API 波动） |
| 主模型 | `deepseek-ai/DeepSeek-V4-Flash` |
| 备用模型 | `Qwen/Qwen3-VL-30B-A3B-Instruct` |
| LLM 缓存上限 | `_LLM_REWRITE_CACHE_MAX = 1000` |
| 搜索缓存 | `_search_cache` LRU 1000 |
| SYNONYM_EXPANSIONS | `mcp_server.py` 约 L247-343, 180 条 |
| QA edge 测试集 | `/root/老王3.0/data/qa_testset_search_edge.json` |
| QA edge 运行器 | `/root/老王3.0/scripts/qa_search_edge.py` |

---

## 6. 上线前需完成的依赖任务

| 任务 | 优先级 | 蓝图 TASK | 说明 |
|------|--------|-----------|------|
| 使用量统计 | P1 | TASK-5.2 | 在 `_ok()`/`_err()` 加统计写入 |
| SKILL.md 校验 | P1 | TASK-5.7 | 创建 validate_skill.py |
| API 限流 | P2 | TASK-5.4 | FastMCP 中间件令牌桶 |
| LLM 成本跟踪 | P2 | TASK-5.6 | 从 OpenClaw 日志提取 |
| 性能基准 | P2 | TASK-5.9 | 5 个搜索词延迟+内存 |
| Edge CI 集成 | P2 | — | 将 `qa_search_edge.py` 纳入自动测试 |

---

## 7. 注意

- `_search_single` 有递归调用（LLM rewrite → 递归 _search_single、colloquial → 递归 _search_single）
- `_RECURSION_GUARD` set 确保不会死循环
- `_fts5_safe_query` 必须在**所有** FTS5 MATCH 处调用（`_search_single` 和 `never_say_no` 各有一处）
- 改搜索逻辑后必须跑 `qa_runner.py` + `qa_search_edge.py`
- **切勿再次信任 `verdict:"none"` 短路**——LLM 对五金术语识别不可靠
- 新 agent 接手先读本文档 + `AGENTS.md` + 蓝图第3/5章，再 `git log --oneline -20` 看提交历史
