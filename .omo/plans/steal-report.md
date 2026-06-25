# 老王3.0 偷师报告：把别人的好东西拿来

> 领头羊带队完成全面竞品代码级调研。覆盖 Dify (146K stars)、FastGPT (28.6K stars)、RAGFlow (83.5K stars)、Open-LLM-VTuber 等项目。
> 针对我们两大核心方向——智能体、搜索匹配——逐模块对比，找到更好的实现方案。

---

## 方向一：智能体

### 1.1 Agent 循环（最大短板）

**我们现在的** (`task-dispatcher.ts`): 
任务调度器 + `simulateTaskExecution()` 假执行。没有真正的 LLM 循环。

**Dify 的方案** (`fc_agent_runner.py`): 真·Agent 循环
```python
while function_call_state and iteration_step <= max_iteration_steps:
    # 1. 重新组织提示消息 (系统提示 + 历史 + 当前思维链)
    prompt_messages = self._organize_prompt_messages()
    
    # 2. 调用 LLM，传入工具定义
    chunks = model_instance.invoke_llm(prompt_messages, tools=prompt_messages_tools)
    
    # 3. 检查是否有工具调用
    tool_calls = self.extract_tool_calls(chunk)
    if not tool_calls:
        break  # LLM 直接回答，退出循环
    
    # 4. 执行工具，结果追加到 _current_thoughts
    for tc in tool_calls:
        result = ToolEngine.agent_invoke(tool, tc.args)
        self._current_thoughts.append(ToolPromptMessage(result))
    
    # 5. Save agent_thought to DB
    save_agent_thought(thought=llm_response, observation=tool_result)
    iteration_step++
```

**要偷的**：
- 用 `while` 循环替代 `setTimeout` 假执行
- 每次迭代重新组织 prompt（含当前思维链）
- 最后一步（`iteration_step == max`）移除工具迫使 LLM 直接回答
- 加入 `cancellation_token` 支持中断

### 1.2 思维链持久化

**我们现在的**：无。任务执行完就丢。

**Dify 的方案** (`base_agent_runner.py:196-297`):
```python
# 创建
thought = MessageAgentThought(
    message_id=msg_id, position=self.agent_thought_count + 1,
    thought="", observation="", answer="",
    tool=";".join(tool_names), tool_input=json.dumps(tool_args),
)
db.session.add(thought)

# 保存（追加语义——流式场景）
def save_agent_thought(thought, observation):
    existing = agent_thought.thought or ""
    agent_thought.thought = f"{existing}{thought}"  # 追加！
    agent_thought.observation = json.dumps(observation)
```

**要偷的**：
- `MessageAgentThought` DB 模型 — 记录每轮 tool/tool_input/thought/observation
- `position` 字段标识在同一 message 下的顺序
- 追加式 `save_agent_thought` 支持流式输出

### 1.3 历史管理

**Dify 的方案** (`base_agent_runner.py:306-380`):

将 DB 中的 `MessageAgentThought` 重建为标准 LLM 消息格式：
- `AgentThought.tool=[...]` → `AssistantPromptMessage(tool_calls=[...])`
- `AgentThought.observation` → `ToolPromptMessage(content=...)`

**截断策略** (`agent_history_prompt_transform.py`):
- 计算剩余 token 预算
- 从最旧的消息开始丢弃，**整条消息丢弃**（不会在对话中间截断）
- 保留 SystemPrompt

**要偷的**：
- 思维链 → LLM 标准消息格式的转换（让 LLM 看到标准结构）
- 整条消息边界的截断策略

### 1.4 工具系统

**我们现在的** (`mcp-client.ts`): 31 个硬编码方法 + 硬编码 timeout 表

**Dify 的方案** (`tool_engine.py`):
1. **运行时工具发现** — 通过 `ToolManager.get_agent_tool_runtime()` 按 provider/tool_name 查找
2. **双重描述** — `entity.description.human`（给人看）+ `entity.description.llm`（给 LLM 看，优化 token）
3. **JSON Schema 参数** — `get_llm_parameters_json_schema()` 把工具参数转成 LLM 可理解的格式
4. **生命周期钩子** — `on_tool_start / on_tool_end / on_tool_error`

