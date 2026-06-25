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
import type { AntiRepetitionOrchestrator } from "./anti-repetition";
declare const TaskStatusSchema: z.ZodEnum<["pending", "assigned", "in_progress", "completed", "failed", "cancelled"]>;
type TaskStatus = z.infer<typeof TaskStatusSchema>;
declare const TaskSchema: z.ZodObject<{
    id: z.ZodString;
    agent: z.ZodString;
    description: z.ZodString;
    status: z.ZodDefault<z.ZodEnum<["pending", "assigned", "in_progress", "completed", "failed", "cancelled"]>>;
    priority: z.ZodDefault<z.ZodEnum<["low", "medium", "high"]>>;
    createdAt: z.ZodDefault<z.ZodDate>;
    startedAt: z.ZodOptional<z.ZodDate>;
    completedAt: z.ZodOptional<z.ZodDate>;
    result: z.ZodOptional<z.ZodUnknown>;
    error: z.ZodOptional<z.ZodString>;
    context: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    dependencies: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
}, "strip", z.ZodTypeAny, {
    description: string;
    status: "pending" | "assigned" | "in_progress" | "completed" | "failed" | "cancelled";
    id: string;
    agent: string;
    priority: "low" | "medium" | "high";
    createdAt: Date;
    dependencies: string[];
    error?: string | undefined;
    context?: Record<string, unknown> | undefined;
    startedAt?: Date | undefined;
    completedAt?: Date | undefined;
    result?: unknown;
}, {
    description: string;
    id: string;
    agent: string;
    error?: string | undefined;
    status?: "pending" | "assigned" | "in_progress" | "completed" | "failed" | "cancelled" | undefined;
    context?: Record<string, unknown> | undefined;
    priority?: "low" | "medium" | "high" | undefined;
    createdAt?: Date | undefined;
    startedAt?: Date | undefined;
    completedAt?: Date | undefined;
    result?: unknown;
    dependencies?: string[] | undefined;
}>;
type Task = z.infer<typeof TaskSchema>;
declare const TaskResultSchema: z.ZodObject<{
    taskId: z.ZodString;
    agent: z.ZodString;
    status: z.ZodEnum<["pending", "assigned", "in_progress", "completed", "failed", "cancelled"]>;
    output: z.ZodUnknown;
    metadata: z.ZodOptional<z.ZodObject<{
        executionTime: z.ZodNumber;
        tokensUsed: z.ZodOptional<z.ZodNumber>;
        model: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        executionTime: number;
        tokensUsed?: number | undefined;
        model?: string | undefined;
    }, {
        executionTime: number;
        tokensUsed?: number | undefined;
        model?: string | undefined;
    }>>;
    error: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    taskId: string;
    status: "pending" | "assigned" | "in_progress" | "completed" | "failed" | "cancelled";
    agent: string;
    error?: string | undefined;
    output?: unknown;
    metadata?: {
        executionTime: number;
        tokensUsed?: number | undefined;
        model?: string | undefined;
    } | undefined;
}, {
    taskId: string;
    status: "pending" | "assigned" | "in_progress" | "completed" | "failed" | "cancelled";
    agent: string;
    error?: string | undefined;
    output?: unknown;
    metadata?: {
        executionTime: number;
        tokensUsed?: number | undefined;
        model?: string | undefined;
    } | undefined;
}>;
type TaskResult = z.infer<typeof TaskResultSchema>;
declare const IntegratedResultSchema: z.ZodObject<{
    summary: z.ZodString;
    details: z.ZodArray<z.ZodObject<{
        agent: z.ZodString;
        contribution: z.ZodString;
        status: z.ZodEnum<["pending", "assigned", "in_progress", "completed", "failed", "cancelled"]>;
    }, "strip", z.ZodTypeAny, {
        status: "pending" | "assigned" | "in_progress" | "completed" | "failed" | "cancelled";
        agent: string;
        contribution: string;
    }, {
        status: "pending" | "assigned" | "in_progress" | "completed" | "failed" | "cancelled";
        agent: string;
        contribution: string;
    }>, "many">;
    suggestions: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    nextSteps: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    confidence: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    summary: string;
    details: {
        status: "pending" | "assigned" | "in_progress" | "completed" | "failed" | "cancelled";
        agent: string;
        contribution: string;
    }[];
    confidence: number;
    suggestions?: string[] | undefined;
    nextSteps?: string[] | undefined;
}, {
    summary: string;
    details: {
        status: "pending" | "assigned" | "in_progress" | "completed" | "failed" | "cancelled";
        agent: string;
        contribution: string;
    }[];
    confidence: number;
    suggestions?: string[] | undefined;
    nextSteps?: string[] | undefined;
}>;
type IntegratedResult = z.infer<typeof IntegratedResultSchema>;
declare const AGENT_CAPABILITIES: Record<string, {
    maxConcurrentTasks: number;
    averageExecutionTime: number;
    specialties: string[];
}>;
/**
 * 任务分配器
 */
