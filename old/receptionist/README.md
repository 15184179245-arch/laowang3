# 接待员Agent

接待员Agent是用户与项目对接的唯一入口，负责理解用户需求并将任务分配给合适的Agent。

## 功能特性

### 核心功能
1. **接收用户输入** - 支持中文和英文输入，自动检测语言
2. **理解用户需求** - 基于NLP技术分析用户意图和需求
3. **任务分配** - 智能选择最合适的Agent处理任务
4. **结果整合** - 整合多个Agent的结果，生成统一响应
5. **数据持久化** - 支持会话历史、任务状态、系统指标的持久化存储

### 支持的Agent
- **build** - 代码生成和修改
- **plan** - 任务规划和分解
- **explore** - 代码搜索和探索
- **general** - 复杂问题研究
- **oracle** - 知识查询和解答
- **librarian** - 文档和知识管理
- **prometheus** - 高级任务规划
- **metis** - 策略分析和决策
- **momus** - 代码审查和反馈
- **atlas** - 项目结构导航
- **sisyphus-junior** - 任务执行

## 安装和配置

### 前置条件
- Node.js 18+
- TypeScript 5+
- opencode框架

### 安装步骤
1. 将 `receptionist` 目录复制到项目中
2. 安装依赖：
   ```bash
   npm install zod sql.js
   ```
3. 编译TypeScript：
   ```bash
   npx tsc
   ```

## 使用方法

### 1. 作为独立系统使用

```typescript
import { createReceptionistSystem } from './receptionist';

// 创建接待员系统
const system = createReceptionistSystem({
  enableLogging: true,
  enableMetrics: true,
});

// 处理用户请求
const result = await system.processRequest('帮我创建一个用户认证函数');

console.log('响应:', result.response.message);
console.log('任务:', result.response.tasks);
console.log('建议:', result.response.suggestions);
```

### 2. 作为CLI工具使用

```typescript
import { createCLI } from './receptionist';

// 创建CLI实例
const cli = createCLI();

// 启动交互式会话
await cli.startInteractiveSession();

// 或处理单次请求
await cli.processSingleRequest('帮我创建一个计算器函数');
```

### 3. 作为MCP Server接口使用

```typescript
import { createReceptionistSystem, createMCPInterface } from './receptionist';

// 创建系统和MCP接口
const system = createReceptionistSystem();
const mcpInterface = createMCPInterface(system);

// 处理请求
const result = await mcpInterface.processRequest({
  message: '帮我创建一个用户认证函数',
  sessionId: 'session_123',
});

console.log('响应:', result.response);
console.log('任务:', result.tasks);
```

## 配置选项

### 系统配置

```typescript
interface ReceptionistSystemConfig {
  // 接待员Agent配置
  receptionist?: {
    name?: string;           // Agent名称
    description?: string;    // Agent描述
    model?: string;          // 使用的模型
    temperature?: number;    // 温度参数
    maxTokens?: number;      // 最大token数
    systemPrompt?: string;   // 系统提示
  };
  
  // 输入处理器配置
  inputProcessor?: {
    maxInputLength?: number;     // 最大输入长度
    enableAutoCorrection?: boolean; // 启用自动纠正
    language?: 'zh' | 'en' | 'auto'; // 语言设置
  };
  
  // 系统配置
  enableLogging?: boolean;    // 启用日志
  enableMetrics?: boolean;   // 启用指标
}
```

### 默认配置

```typescript
const DEFAULT_CONFIG = {
  receptionist: {
    name: 'receptionist',
    description: '接待员Agent - 用户与项目对接的唯一入口',
    model: 'cliproxy/mimo-v2.5',
    temperature: 0.7,
    maxTokens: 4096,
    systemPrompt: '你是一个专业的接待员Agent...',
  },
  inputProcessor: {
    maxInputLength: 10000,
    enableAutoCorrection: true,
    language: 'auto',
  },
  enableLogging: true,
  enableMetrics: true,
};
```

## API参考

### ReceptionistSystem

#### 方法

- `processRequest(message: string)` - 处理用户请求
- `getSystemStatus()` - 获取系统状态
- `getMetrics()` - 获取性能指标
- `reset()` - 重置系统
- `getReceptionist()` - 获取接待员Agent实例
- `getInputProcessor()` - 获取输入处理器实例
- `getTaskDispatcher()` - 获取任务分配器实例

### ReceptionistCLI

#### 方法

- `startInteractiveSession()` - 启动交互式会话
- `processSingleRequest(message: string)` - 处理单次请求
- `getSystemStatus()` - 获取系统状态

### MCPInterface

#### 方法

- `processRequest(params)` - 处理请求
- `getStatus()` - 获取状态
- `reset()` - 重置系统

## 持久化功能

系统支持数据持久化，可以将会话历史、任务状态、系统指标等数据保存到SQLite数据库中，重启后可恢复。

### 持久化配置

```typescript
import { initializeDatabase, createSessionStore, createTaskStore, createMetricsStore } from './receptionist/persistence';

// 初始化数据库
const db = await initializeDatabase({
  dbPath: './data/laowang.db',  // 数据库文件路径
  autoSave: true,                // 自动保存
  autoSaveIntervalMs: 5000,     // 自动保存间隔（毫秒）
});

// 创建存储管理器
const sessionStore = createSessionStore(db);
const taskStore = createTaskStore(db);
const metricsStore = createMetricsStore(db);
```

### 会话持久化