```python
message_tool = PromptMessageTool(
    name=tool.tool_name,
    description=tool_entity.entity.description.llm,         # LLM优化版描述
    parameters=tool_entity.get_llm_parameters_json_schema(), # JSON Schema
)
```

**要偷的**：
- 工具描述分 human/llm 双版本（节约 token）
- JSON Schema 参数格式（让 LLM 理解参数结构）
- 运行时工具发现（不要硬编码 31 个方法）
- `on_tool_start/end/error` 钩子

### 1.5 错误体系

**我们现在的** (`errors.ts`): 2 个错误类型 + 无 HTTP 状态码 + 无元数据

**Dify 的方案** (`tools/errors.py` + `errors/error.py`):

工具层 10 个错误：
- `ToolNotFoundError`, `ToolParameterValidationError`, `ToolInvokeError`
- `ToolProviderCredentialValidationError`, `ToolNotSupportedError`
- `ToolSSRFError`, `ToolEngineInvokeError`（包装 ToolInvokeMeta）

LLM 层 6 个错误：
- `LLMBadRequestError`, `ProviderTokenNotInitError`
- `QuotaExceededError`, `InvokeRateLimitError`, `ModelCurrentlyNotSupportError`

**要偷的**：
- `ToolTimeoutError` — 超时不等于系统错误
- `ToolRateLimitError` — API 限流
- `ToolNotFoundError` — 工具名不存在
- `ConnectionError` — Python 进程崩溃
- 错误携带元数据（tool name, duration_ms, retry_count）

### 1.6 反重复（我们的独特优势，但还可优化）

**我们现在的** (`anti-repetition.ts`): 5 层系统（状态机 + 去重 + 无新信息检测 + 提示注入 + 冷却）

**要偷的**：
1. **行为级防循环** — 跟踪同一工具的调用频次，>5 次则警告（Dify 只有最大迭代限制，没有这个）
2. **指纹升级** — 用 simhash 替代当前简单去空格
3. **Dify 的 SCC 检测思路** — 不是我们的场景，但 Tarjan SCC 的思路可以借鉴（检测 LLM 行为模式是否循环）

---

## 方向二：搜索与匹配

### 2.1 查询扩展（最该偷的）

**我们现在的**：没有。用户说"家里灯不亮了"→ 搜不到

**FastGPT 的方案** (`queryExtension.ts`):

两步：
1. **LLM 生成 10 个候选** — "家里灯不亮了" → ["灯泡", "灯管", "灯带", "LED驱动", "镇流器"...]
2. **Submodular Query Selection** — 多样性贪心选择，选 3 个最不相似的
   - K=3, α=0.3
   - 用 embedding cosine 距离作为多样性指标

```ts
const result = await datasetSearchQueryExtension({
    query, histories, llmModel, embeddingModel
});
// result.extensionQueries = ["灯泡", "灯管", "镇流器"]
```

**要偷的**：
- 加一个可选的 LLM 查询扩展层
- 在我们的修正链兜底后才触发（`修正 → 同义 → 拼音 → Levenshtein → LLM扩展`）
- 用 submodular selection 确保扩展不重复
- 缓存常见扩展结果

### 2.2 混合搜索（并行召回）

**我们现在的**：Trie + SQL `LIKE` 串行

**Dify 的方案** (`retrieval_service.py`): 并行线程池
```python
with ThreadPoolExecutor(max_workers=3) as executor:
    futures.append(executor.submit(self.keyword_search, ...))
    futures.append(executor.submit(self.embedding_search, ...))
    futures.append(executor.submit(self.full_text_index_search, ...))
```

**FastGPT 的方案** (`multiQueryRecall.ts`): Promise.all 并行
```ts
const [embeddingResults, fullTextResults] = await Promise.all([
    embeddingRecall({ query, ... }),
    fullTextRecall({ query, ... }),
]);
```

**要偷的**：
- Trie + SQL 并行跑（Promise.all）
- 带权重 RRF 融合结果

### 2.3 排序（Ranking）

**我们现在的**：无排序，SQL 默认顺序

