# 老王3.0 多Agent编排架构研究

> 问题：当前在派工（task()）层面没有任何编排结构，乱拳式并行
> 目标：设计适合五金店AI助手的多Agent编排模式

## 1. 现状分析

### 当前有什么Agent能力

| Agent类型 | 数量 | 用途 | 当前使用方式 |
|-----------|------|------|-------------|
| Sisyphus-Junior (deep) | 多实例 | 复杂任务（数据清洗等） | 独立派工，无协调 |
| Sisyphus-Junior (quick) | 多实例 | 简单修改 | 一次性调用 |
| Sisyphus-Junior (unspecified-high) | 多实例 | 复杂任务（记忆系统等） | 独立派工 |
| explore | 多实例 | 搜索代码 | 偶尔并行搜索 |
| oracle | 单例 | 高难度推理/架构 | 几乎没用过 |
| Momus | 单例 | 计划评审 | 仅在ulw-plan流程用 |
| Metis | 单例 | 需求分析 | 仅在ulw-plan流程用 |
| 三路Cron | 3个 | 监控/复盘/优化 | 独立脚本，互不知晓 |

### 当前痛点

1. **无任务编排** — task()各干各的，没有依赖管理
2. **无共享状态** — 一个任务的结果不会自动传给下一个
3. **无重试策略** — 失败了就失败了，没有自动重试
4. **无优先级** — 所有任务平等竞争
5. **无反馈闭环** — 监控发现问题 → 不会自动派工修复
6. **蜂群只是幻觉** — 虽然并行跑但各自为战，不是真正的协同

## 2. 编排模式调研

### 候选模式

| 模式 | 适用场景 | 复杂度 | 推荐 |
|------|---------|--------|:----:|
| **Chain of Thought** | 单个复杂任务分解 | 低 | ✅ |
| **Orchestrator-Worker** | 多步骤流程编排 | 中 | ✅ |
| **Fan-out/Reduce** | 并行探索 → 汇聚结果 | 低 | ✅ |
| **Event-Driven** | 状态变化触发动作 | 高 | ⏳ |
| **Swarm** | 自组织Agent池 | 高 | ❌ |
| **Debate** | 多角度评审 | 中 | ✅ |

### 模式详解

#### Orchestrator-Worker（最推荐）
```
Prometheus (Orchestrator)
  ├── plan: 分析需求，分解步骤
  ├── step1: task(worker A) → 得到结果R1
  ├── step2: task(worker B, 依赖R1) → 得到结果R2  
  ├── step3: task(worker C + worker D, 并行不依赖R1/R2)
  ├── verify: 检查所有结果
  └── synthesize: 输出最终产物
```

#### Fan-out/Reduce（用于数据探索/分析）
```
Controller
  ├── fan-out: task(explore 1) + task(explore 2) + task(explore 3)
  ├── wait all
  └── reduce: 汇聚结果 → 综合分析
```

#### 监控-分析-行动（M-A-A）闭环
```
Monitor (healthcheck/cron)
  └─→ 发现问题 → Analyze (oracle分析根因)
                      └─→ Act (task派工修复)
                            └─→ Verify (再次监控确认)
```

## 3. 老王3.0编排架构设计

### 核心原则

1. **分层不混层** — Prometheus只规划/验收，不执行；Worker只执行，不规划
2. **依赖显式化** — 每个任务声明前序依赖
3. **并行最大化** — 无依赖的任务全部并行
4. **失败不传播** — 一个任务失败不影响同级其他任务
5. **可观测** — 每个编排执行有完整审计轨迹

### 编排层次

```
Layer 1: Prometheus (规划层)
  职责：分析需求 → 写计划 → 拆任务 → 派工 → 验收
  产出：.omo/plans/*.md + task() 派工
  
Layer 2: Orchestrator (编排层)
  职责：管理多任务的依赖图、并行度、重试
  模式：顺序依赖→串行，无依赖→并行
  产出：任务执行结果

Layer 3: Worker (执行层)
  职责：单任务执行
  类型：quick / deep / unspecified-high
  产出：代码变更 / 文件变更 / 分析报告

Layer 4: Monitor (监控层)
  职责：健康检查、异常发现、性能画像
  工具：三路cron + healthcheck
  产出：告警/指标

Layer 5: Feedback (反馈层)
  职责：监控发现问题 → 主动派工修复
  当前状态：❌ 断裂（cron只记录不行动）
```

### 编排流程模板

```
## 编排: [任务名称]
### 依赖图
A (独立任务1) ──┐
B (独立任务2) ──┼──→ D (依赖A+B)
C (独立任务3) ──┘
                  E (依赖D, 独立任务4并行)

### 执行计划
Step 1: A + B + C 并行 (fan-out)
Step 2: 等全部完成 → 注入结果到D
Step 3: D + E 并行
Step 4: 验收全部输出

### 容错
- 任务超时: 300s
- 重试策略: 关键任务重试1次
- 失败处理: 记录日志，不影响非依赖任务
```

## 4. 三路Cron的反馈闭环（最短路径改进）

当前cron只是观察员，从不行动。这是最快能见效的改进：

```
healthcheck.sh (15min)
  ├── MCP Server down? → systemctl restart laowang-mcp ✅ 已有
  └── Disk >90%? → ❌ 只是记录，不清理

review.sh (5min)
  ├── 产品数异常? → ❌ 只记不报
  └── 记忆数突增? → ❌ 只记不报

optimize.sh (5min)
  ├── Docker镜像膨胀? → ❌ 只记不清理
  └── 错误日志堆积? → ❌ 只记不清理
```

**最低成本改进**：给三个cron加上自动修复能力
1. healthcheck: 磁盘>90% → 自动清理dangling docker images + pip cache
2. review: 产品数对比基准 → 偏差>10%发告警到review.log
3. optimize: 错误日志>1000行 → 自动截断

## 5. 推荐的优先级

### Phase A: 编排基础设施（立即做）
1. 建立编排流程模板（就是本文件）
2. 三路Cron反馈闭环（给cron加自动修复）
3. 依赖图显式化（每个计划声明依赖关系）

### Phase B: 编排能力（下一步）
4. Fan-out/Reduce模式（一次派多个探索任务再汇聚）
5. Orchestrator-Worker模式（多步骤有依赖链）
6. 监控-分析-行动闭环（cron发现问题→oracle分析→派工修）

### Phase C: 高级编排（远期）
7. 事件驱动（数据库变更→自动触发任务）
8. Agent池管理（按负载动态调度）
9. 自我改进循环（分析历史执行→优化编排策略）