```typescript
// 创建会话
const session = sessionStore.createSession('session-123');

// 保存对话消息
sessionStore.saveMessage({
  sessionId: 'session-123',
  role: 'user',
  content: '帮我创建一个函数',
  createdAt: new Date().toISOString(),
});

// 获取对话历史
const history = sessionStore.getConversationHistory('session-123');

// 搜索消息
const results = sessionStore.searchMessages('函数');
```

### 任务持久化

```typescript
// 创建任务
const task = taskStore.createTask({
  taskId: 'task-456',
  agent: 'build',
  description: '创建用户认证函数',
  status: 'pending',
  priority: 'high',
});

// 更新任务状态
taskStore.updateTaskStatus('task-456', 'in_progress');
taskStore.updateTaskStatus('task-456', 'completed');

// 获取任务统计
const stats = taskStore.getTaskStats();
// { total: 10, pending: 2, inProgress: 1, completed: 5, failed: 1, cancelled: 1 }
```

### 指标持久化

```typescript
// 记录指标
metricsStore.recordMetric('request_duration', 150, { method: 'process' });
metricsStore.recordMetric('cpu_usage', 45.5);

// 获取指标统计
const stats = metricsStore.getMetricStats('request_duration');
// { count: 100, min: 50, max: 300, avg: 150, sum: 15000 }

// 记录健康检查
metricsStore.recordHealthCheck('database', 'healthy', { connections: 10 });

// 记录告警
metricsStore.recordAlert('high_cpu', 'warning', 'CPU使用率过高');

// 获取活跃告警
const activeAlerts = metricsStore.getActiveAlerts();
```

### 自动持久化

系统支持自动持久化，无需手动调用存储方法：

1. **会话自动持久化** - `ReceptionistAgent` 处理用户输入时自动保存对话历史
2. **任务自动持久化** - `TaskDispatcher` 分配和执行任务时自动保存任务状态
3. **指标自动持久化** - `RobustReceptionistSystem` 处理请求时自动保存系统指标

### 数据库管理

```typescript
import { closeDatabase } from './receptionist/persistence';

// 手动保存数据库
await db.save();

// 关闭数据库
await closeDatabase();
```

## 示例

### 示例1：代码创建

```typescript
const result = await system.processRequest('帮我创建一个用户认证函数，支持JWT token');

// 响应：
// {
//   message: '我已经理解了您的需求。我将把这个任务分配给build代理来处理。',
//   tasks: [{
//     agent: 'build',
//     task: '创建用户认证函数，支持JWT token',
//     priority: 'medium'
//   }],
//   suggestions: ['在创建代码时，请确保遵循项目的编码规范。']
// }
```

### 示例2：代码搜索

```typescript
const result = await system.processRequest('查找所有的API接口定义');

// 响应：
// {
//   message: '我已经理解了您的需求。我将把这个任务分配给explore代理来处理。',
//   tasks: [{
//     agent: 'explore',
//     task: '搜索所有的API接口定义',
//     priority: 'medium'
//   }],
//   suggestions: []
// }
```

### 示例3：复杂任务

```typescript
const result = await system.processRequest('我需要创建一个完整的用户管理系统，包括注册、登录、权限管理等功能');

// 响应：
// {
//   message: '我已经理解了您的需求。我将把这个任务分配给plan代理来处理。',
//   tasks: [{
//     agent: 'plan',
//     task: '规划用户管理系统，包括注册、登录、权限管理等功能',
//     priority: 'high'
//   }],
//   suggestions: ['这个任务比较复杂，建议分步骤处理。']
// }
```

## 测试

运行测试：

```bash
npx ts-node receptionist/test.ts
```

测试覆盖：
- 代码创建请求
- 代码修改请求
- 代码搜索请求
- 解释请求
- 规划请求
- 审查请求
- 复杂请求

## 性能指标

系统会自动收集以下指标：
- 总请求数
- 成功请求数
- 失败请求数
- 平均响应时间
- Agent负载

## 故障排除

### 常见问题

1. **Agent不存在错误**
   - 检查Agent名称是否正确
   - 确认Agent已在配置中注册

2. **任务分配失败**
   - 检查Agent负载是否已满
   - 确认任务描述是否清晰

3. **响应时间过长**
   - 检查网络连接
   - 确认模型服务是否正常

### 调试模式

启用详细日志：

```typescript
const system = createReceptionistSystem({
  enableLogging: true,
  enableMetrics: true,
});
```

## 扩展开发

### 添加新Agent

1. 在 `AGENT_CAPABILITIES` 中添加配置
2. 在 `AVAILABLE_AGENTS` 中添加信息
3. 更新意图识别规则

### 自定义输入处理

```typescript
const processor = createInputProcessor({
  maxInputLength: 5000,
  enableAutoCorrection: false,
  language: 'zh',
});
```

### 集成到现有系统

```typescript
// 1. 创建接待员系统
const receptionist = createReceptionistSystem();

// 2. 在现有系统中调用
async function handleUserInput(input: string) {
  const result = await receptionist.processRequest(input);
  
  // 处理结果
  if (result.response.tasks) {
    // 执行任务
    for (const task of result.response.tasks) {
      await executeTask(task);
    }
  }
  
  return result.response.message;
}
```

## 更新日志

### v1.1.0
- 新增数据持久化功能
- 支持会话历史持久化（SQLite）
- 支持任务状态持久化
- 支持系统指标持久化
- 支持健康检查数据持久化
- 支持告警数据持久化
- 使用sql.js作为数据库驱动（纯JavaScript，无需原生编译）

### v1.0.0
- 初始版本
- 支持基本的用户输入处理
- 支持智能任务分配
- 支持结果整合
- 支持CLI交互
- 支持MCP Server接口

## 许可证

MIT License