**FastGPT 的 RRF** (`result.ts`):
```
score = weight / (rank + 60)
```

**Dify 的加权排序** (`weight_rerank.py`):
```
score = vector_weight * cosine_sim + keyword_weight * bm25_sim
```

**要偷的**：
- 简单业务规则排序（不需要 ML）：
  ```
  score = exact_name_bonus(100) + category_bonus(50) + brand_bonus(20) + stock_boost(10) + margin_boost(5)
  ```

### 2.4 全文检索

**我们现在的**：SQL `LIKE '%keyword%'` — 全表扫描

**要偷的**：
- SQLite FTS5 全文索引 — 零依赖，性能提升 100x
- 已建了 FTS5 但没使用（`schema.ts` 有 FTS，但查询没用到）

### 2.5 知识搜索优化

**我们现在的** (`knowledge-service.ts`): O(n) 线性扫描 1597 条知识

**要偷的**：
- 构建倒排索引替代线性扫描
- 添加 hit_count 和 last_queried_at 做热门知识排序
- 把 knowledge-data.ts 的静态 JSON 换成可按需加载的格式

### 2.6 数据模型

**我们现在的** (`schema.ts`): 5 张表，单租户，JSON 存为 TEXT

**Dify 的要偷的**:
- 部分索引：`WHERE is_deleted = 0`
- 复合索引：`(app_id, created_at DESC)`
- `metadata` 列用 JSONB/验证不要纯 TEXT

**FastGPT 的要偷的**:
- MongoDB 的灵活 schema 思路 — 用 JSON 列存可变配置
- 批量操作 + 事务（我们的 `recordSale()` 没有事务）

### 2.7 数据库操作

**我们现在的**：
- sales items N+1 查询
- 日报/周报用 JS 循环调 N 次 SQL（月度汇总=30+次查询）
- `SELECT *` 返回所有列

**要偷的**：
- JOIN 替代 N+1
- GROUP BY 日期替代 JS 循环
- 投影查询替代 `SELECT *`

---

## 三、其他模块

### 3.1 语音模块

**要偷的**（从 Open-LLM-VTuber）：
1. **`ASRInterface` 抽象基类** — 把 DashScope 解耦，支持多后端
2. **`ASRFactory` 工厂模式** — 配置切换后端
3. **VAD 独立模块** — 语音活动检测与 ASR 解耦

### 3.2 配置系统

**要偷的**（从 Dify）：
- 所有 timeout/retry 常数改为环境变量可覆盖
- 当前 `TIMEOUT` 对象硬编码在 `mcp-client.ts:28-41`

### 3.3 MCP 客户端

**要偷的**：
- `AbortController` 传播 — 超时后真正取消请求（当前 Promise.race 只是忽略结果）
- 自动重连机制 — Python 进程崩溃后自动拉起
- 健康检查 + 心跳

### 3.4 重试机制

**我们现在的**：`retry.ts` 写得很好了（4 种策略 + Zod 验证 + 历史追踪），但**没有接入实际调用**

**要偷的**：
- 把 `retry.ts` 接入 `callTool()` — 自己在家里造了法拉利但不开

---

## 四、优先级排序

### P0 (立刻做，影响大，代价小)

| # | 改进 | 涉及模块 | 预计行数 | 预期效果 |
|---|------|---------|---------|---------|
| 1 | **实体提取产品名 27→100+** | entities.ts | +30行 | 召回率翻倍 |
| 2 | **修正链集成 trie-search** | entities.ts + trie-search.ts | +50行 | 模糊匹配能力 |
| 3 | **FTS5 替代 LIKE** | database.ts / schema.ts | +20行 | 搜索性能 100x |
| 4 | **JOIN 替代 sales N+1** | accounting.ts | -10行（删循环）+20行SQL | 减少 90% 查询 |
| 5 | **GROUP BY 替代 JS 循环汇总** | accounting.ts | -30行 + 30行 | 月度汇总从 62 次查 → 1 次 |
| 6 | **错误体系扩展 (3→6 类)** | errors.ts | +40行 | 精确错误处理 |
| 7 | **config 外部化** | 全常量 | +30行 | 零成本可配置 |
| 8 | **AbortController 传播** | mcp-client.ts | +10行 | 不泄漏请求 |

