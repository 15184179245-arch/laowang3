# Phase 2: 全局优化 + 配置修复 + 持续开发

## 背景
- Phase 1 三方向研究已完成（向量检索/图片搜索/知识库扩充）
- 用户提出10+项关键需求：配置修复/性能/稳定性/部署/多Agent开发等
- 当前OpenClaw配置丢失了zhipu provider、env密钥、技能启用等关键配置

---

## 一、紧急修复：OpenClaw 配置

### 发现的问题
1. **MiMo密钥丢失**：`openclaw.json`的`env`节被上次`configure`操作删除，`XIAOMI_TOKEN_PLAN_API_KEY`未设置 → MiMo调用鉴权失败
2. **zhipu provider丢失**：之前配置的智谱GLM全线6个模型（glm-5.1/glm-5-turbo/glm-5/glm-4.7/glm-4.6/glm-4-flash）及API密钥全部丢失
3. **Workspace配置硬编码deepseek**：`/root/.openclaw/workspace/openclaw.json`强制`primary: opencode-go/deepseek-v4-flash` → 用户选择其他模型后自动切回
4. **QQ Bot技能未启用**：`qqbot-channel`/`qqbot-media`/`qqbot-remind`全部`enabled: false`
5. **诊断/自愈设置缺失**：缺少`diagnostics`（卡死检测）、`compaction`（上下文压缩）配置

### 修复方案

#### 1a. 恢复 platform 级 openclaw.json
**目标文件**: `/root/.openclaw/openclaw.json`

**操作**:
- 添加`env`节：恢复`XIAOMI_TOKEN_PLAN_API_KEY`（`tp-sckppq0k6m06whrd70tjvzwmtxkprpdabgp2i6ra0613b4iu`）
- 添加`env`节：恢复`IMA_OPENAPI_CLIENTID`/`IMA_OPENAPI_APIKEY`（图片搜索用）
- `xiaomi-token-plan` provider 恢复`apiKey: "XIAOMI_TOKEN_PLAN_API_KEY"`
- 新增`zhipu` provider（baseUrl+apiKey+6个GLM模型）
- 启用`qqbot-channel`/`qqbot-media`/`qqbot-remind`/`ima-skill`技能
- 添加`diagnostics`配置：`stuckSessionWarnMs: 30000, stuckSessionAbortMs: 180000`
- 添加`compaction`配置：`reserveTokensFloor: 30000, keepRecentTokens: 20000`
- 保留已正确配置的：`gateway.auth`、`channels.qqbot`、`plugins`

#### 1b. 修复 workspace 级 openclaw.json
**目标文件**: `/root/.openclaw/workspace/openclaw.json`

**操作**: 从 `{"agents":{"defaults":{"model":{"primary":"opencode-go/deepseek-v4-flash"}}}}` 改为：
```json
{
  "agents": {
    "defaults": {
      "model": {
        "primary": "xiaomi-token-plan/mimo-v2.5-pro",
        "fallbacks": [
          "xiaomi-token-plan/mimo-v2.5",
          "zhipu/glm-5-turbo",
          "zhipu/glm-4.7",
          "zhipu/glm-4-flash",
          "opencode-go/deepseek-v4-flash"
        ]
      }
    }
  }
}
```

**效果**: 
- MiMo有额度时先用MiMo（便宜、1M上下文、图片理解）
- MiMo限流/超配额→自动降级到zhipu glm-5-turbo（Agent能力最强）
- zhipu也不通→deepseek（兜底）

#### 1c. 验证配置
- `openclaw doctor` 检查配置健康
- 确认`zhipu` provider 加载
- 确认`qqbot-channel` 技能启用
- 确认 MiMo API key 正确引用

---

## 二、服务器性能优化

### 当前状态
```
CPU: 2核心
RAM: 3.8GB（可用~1.5GB）
磁盘: 5.9GB 可用
```

### 2a. 本地嵌入模型评估
**结论：性能充足，用本地的**

