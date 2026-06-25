/**
 * 任务分配和结果整合模块
 *
 * 功能：
 * 1. 任务分配给合适的Agent
 * 2. 监控任务执行
 * 3. 整合多个Agent的结果
 * 4. 生成最终响应
 */
import { z } from "zod";
import { createContextLogger, createTimer, logPerformance } from "./logger";
// 任务状态枚举
const TaskStatusSchema = z.enum([
    "pending",
    "assigned",
    "in_progress",
    "completed",
    "failed",
    "cancelled",
]);
// 任务模式
const TaskSchema = z.object({
    id: z.string(),
    agent: z.string(),
    description: z.string(),
    status: TaskStatusSchema.default("pending"),
    priority: z.enum(["low", "medium", "high"]).default("medium"),
    createdAt: z.date().default(() => new Date()),
    startedAt: z.date().optional(),
    completedAt: z.date().optional(),
    result: z.unknown().optional(),
    error: z.string().optional(),
    context: z.record(z.unknown()).optional(),
    dependencies: z.array(z.string()).default([]),
});
// 任务执行结果模式
const TaskResultSchema = z.object({
    taskId: z.string(),
    agent: z.string(),
    status: TaskStatusSchema,
    output: z.unknown(),
    metadata: z
        .object({
        executionTime: z.number(),
        tokensUsed: z.number().optional(),
        model: z.string().optional(),
    })
        .optional(),
    error: z.string().optional(),
});
// 整合结果模式
const IntegratedResultSchema = z.object({
    summary: z.string(),
    details: z.array(z.object({
        agent: z.string(),
        contribution: z.string(),
        status: TaskStatusSchema,
    })),
    suggestions: z.array(z.string()).optional(),
    nextSteps: z.array(z.string()).optional(),
    confidence: z.number().min(0).max(1),
});
// Agent能力映射
const AGENT_CAPABILITIES = {
    build: {
        maxConcurrentTasks: 3,
        averageExecutionTime: 5000,
        specialties: ["code_generation", "code_modification", "refactoring"],
    },
    plan: {
        maxConcurrentTasks: 2,
        averageExecutionTime: 3000,
        specialties: ["task_decomposition", "planning", "architecture"],
    },
    explore: {
        maxConcurrentTasks: 5,
        averageExecutionTime: 2000,
        specialties: ["code_search", "file_exploration", "pattern_matching"],
    },
    general: {
        maxConcurrentTasks: 2,
        averageExecutionTime: 8000,
        specialties: ["research", "analysis", "multi_step_tasks"],
    },
    oracle: {
        maxConcurrentTasks: 4,
        averageExecutionTime: 1500,
        specialties: ["question_answering", "knowledge_query", "explanation"],
    },
    librarian: {
        maxConcurrentTasks: 3,
        averageExecutionTime: 2500,
        specialties: ["documentation", "knowledge_management", "reference"],
    },
    prometheus: {
        maxConcurrentTasks: 1,
        averageExecutionTime: 10000,
        specialties: ["advanced_planning", "task_orchestration", "workflow"],
    },
    metis: {
        maxConcurrentTasks: 2,
        averageExecutionTime: 6000,
        specialties: ["strategy", "analysis", "decision_support"],
    },
    momus: {
        maxConcurrentTasks: 3,
        averageExecutionTime: 4000,
        specialties: ["code_review", "feedback", "quality_assurance"],
    },
    atlas: {
        maxConcurrentTasks: 4,
        averageExecutionTime: 2000,
        specialties: ["navigation", "structure_analysis", "dependency_mapping"],
    },
    "sisyphus-junior": {
        maxConcurrentTasks: 3,
        averageExecutionTime: 7000,
        specialties: ["task_execution", "implementation", "testing"],
    },
};
/**
 * 任务分配器
 */
