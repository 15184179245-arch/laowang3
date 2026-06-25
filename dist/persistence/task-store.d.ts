/**
 * 任务持久化模块
 *
 * 负责保存和恢复任务状态
 */
import type { DatabaseManager } from "./database";
export type TaskStatus = "pending" | "assigned" | "in_progress" | "completed" | "failed" | "cancelled";
export type TaskPriority = "low" | "medium" | "high";
export interface TaskData {
    taskId: string;
    agent: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    createdAt: string;
    startedAt?: string | undefined;
    completedAt?: string | undefined;
    result?: unknown;
    error?: string | undefined;
    context?: Record<string, unknown> | undefined;
    dependencies?: string[] | undefined;
}
export interface TaskResultData {
    id?: number | undefined;
    taskId: string;
    agent: string;
    status: TaskStatus;
    output?: unknown;
    metadata?: {
        executionTime?: number;
        tokensUsed?: number;
        model?: string;
    } | undefined;
    error?: string | undefined;
    createdAt: string;
}
/**
 * 任务存储管理器
 */
export declare class TaskStore {
    private db;
    private logger;
    constructor(db: DatabaseManager);
    /**
     * 创建新任务
     */
    createTask(task: Omit<TaskData, "createdAt">): TaskData;
    /**
     * 获取任务
     */
    getTask(taskId: string): TaskData | null;
    /**
     * 更新任务状态
     */
    updateTaskStatus(taskId: string, status: TaskStatus, error?: string): void;
    /**
     * 更新任务结果
     */
    updateTaskResult(taskId: string, result: unknown): void;
    /**
     * 保存任务执行结果
     */
    saveTaskResult(result: TaskResultData): void;
    /**
     * 获取任务执行结果
     */
    getTaskResults(taskId: string): TaskResultData[];
    /**
     * 获取所有任务
     */
    getAllTasks(status?: TaskStatus): TaskData[];
    /**
     * 获取Agent的任务
     */
    getAgentTasks(agent: string, status?: TaskStatus): TaskData[];
    /**
     * 获取待处理任务
     */
    getPendingTasks(): TaskData[];
    /**
     * 获取进行中的任务
     */
    getInProgressTasks(): TaskData[];
    /**
     * 删除任务
     */
    deleteTask(taskId: string): void;
    /**
     * 清理已完成任务
     */
    cleanupCompletedTasks(olderThanDays?: number): number;
    /**
     * 获取任务统计
     */
    getTaskStats(): {
        total: number;
        pending: number;
        inProgress: number;
        completed: number;
        failed: number;
        cancelled: number;
    };
}
/**
 * 创建任务存储实例
 */
export declare function createTaskStore(db: DatabaseManager): TaskStore;
//# sourceMappingURL=task-store.d.ts.map