### P1 (重要，需设计)

| # | 改进 | 参考来源 | 预计行数 |
|---|------|---------|---------|
| 1 | **LLM 查询扩展**（修正链兜底） | FastGPT queryExtension | +100行 |
| 2 | **Agent 真循环替换 simulateTaskExecution** | Dify fc_agent_runner | +150行 |
| 3 | **工具 human/llm 双描述** | Dify tool_engine | +30行 |
| 4 | **RRF 融合排序 + 业务规则加权** | FastGPT result.ts | +80行 |
| 5 | **思维链持久化** | Dify base_agent_runner | +100行 |
| 6 | **历史管理 + 截断** | Dify base_agent_runner | +80行 |
| 7 | **场景关键词补全 + 同义词集成** | scenario-data.ts + synonyms.ts | +50行 |

### P2 (方向对，非紧急)

| # | 改进 | 参考来源 |
|---|------|---------|
| 1 | 行为级防循环 | FastGPT Tarjan SCC |
| 2 | 协同过滤推荐（基于销售数据） | 电商推荐系统 |
| 3 | ASRInterface + ASRFactory | Open-LLM-VTuber |
| 4 | 知识库 hit_count + 倒排索引 | Dify dataset.py |
| 5 | 并行搜索（Trie + SQL Promise.all） | Dify ThreadPoolExecutor |
| 6 | 销售数据事务包裹 | 数据库最佳实践 |
| 7 | OpenAPI 规范 + 接口文档 | Dify Flask-RESTx |

---

## 五、诚实评估

### 我们做得好的（不要改）

| 模块 | 为什么好 | 竞品对比 |
|------|---------|---------|
| **7 层搜索降级链** | 行业唯一，搜索引擎级 | Dify/FastGPT 没有类似设计 |
| **Trie + 拼音/首字母** | 硬件店核武器，"bs"→"扳手" <1ms | 竞品无此功能 |
| **错别字/同音字库** | 100+ 领域特化，LLM 无法替代 | 纯规则方案 |
| **同义词 300+ 组** | 领域资产，覆盖 9 大类 | 竞品无行业同义词 |
| **反重复系统** | Dify/FastGPT 都没有 | 唯一差异化 |
| **建议推荐 55 条规则** | 五金行业知识深度 | 竞品无此内容 |
| **场景 56 个** | 覆盖核心业务场景 | 竞品无此内容 |
| **retry.ts 实现** | 4 策略 + 验证 + 历史追踪 | 比 Dify 手动 sleep 好 |
| **LRU Cache** | Map 技巧 + TTL + 统计 | 适合单进程场景 |

### 我们做得烂的（立刻改）

| 模块 | 烂在哪 | 竞品方案 | 影响 |
|------|--------|---------|------|
| **实体提取** | 只 27 个产品名 | LLM 自动提取 | 召回率极低 |
| **Agent 循环** | simulateTaskExecution 假货 | Dify 真 while 循环 | 核心功能残缺 |
| **数据库查询** | N+1, LIKE 全表扫, JS循环汇总 | JOIN, FTS5, GROUP BY | 性能差 100x |
| **错误类型** | 只有 2 种 | Dify 12+ 种 | 无法精确处理 |
| **知识搜索** | O(n) 线性扫描 1597 条 | 倒排索引 O(1) | 知识库越大越慢 |
| **配置** | 常数全硬编码 | 环境变量 | 不可配 |
| **连接** | 无 abortcontroller 传播 | Dify 全局超时 | 泄漏请求 |

---

## 六、一句话总结

**智能体方向**：放弃 `simulateTaskExecution`，抄 Dify 的真·Agent 循环 + 思维链持久化 + 双描述工具系统 + 分层错误体系。

**搜索方向**：加 FastGPT 的 LLM 查询扩展 + Dify 的并行混合搜索 + RRF 排序 + FTS5 全文索引 + 数据库查询重构。

**P0 共 8 项，~200 行代码**，能解决我们 80% 的短板。先吃这些低 hanging fruit。