export class TaskDispatcher {
    tasks = new Map();
    taskQueue = [];
    agentLoad = new Map();
    abortControllers = new Map();
    cleanupTimer = null;
    logger;
    antiRepetition = null;
    constructor(antiRepetition) {
        this.logger = createContextLogger({
            agentName: "task-dispatcher",
        });
        for (const agent of Object.keys(AGENT_CAPABILITIES)) {
            this.agentLoad.set(agent, 0);
        }
        this.antiRepetition = antiRepetition || null;
        this.startAutoCleanup();
    }
    /**
     * 启动自动清理定时器
     */
    startAutoCleanup() {
        this.cleanupTimer = setInterval(() => {
            this.cleanupCompletedTasks();
        }, 60000); // 每分钟清理一次
    }
    /**
     * 停止自动清理定时器
     */
    stopAutoCleanup() {
        if (this.cleanupTimer) {
            clearInterval(this.cleanupTimer);
            this.cleanupTimer = null;
        }
    }
    /**
     * 分配任务给Agent
     */
    async dispatchTask(agent, description, priority = "medium", context) {
        const timer = createTimer("task-dispatcher.dispatchTask");
        const contextLogger = this.logger.child({ agent, priority });
        contextLogger.info({ description: description.substring(0, 100) }, "开始分配任务");
        if (!AGENT_CAPABILITIES[agent]) {
            contextLogger.error({ agent }, "Agent不存在");
            throw new Error(`Agent ${agent} 不存在`);
        }
        const currentLoad = this.agentLoad.get(agent) || 0;
        const maxConcurrent = AGENT_CAPABILITIES[agent].maxConcurrentTasks;
        if (currentLoad >= maxConcurrent) {
            contextLogger.warn({ agent, currentLoad, maxConcurrent }, "Agent已达到最大并发任务数");
            throw new Error(`Agent ${agent} 已达到最大并发任务数 ${maxConcurrent}`);
        }
        const taskId = this.generateTaskId();
        const task = {
            id: taskId,
            agent,
            description,
            status: "pending",
            priority,
            createdAt: new Date(),
            context,
            dependencies: [],
        };
        this.tasks.set(taskId, task);
        this.taskQueue.push(taskId);
        if (this.antiRepetition) {
            this.antiRepetition.onTaskDispatched(taskId);
        }
        const duration = timer.stop("任务分配完成");
        logPerformance(contextLogger, {
            operation: "task-dispatcher.dispatchTask",
            duration,
        });
        contextLogger.info({ taskId, agent, priority, currentLoad: currentLoad + 1 }, "任务已分配");
        return task;
    }
    /**
     * 执行任务
     */
    async executeTask(taskId) {
        const timer = createTimer("task-dispatcher.executeTask");
        const task = this.tasks.get(taskId);
        if (!task) {
            this.logger.error({ taskId }, "任务不存在");
            throw new Error(`任务 ${taskId} 不存在`);
        }
        const contextLogger = this.logger.child({
            taskId,
            agent: task.agent,
            priority: task.priority,
        });
        if (task.status === "completed" || task.status === "failed" || task.status === "cancelled") {
            contextLogger.warn({ status: task.status }, "任务已处于终态，无法重复执行");
            throw new Error(`任务 ${taskId} 已处于 ${task.status} 状态，无法重复执行`);
        }
        contextLogger.info("开始执行任务");
        task.status = "in_progress";
        task.startedAt = new Date();
        const currentLoad = this.agentLoad.get(task.agent) || 0;
        this.agentLoad.set(task.agent, currentLoad + 1);
        try {
            const result = await this.simulateTaskExecution(task);
            task.status = "completed";
            task.completedAt = new Date();
            task.result = result;
            this.abortControllers.delete(taskId);
            if (this.antiRepetition) {
                this.antiRepetition.onTaskCompleted(taskId);
            }
            const loadAfter = this.agentLoad.get(task.agent) || 0;
            this.agentLoad.set(task.agent, Math.max(0, loadAfter - 1));
            const duration = timer.stop("任务执行完成");
            logPerformance(contextLogger, {
                operation: "task-dispatcher.executeTask",
                duration,
            });
            contextLogger.info({ status: "completed", executionTime: duration }, "任务执行成功");
            return {
                taskId,
                agent: task.agent,
                status: "completed",
                output: result,
                metadata: {
                    executionTime: Date.now() - task.startedAt.getTime(),
                },
            };
        }
        catch (error) {
            task.status = "failed";
            task.error = error instanceof Error ? error.message : "未知错误";
            task.completedAt = new Date();
            this.abortControllers.delete(taskId);
            if (this.antiRepetition) {
                this.antiRepetition.onTaskFailed(taskId);
            }
            const loadAfter = this.agentLoad.get(task.agent) || 0;
            this.agentLoad.set(task.agent, Math.max(0, loadAfter - 1));
            const duration = timer.stop("任务执行失败");
            contextLogger.error({ error: task.error, executionTime: duration }, "任务执行失败");
            return {
                taskId,
                agent: task.agent,
                status: "failed",
                output: null,
                error: task.error,
            };
        }
    }
    /**
     * 模拟任务执行
     */
    async simulateTaskExecution(task) {
        const executionTime = AGENT_CAPABILITIES[task.agent]?.averageExecutionTime || 3000;
        const abortController = new AbortController();
        this.abortControllers.set(task.id, abortController);
        return new Promise((resolve, reject) => {
            const timeoutId = setTimeout(() => {
                resolve({
                    message: `任务 ${task.id} 已由 ${task.agent} 完成`,
                    agent: task.agent,
                    description: task.description,
                    timestamp: new Date().toISOString(),
                });
            }, Math.min(executionTime, 1000));
            abortController.signal.addEventListener("abort", () => {
                clearTimeout(timeoutId);
                reject(new Error("任务已被取消"));
            });
        });
    }
    /**
     * 取消任务
     */
    async cancelTask(taskId) {
        const task = this.tasks.get(taskId);
        if (!task) {
            this.logger.warn({ taskId }, "尝试取消不存在的任务");
            return false;
        }
        if (task.status === "completed" || task.status === "failed" || task.status === "cancelled") {
            this.logger.warn({ taskId, status: task.status }, "任务已处于终态，无法取消");
            return false;
        }
        const abortController = this.abortControllers.get(taskId);
        if (abortController) {
            abortController.abort();
            this.abortControllers.delete(taskId);
        }
        task.status = "cancelled";
        task.completedAt = new Date();
        const currentLoad = this.agentLoad.get(task.agent) || 0;
        this.agentLoad.set(task.agent, Math.max(0, currentLoad - 1));
        this.logger.info({ taskId, agent: task.agent }, "任务已取消");
        return true;
    }
    /**
     * 批量执行任务
     */
    async executeTasks(taskIds) {
        const results = [];
        // 按优先级排序
        const sortedTasks = taskIds
            .map((id) => this.tasks.get(id))
            .filter((task) => task !== undefined)
            .sort((a, b) => {
            const priorityOrder = { high: 3, medium: 2, low: 1 };
            return priorityOrder[b.priority] - priorityOrder[a.priority];
        });
        // 并行执行任务（受Agent并发限制）
        const executionPromises = sortedTasks.map((task) => this.executeTask(task.id));
        const taskResults = await Promise.allSettled(executionPromises);
        for (const result of taskResults) {
            if (result.status === "fulfilled") {
                results.push(result.value);
            }
            else {
                results.push({
                    taskId: "unknown",
                    agent: "unknown",
                    status: "failed",
                    output: null,
                    error: result.reason?.message || "任务执行失败",
                });
            }
        }
        return results;
    }
    /**
     * 整合多个任务结果
     */
    integrateResults(results) {
        const successfulResults = results.filter((r) => r.status === "completed");
        const failedResults = results.filter((r) => r.status === "failed");
        // 生成摘要
        const summary = this.generateSummary(successfulResults, failedResults);
        // 生成详细信息
        const details = results.map((result) => ({
            agent: result.agent,
            contribution: this.generateContribution(result),
            status: result.status,
        }));
        // 生成建议
        const suggestions = this.generateSuggestions(results);
        // 生成后续步骤
        const nextSteps = this.generateNextSteps(results);
        // 计算置信度
        const confidence = this.calculateConfidence(results);
        return {
            summary,
            details,
            suggestions,
            nextSteps,
            confidence,
        };
    }
    /**
     * 生成摘要
     */
    generateSummary(successful, failed) {
        if (successful.length === 0 && failed.length === 0) {
            return "没有任务需要处理。";
        }
        if (failed.length === 0) {
            return `所有 ${successful.length} 个任务已成功完成。`;
        }
        if (successful.length === 0) {
            return `所有 ${failed.length} 个任务执行失败。`;
        }
        return `${successful.length} 个任务成功完成，${failed.length} 个任务执行失败。`;
    }
    /**
     * 生成贡献描述
     */
    generateContribution(result) {
        if (result.status === "completed") {
            const output = result.output;
            const message = output && typeof output === 'object' && 'message' in output ? output['message'] : undefined;
            return `成功完成任务：${typeof message === 'string' ? message : "任务已完成"}`;
        }
        else {
            return `任务执行失败：${result.error || "未知错误"}`;
        }
    }
    /**
     * 生成建议
     */
    generateSuggestions(results) {
        const suggestions = [];
        const failedResults = results.filter((r) => r.status === "failed");
        if (failedResults.length > 0) {
            suggestions.push("建议检查失败任务的错误信息，并考虑重新执行。");
        }
        const highPriorityFailed = failedResults.filter((r) => {
            const task = this.tasks.get(r.taskId);
            return task?.priority === "high";
        });
        if (highPriorityFailed.length > 0) {
            suggestions.push("有高优先级任务失败，建议立即处理。");
        }
        return suggestions;
    }
    /**
     * 生成后续步骤
     */
    generateNextSteps(results) {
        const nextSteps = [];
        const successfulResults = results.filter((r) => r.status === "completed");
        if (successfulResults.length > 0) {
            nextSteps.push("审查已完成任务的结果。");
        }
        const failedResults = results.filter((r) => r.status === "failed");
        if (failedResults.length > 0) {
            nextSteps.push("分析失败原因并制定修复计划。");
        }
        return nextSteps;
    }
    /**
     * 计算置信度
     */
    calculateConfidence(results) {
        if (results.length === 0)
            return 0;
        const successfulCount = results.filter((r) => r.status === "completed").length;
        return successfulCount / results.length;
    }
    /**
     * 获取任务状态
     */
    getTaskStatus(taskId) {
        return this.tasks.get(taskId);
    }
    /**
     * 获取所有任务
     */
    getAllTasks() {
        return Array.from(this.tasks.values());
    }
    /**
     * 获取Agent负载
     */
    getAgentLoad() {
        const load = {};
        for (const [agent, count] of this.agentLoad.entries()) {
            load[agent] = count;
        }
        return load;
    }
    /**
     * 生成任务ID
     */
    generateTaskId() {
        return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    /**
     * 清理已完成任务
     */
    cleanupCompletedTasks() {
        let cleanedCount = 0;
        for (const [taskId, task] of this.tasks.entries()) {
            if (task.status === "completed" || task.status === "failed" || task.status === "cancelled") {
                this.tasks.delete(taskId);
                const queueIndex = this.taskQueue.indexOf(taskId);
                if (queueIndex > -1) {
                    this.taskQueue.splice(queueIndex, 1);
                }
                this.abortControllers.delete(taskId);
                cleanedCount++;
            }
        }
        if (cleanedCount > 0) {
            this.logger.info({ cleanedCount }, "已清理已完成任务");
        }
        return cleanedCount;
    }
    /**
     * 重置调度器
     */
    reset() {
        this.logger.info("重置任务调度器");
        for (const [taskId, abortController] of this.abortControllers.entries()) {
            abortController.abort();
        }
        this.abortControllers.clear();
        this.tasks.clear();
        this.taskQueue = [];
        for (const agent of Object.keys(AGENT_CAPABILITIES)) {
            this.agentLoad.set(agent, 0);
        }
    }
    /**
     * 优雅关闭
     */
    async shutdown() {
        this.logger.info("开始优雅关闭任务调度器");
        this.stopAutoCleanup();
        for (const [taskId, abortController] of this.abortControllers.entries()) {
            abortController.abort();
        }
        this.abortControllers.clear();
        for (const [taskId, task] of this.tasks.entries()) {
            if (task.status === "in_progress" || task.status === "pending") {
                task.status = "cancelled";
                task.completedAt = new Date();
            }
        }
        this.agentLoad.clear();
        for (const agent of Object.keys(AGENT_CAPABILITIES)) {
            this.agentLoad.set(agent, 0);
        }
        this.logger.info("任务调度器已关闭");
    }
}
/**
 * 结果整合器
 */
export class ResultIntegrator {
    /**
     * 整合多个Agent的结果
     */
    static integrate(agentResults) {
        const successful = agentResults.filter((r) => r.status === "success");
        const failed = agentResults.filter((r) => r.status === "error");
        // 生成摘要
        const summary = ResultIntegrator.generateSummary(successful.length, failed.length);
        // 生成详细信息
        const details = agentResults.map((result) => ({
            agent: result.agent,
            contribution: ResultIntegrator.generateContribution(result),
            status: result.status === "success" ? "completed" : "failed",
        }));
        // 生成建议
        const suggestions = ResultIntegrator.generateSuggestions(agentResults);
        // 生成后续步骤
        const nextSteps = ResultIntegrator.generateNextSteps(agentResults);
        // 计算置信度
        const confidence = successful.length / agentResults.length;
        return {
            summary,
            details,
            suggestions,
            nextSteps,
            confidence,
        };
    }
    /**
     * 生成摘要
     */
    static generateSummary(successCount, failCount) {
        if (successCount === 0 && failCount === 0) {
            return "没有任务需要处理。";
        }
        if (failCount === 0) {
            return `所有 ${successCount} 个任务已成功完成。`;
        }
        if (successCount === 0) {
            return `所有 ${failCount} 个任务执行失败。`;
        }
        return `${successCount} 个任务成功完成，${failCount} 个任务执行失败。`;
    }
    /**
     * 生成贡献描述
     */
    static generateContribution(result) {
        if (result.status === "success") {
            const res = result.result;
            return `成功完成任务：${res?.['message'] || "任务已完成"}`;
        }
        else {
            const res = result.result;
            return `任务执行失败：${res?.['error'] || "未知错误"}`;
        }
    }
    /**
     * 生成建议
     */
    static generateSuggestions(results) {
        const suggestions = [];
        const failedResults = results.filter((r) => r.status === "error");
        if (failedResults.length > 0) {
            suggestions.push("建议检查失败任务的错误信息，并考虑重新执行。");
        }
        return suggestions;
    }
    /**
     * 生成后续步骤
     */
    static generateNextSteps(results) {
        const nextSteps = [];
        const successfulResults = results.filter((r) => r.status === "success");
        if (successfulResults.length > 0) {
            nextSteps.push("审查已完成任务的结果。");
        }
        const failedResults = results.filter((r) => r.status === "error");
        if (failedResults.length > 0) {
            nextSteps.push("分析失败原因并制定修复计划。");
        }
        return nextSteps;
    }
}
/**
 * 创建任务分配器实例
 */
export function createTaskDispatcher(antiRepetition) {
    return new TaskDispatcher(antiRepetition);
}
export { TaskStatusSchema, TaskSchema, TaskResultSchema, IntegratedResultSchema, AGENT_CAPABILITIES, };
//# sourceMappingURL=task-dispatcher.js.map