- `BAAI/bge-small-zh-v1.5`通过`fastembed`(ONNX runtime)加载
- 模型大小: ~33MB 磁盘
- 内存占用: ~150MB
- 推理延迟: ~10ms/条（批量76条共957ms）
- 服务器有1.5GB可用RAM，GPU不需要（ONNX CPU运行）
- **推荐**：用本地，效果和速度都好

### 2b. SQLite优化
- WAL模式已开启（默认）
- FTS5索引：76产品已建
- sqlite-vec：已安装v0.1.9，向量搜索<10ms
- 优化点：`PRAGMA synchronous=NORMAL`, `PRAGMA cache_size=-8000`

### 2c. MCP Server优化
- 连接池：`get_db()`使用`threading.local()`避免连接竞争
- 预热：启动时预加载模型+预热数据库
- 延迟预算：搜索<50ms，向量<20ms，总响应<300ms

---

## 三、系统稳定性 & 鲁棒性

### 3a. 自愈机制
1. **OpenClaw级别**：配置`diagnostics.stuckSessionWarnMs: 30000`（30秒卡死告警）、`stuckSessionAbortMs: 180000`（3分钟卡死中止）
2. **MCP Server级别**：`run()`自带异常捕获和重启逻辑
3. **Workspace级别**：启用`compaction`（护城河模式，保留最近20000tokens+5轮对话）

### 3b. 断点续传
- 配置`contextInjection: continuation-skip`允许跨session继续
- OpenClaw的`acp_replay_sessions`/`acp_replay_events`表可用于回放
- 无需额外配置，OpenClaw原生支持

### 3c. 无崩溃保险
- SQLite WAL模式=崩溃安全
- `db_warmup()`自动迁移（列不存在则ALTER TABLE ADD COLUMN）
- FTS5 index通过`rebuild`命令可重建
- 定期`db.commit()`保证事务完整性

### 3d. 后台持续运行
- OpenClaw服务器模式：`openclaw server start`（守护进程）
- 不受用户终端断开影响
- 当前会话是OpenCode接入，OpenClaw gateway独立运行

---

## 四、模型配置 & Token优化

### 4a. 完整模型链
```
primary: xiaomi-token-plan/mimo-v2.5-pro
  → fallback: xiaomi-token-plan/mimo-v2.5（图片理解）
  → fallback: zhipu/glm-5-turbo（Agent最强）
  → fallback: zhipu/glm-4.7（中端稳定）
  → fallback: zhipu/glm-4-flash（免费，零成本）
  → fallback: opencode-go/deepseek-v4-flash（终极兜底）
```

### 4b. Token优化策略
| 策略 | 效果 |
|------|------|
| `thinkingDefault: off` | 减少推理token |
| `blockStreamingDefault: off` | 非阻塞流式 |
| `compaction.mode: safeguard` | 自动压缩上下文 |
| MiMo v2.5-pro（输入¥1/M tokens） | 比deepseek便宜 |
| zhipu glm-4-flash（免费） | 零成本 |

### 4c. MiMo配额问题
- 当前密钥返回429（quota exhausted）
- **短期**：使用zhipu/pdeepseek链，等MiMo额度重置
- **中期**：如果用户有多个MiMo密钥，配置多个auth profile实现密钥轮换
- **长期**：与小米MiMo沟通提升配额

---

## 五、多Agent并行开发

### 5a. 团队架构
```
Prometheus（规划）→ 并发子任务（deep + quick）
  ├── deep：复杂度高/需要独立研究的任务（向量检索/图片搜索/知识库）
  ├── quick：确定性修改（配置修复/文件编辑）
  └── 并行限制：同时最多3个deep任务（CPU空闲可用）
```

### 5b. 效率最大化
- 独立方向同时推进（Phase 1已验证3并行可行）
- 研究型任务用`deep` category（自主探索）
- 配置/编辑任务用`quick` category（快速确定）
- 开发任务在后台运行（`run_in_background=true`）
- 互不依赖的任务并行，有依赖的串行

---

## 六、一键部署 & 容器化

### 6a. Docker化方案