export declare class TaskDispatcher {
    private tasks;
    private taskQueue;
    private agentLoad;
    private abortControllers;
    private cleanupTimer;
    private readonly logger;
    private antiRepetition;
    constructor(antiRepetition?: AntiRepetitionOrchestrator);
    /**
     * 启动自动清理定时器
     */
    private startAutoCleanup;
    /**
     * 停止自动清理定时器
     */
    private stopAutoCleanup;
    /**
     * 分配任务给Agent
     */
    dispatchTask(agent: string, description: string, priority?: "low" | "medium" | "high", context?: Record<string, unknown>): Promise<Task>;
    /**
     * 执行任务
     */
    executeTask(taskId: string): Promise<TaskResult>;
    /**
     * 模拟任务执行
     */
    private simulateTaskExecution;
    /**
     * 取消任务
     */
    cancelTask(taskId: string): Promise<boolean>;
    /**
     * 批量执行任务
     */
    executeTasks(taskIds: string[]): Promise<TaskResult[]>;
    /**
     * 整合多个任务结果
     */
    integrateResults(results: TaskResult[]): IntegratedResult;
    /**
     * 生成摘要
     */
    private generateSummary;
    /**
     * 生成贡献描述
     */
    private generateContribution;
    /**
     * 生成建议
     */
    private generateSuggestions;
    /**
     * 生成后续步骤
     */
    private generateNextSteps;
    /**
     * 计算置信度
     */
    private calculateConfidence;
    /**
     * 获取任务状态
     */
    getTaskStatus(taskId: string): Task | undefined;
    /**
     * 获取所有任务
     */
    getAllTasks(): Task[];
    /**
     * 获取Agent负载
     */
    getAgentLoad(): Record<string, number>;
    /**
     * 生成任务ID
     */
    private generateTaskId;
    /**
     * 清理已完成任务
     */
    cleanupCompletedTasks(): number;
    /**
     * 重置调度器
     */
    reset(): void;
    /**
     * 优雅关闭
     */
    shutdown(): Promise<void>;
}
/**
 * 结果整合器
 */
export declare class ResultIntegrator {
    /**
     * 整合多个Agent的结果
     */
    static integrate(agentResults: Array<{
        agent: string;
        result: unknown;
        status: "success" | "error";
        executionTime: number;
    }>): IntegratedResult;
    /**
     * 生成摘要
     */
    private static generateSummary;
    /**
     * 生成贡献描述
     */
    private static generateContribution;
    /**
     * 生成建议
     */
    private static generateSuggestions;
    /**
     * 生成后续步骤
     */
    private static generateNextSteps;
}
/**
 * 创建任务分配器实例
 */
export declare function createTaskDispatcher(antiRepetition?: AntiRepetitionOrchestrator): TaskDispatcher;
export { TaskStatusSchema, TaskSchema, TaskResultSchema, IntegratedResultSchema, AGENT_CAPABILITIES, };
export type { TaskStatus, Task, TaskResult, IntegratedResult };
//# sourceMappingURL=task-dispatcher.d.ts.map