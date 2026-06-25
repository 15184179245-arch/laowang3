/**
 * 任务持久化模块
 *
 * 负责保存和恢复任务状态
 */
import { createContextLogger } from "../logger";
/**
 * 任务存储管理器
 */
export class TaskStore {
    db;
    logger = createContextLogger({ agentName: "task-store" });
    constructor(db) {
        this.db = db;
    }
    /**
     * 创建新任务
     */
    createTask(task) {
        this.logger.info({ taskId: task.taskId, agent: task.agent }, "创建新任务");
        this.db.run(`INSERT INTO tasks (task_id, agent, description, status, priority, context, dependencies) VALUES (?, ?, ?, ?, ?, ?, ?)`, [
            task.taskId,
            task.agent,
            task.description,
            task.status,
            task.priority,
            JSON.stringify(task.context || {}),
            JSON.stringify(task.dependencies || []),
        ]);
        return this.getTask(task.taskId);
    }
    /**
     * 获取任务
     */
    getTask(taskId) {
        const results = this.db.query(`SELECT * FROM tasks WHERE task_id = ?`, [taskId]);
        if (results.length === 0)
            return null;
        const row = results[0];
        return {
            taskId: row.task_id,
            agent: row.agent,
            description: row.description,
            status: row.status,
            priority: row.priority,
            createdAt: row.created_at,
            startedAt: row.started_at || undefined,
            completedAt: row.completed_at || undefined,
            result: row.result ? JSON.parse(row.result) : undefined,
            error: row.error || undefined,
            context: JSON.parse(row.context || "{}"),
            dependencies: JSON.parse(row.dependencies || "[]"),
        };
    }
    /**
     * 更新任务状态
     */
    updateTaskStatus(taskId, status, error) {
        this.logger.debug({ taskId, status }, "更新任务状态");
        let sql;
        const params = [];
        switch (status) {
            case "in_progress":
                sql = `UPDATE tasks SET status = ?, started_at = datetime('now') WHERE task_id = ?`;
                params.push(status, taskId);
                break;
            case "completed":
            case "failed":
            case "cancelled":
                sql = `UPDATE tasks SET status = ?, completed_at = datetime('now')${error ? ", error = ?" : ""} WHERE task_id = ?`;
                params.push(status);
                if (error)
                    params.push(error);
                params.push(taskId);
                break;
            default:
                sql = `UPDATE tasks SET status = ? WHERE task_id = ?`;
                params.push(status, taskId);
        }
        this.db.run(sql, params);
    }
    /**
     * 更新任务结果
     */
    updateTaskResult(taskId, result) {
        this.logger.debug({ taskId }, "更新任务结果");
        this.db.run(`UPDATE tasks SET result = ? WHERE task_id = ?`, [JSON.stringify(result), taskId]);
    }
    /**
     * 保存任务执行结果
     */
    saveTaskResult(result) {
        this.db.run(`INSERT INTO task_results (task_id, agent, status, output, metadata, error) VALUES (?, ?, ?, ?, ?, ?)`, [
            result.taskId,
            result.agent,
            result.status,
            result.output ? JSON.stringify(result.output) : null,
            JSON.stringify(result.metadata || {}),
            result.error || null,
        ]);
    }
    /**
     * 获取任务执行结果
     */
    getTaskResults(taskId) {
        const results = this.db.query(`SELECT * FROM task_results WHERE task_id = ? ORDER BY created_at DESC`, [taskId]);
        return results.map((row) => ({
            id: row.id,
            taskId: row.task_id,
            agent: row.agent,
            status: row.status,
            output: row.output ? JSON.parse(row.output) : undefined,
            metadata: JSON.parse(row.metadata || "{}"),
            error: row.error || undefined,
            createdAt: row.created_at,
        }));
    }
    /**
     * 获取所有任务
     */
    getAllTasks(status) {
        let sql = `SELECT * FROM tasks`;
        const params = [];
        if (status) {
            sql += ` WHERE status = ?`;
            params.push(status);
        }
        sql += ` ORDER BY created_at DESC`;
        const results = this.db.query(sql, params);
        return results.map((row) => ({
            taskId: row.task_id,
            agent: row.agent,
            description: row.description,
            status: row.status,
            priority: row.priority,
            createdAt: row.created_at,
            startedAt: row.started_at || undefined,
            completedAt: row.completed_at || undefined,
            result: row.result ? JSON.parse(row.result) : undefined,
            error: row.error || undefined,
            context: JSON.parse(row.context || "{}"),
            dependencies: JSON.parse(row.dependencies || "[]"),
        }));
    }
    /**
     * 获取Agent的任务
     */
    getAgentTasks(agent, status) {
        let sql = `SELECT * FROM tasks WHERE agent = ?`;
        const params = [agent];
        if (status) {
            sql += ` AND status = ?`;
            params.push(status);
        }
        sql += ` ORDER BY created_at DESC`;
        const results = this.db.query(sql, params);
        return results.map((row) => ({
            taskId: row.task_id,
            agent: row.agent,
            description: row.description,
            status: row.status,
            priority: row.priority,
            createdAt: row.created_at,
            startedAt: row.started_at || undefined,
            completedAt: row.completed_at || undefined,
            result: row.result ? JSON.parse(row.result) : undefined,
            error: row.error || undefined,
            context: JSON.parse(row.context || "{}"),
            dependencies: JSON.parse(row.dependencies || "[]"),
        }));
    }
    /**
     * 获取待处理任务
     */
    getPendingTasks() {
        return this.getAllTasks("pending");
    }
    /**
     * 获取进行中的任务
     */
    getInProgressTasks() {
        return this.getAllTasks("in_progress");
    }
    /**
     * 删除任务
     */
    deleteTask(taskId) {
        this.logger.info({ taskId }, "删除任务");
        // 先删除关联的结果
        this.db.run(`DELETE FROM task_results WHERE task_id = ?`, [taskId]);
        // 再删除任务
        this.db.run(`DELETE FROM tasks WHERE task_id = ?`, [taskId]);
    }
    /**
     * 清理已完成任务
     */
    cleanupCompletedTasks(olderThanDays = 7) {
        this.logger.info({ olderThanDays }, "清理已完成任务");
        const results = this.db.query(`SELECT COUNT(*) as count FROM tasks WHERE status IN ('completed', 'failed', 'cancelled') AND completed_at < datetime('now', '-' || ? || ' days')`, [olderThanDays]);
        const count = results[0]?.count ?? 0;
        if (count > 0) {
            // 先删除关联的结果
            this.db.run(`DELETE FROM task_results WHERE task_id IN (SELECT task_id FROM tasks WHERE status IN ('completed', 'failed', 'cancelled') AND completed_at < datetime('now', '-' || ? || ' days'))`, [olderThanDays]);
            // 再删除任务
            this.db.run(`DELETE FROM tasks WHERE status IN ('completed', 'failed', 'cancelled') AND completed_at < datetime('now', '-' || ? || ' days')`, [olderThanDays]);
        }
        return count;
    }
    /**
     * 获取任务统计
     */
    getTaskStats() {
        const results = this.db.query(`SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled
      FROM tasks`);
        const row = results[0];
        return {
            total: row.total,
            pending: row.pending,
            inProgress: row.in_progress,
            completed: row.completed,
            failed: row.failed,
            cancelled: row.cancelled,
        };
    }
}
/**
 * 创建任务存储实例
 */
export function createTaskStore(db) {
    return new TaskStore(db);
}
//# sourceMappingURL=task-store.js.map