```
laowang3/
├── Dockerfile              # 基于python:3.10-slim
├── docker-compose.yml      # 编排MCP Server + OpenClaw
├── .dockerignore
├── src/                    # MCP Server代码
├── data/                   # SQLite数据库（挂载volume）
├── scripts/                # 迁移/初始化脚本
├── Dockerfile.openclaw     # OpenClaw运行时（可选）
└── deploy.sh               # 一键部署脚本
```

**Dockerfile**:
```dockerfile
FROM python:3.10-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends \
    sqlite3 && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["python3", "src/mcp_server.py"]
```

### 6b. 迁移流程
1. 源服务器：`tar czf laowang3-backup.tar.gz /root/.openclaw/workspace/laowang3/data/ /root/.openclaw/openclaw.json /root/.openclaw/agents/qqbot/workspace/`
2. 目标服务器：解压 → `docker-compose up` → 恢复知识库 → 恢复OpenClaw配置 → 启动QQ Bot
3. 完整迁移脚本：`scripts/migrate_server.sh`

### 6c. 所需额外工作
- 编写Dockerfile
- 编写docker-compose.yml
- 编写deploy.sh一键部署脚本
- 测试空服务器部署流程

---

## 七、持续开发 Phase 2 工作项

### 7a. 向量检索嵌入MCP Server
**参考**: `docs/VECTOR_SEARCH.md` + `tests/test_vector_search.py`

操作：
- mcp_server.py: 新增`_get_embedding()`函数（fastembed+BAAI/bge-small-zh-v1.5）
- mcp_server.py: 新增`_vector_search()`函数（sqlite-vec KNN）
- mcp_server.py: 在`_search_single()`第3层FTS5之后插入向量层（第3.5层）
- 使用RRF融合FTS5+向量排序结果
- 预热时生成所有产品向量并存入vec0表
- health_check更新tools_count

### 7b. 图片搜索管道
**参考**: `docs/MULTIMODAL_SEARCH.md`

操作：
- MCP Server新增`search_by_image(image_url, description)`工具
- Agent AGENTS.md增加图片处理prompt
- QQ Bot技能配置启用`qqbot-media`+`qqbot-channel`
- 管道：QQ收图→MiMo v2.5理解→关键词提取→7层+向量搜索→返回位置

### 7c. "不能说没有"经营哲学
操作：
- mcp_server.py: 新增`never_say_no(keyword)`工具
- 三层逻辑：①店有→报价+位置 ②替代→同类推荐 ③串货→"可以调到货，预计X天"
- 整合CROSS_SELL和INSTALL_TIPS数据

### 7d. QQ Bot技能配置
操作：
- `/root/.openclaw/plugin-skills/laowang3-hardware/SKILL.md`: 更新匹配全部23+工具
- `/root/.openclaw/agents/qqbot/workspace/AGENTS.md`: 更新Prompt引用新工具
- 启用`qqbot-channel`/`qqbot-media`/`qqbot-remind`技能

### 7e. 端到端测试
操作：
- 测试文本搜索→报价→位置→连带推荐全流程
- 测试条码部分匹配（如"7890"找到产品）
- 测试图片搜索流程
- 测量响应时间（目标<300ms）
- 测试崩溃恢复

---

## 八、执行优先级

```
P0（今天）：配置修复 → 模型链恢复 → QQ Bot技能启用
P0（今天）：Workspace config修复（不再强制deepseek）
P1（本周）：向量检索嵌入MCP Server
P1（本周）：持续并行开发（图片搜索+经营哲学+知识扩充）
P2（本周）：Docker化+一键部署脚本
P3（下周）：QQ Bot端到端测试+上线
```

---

## 九、开放问题（需要用户确认）

1. **其他4个MiMo密钥**：用户提到有5个key，备份只找到1个。其余key在哪配置的？
2. **zhipu密钥是否有效**：备份中的智谱key需要验证是否仍在有效期内
3. **cliproxy代理**：旧配置使用`cliproxy`本地代理（127.0.0.1:8318），是否仍在使用？
4. **服务器迁移目标**：是否需要提前了解目标服务器配置？
