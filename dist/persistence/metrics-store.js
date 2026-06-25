/**
 * 系统指标持久化模块
 *
 * 负责保存和查询系统指标、健康检查、告警数据
 */
import { createContextLogger } from "../logger";
/**
 * 指标存储管理器
 */
export class MetricsStore {
    db;
    logger = createContextLogger({ agentName: "metrics-store" });
    constructor(db) {
        this.db = db;
    }
    // ── 指标操作 ──────────────────────────────────────────
    /**
     * 记录指标
     */
    recordMetric(name, value, labels = {}) {
        this.db.run(`INSERT INTO system_metrics (metric_name, metric_value, labels) VALUES (?, ?, ?)`, [name, value, JSON.stringify(labels)]);
    }
    /**
     * 获取指标历史
     */
    getMetricHistory(name, options) {
        let sql = `SELECT * FROM system_metrics WHERE metric_name = ?`;
        const params = [name];
        if (options?.startTime) {
            sql += ` AND recorded_at >= ?`;
            params.push(options.startTime);
        }
        if (options?.endTime) {
            sql += ` AND recorded_at <= ?`;
            params.push(options.endTime);
        }
        sql += ` ORDER BY recorded_at DESC`;
        if (options?.limit) {
            sql += ` LIMIT ?`;
            params.push(options.limit);
        }
        const results = this.db.query(sql, params);
        return results.map((row) => ({
            id: row.id,
            metricName: row.metric_name,
            metricValue: row.metric_value,
            labels: JSON.parse(row.labels || "{}"),
            recordedAt: row.recorded_at,
        }));
    }
    /**
     * 获取最新指标值
     */
    getLatestMetric(name) {
        const results = this.db.query(`SELECT * FROM system_metrics WHERE metric_name = ? ORDER BY recorded_at DESC LIMIT 1`, [name]);
        if (results.length === 0)
            return null;
        const row = results[0];
        return {
            id: row.id,
            metricName: row.metric_name,
            metricValue: row.metric_value,
            labels: JSON.parse(row.labels || "{}"),
            recordedAt: row.recorded_at,
        };
    }
    /**
     * 获取指标统计
     */
    getMetricStats(name, startTime, endTime) {
        let sql = `SELECT 
      COUNT(*) as count,
      MIN(metric_value) as min,
      MAX(metric_value) as max,
      AVG(metric_value) as avg,
      SUM(metric_value) as sum
    FROM system_metrics WHERE metric_name = ?`;
        const params = [name];
        if (startTime) {
            sql += ` AND recorded_at >= ?`;
            params.push(startTime);
        }
        if (endTime) {
            sql += ` AND recorded_at <= ?`;
            params.push(endTime);
        }
        const results = this.db.query(sql, params);
        const row = results[0];
        return {
            count: row.count,
            min: row.min,
            max: row.max,
            avg: row.avg,
            sum: row.sum,
        };
    }
    /**
     * 清理旧指标数据
     */
    cleanupOldMetrics(olderThanDays = 30) {
        this.logger.info({ olderThanDays }, "清理旧指标数据");
        const results = this.db.query(`SELECT COUNT(*) as count FROM system_metrics WHERE recorded_at < datetime('now', '-' || ? || ' days')`, [olderThanDays]);
        const count = results[0]?.count ?? 0;
        if (count > 0) {
            this.db.run(`DELETE FROM system_metrics WHERE recorded_at < datetime('now', '-' || ? || ' days')`, [olderThanDays]);
        }
        return count;
    }
    // ── 健康检查操作 ──────────────────────────────────────
    /**
     * 记录健康检查
     */
    recordHealthCheck(checkName, status, details = {}) {
        this.db.run(`INSERT INTO health_checks (check_name, status, details) VALUES (?, ?, ?)`, [checkName, status, JSON.stringify(details)]);
    }
    /**
     * 获取健康检查历史
     */
    getHealthCheckHistory(checkName, options) {
        let sql = `SELECT * FROM health_checks`;
        const params = [];
        if (checkName) {
            sql += ` WHERE check_name = ?`;
            params.push(checkName);
        }
        if (options?.startTime) {
            sql += checkName ? ` AND` : ` WHERE`;
            sql += ` checked_at >= ?`;
            params.push(options.startTime);
        }
        if (options?.endTime) {
            sql += checkName || options?.startTime ? ` AND` : ` WHERE`;
            sql += ` checked_at <= ?`;
            params.push(options.endTime);
        }
        sql += ` ORDER BY checked_at DESC`;
        if (options?.limit) {
            sql += ` LIMIT ?`;
            params.push(options.limit);
        }
        const results = this.db.query(sql, params);
        return results.map((row) => ({
            id: row.id,
            checkName: row.check_name,
            status: row.status,
            details: JSON.parse(row.details || "{}"),
            checkedAt: row.checked_at,
        }));
    }
    /**
     * 获取最新健康状态
     */
    getLatestHealthStatus(checkName) {
        const results = this.db.query(`SELECT * FROM health_checks WHERE check_name = ? ORDER BY checked_at DESC LIMIT 1`, [checkName]);
        if (results.length === 0)
            return null;
        const row = results[0];
        return {
            id: row.id,
            checkName: row.check_name,
            status: row.status,
            details: JSON.parse(row.details || "{}"),
            checkedAt: row.checked_at,
        };
    }
    /**
     * 清理旧健康检查数据
     */
    cleanupOldHealthChecks(olderThanDays = 7) {
        this.logger.info({ olderThanDays }, "清理旧健康检查数据");
        const results = this.db.query(`SELECT COUNT(*) as count FROM health_checks WHERE checked_at < datetime('now', '-' || ? || ' days')`, [olderThanDays]);
        const count = results[0]?.count ?? 0;
        if (count > 0) {
            this.db.run(`DELETE FROM health_checks WHERE checked_at < datetime('now', '-' || ? || ' days')`, [olderThanDays]);
        }
        return count;
    }
    // ── 告警操作 ──────────────────────────────────────────
    /**
     * 记录告警
     */
    recordAlert(ruleName, level, message, metadata = {}) {
        this.logger.warn({ ruleName, level, message }, "记录告警");
        this.db.run(`INSERT INTO alerts (rule_name, level, message, metadata) VALUES (?, ?, ?, ?)`, [ruleName, level, message, JSON.stringify(metadata)]);
    }
    /**
     * 解决告警
     */
    resolveAlert(alertId) {
        this.logger.info({ alertId }, "解决告警");
        this.db.run(`UPDATE alerts SET resolved_at = datetime('now') WHERE id = ?`, [alertId]);
    }
    /**
     * 获取活跃告警（未解决）
     */
    getActiveAlerts() {
        const results = this.db.query(`SELECT * FROM alerts WHERE resolved_at IS NULL ORDER BY triggered_at DESC`);
        return results.map((row) => ({
            id: row.id,
            ruleName: row.rule_name,
            level: row.level,
            message: row.message,
            triggeredAt: row.triggered_at,
            resolvedAt: row.resolved_at || undefined,
            metadata: JSON.parse(row.metadata || "{}"),
        }));
    }
    /**
     * 获取告警历史
     */
    getAlertHistory(options) {
        let sql = `SELECT * FROM alerts`;
        const params = [];
        const conditions = [];
        if (options?.startTime) {
            conditions.push(`triggered_at >= ?`);
            params.push(options.startTime);
        }
        if (options?.endTime) {
            conditions.push(`triggered_at <= ?`);
            params.push(options.endTime);
        }
        if (options?.level) {
            conditions.push(`level = ?`);
            params.push(options.level);
        }
        if (conditions.length > 0) {
            sql += ` WHERE ${conditions.join(" AND ")}`;
        }
        sql += ` ORDER BY triggered_at DESC`;
        if (options?.limit) {
            sql += ` LIMIT ?`;
            params.push(options.limit);
        }
        const results = this.db.query(sql, params);
        return results.map((row) => ({
            id: row.id,
            ruleName: row.rule_name,
            level: row.level,
            message: row.message,
            triggeredAt: row.triggered_at,
            resolvedAt: row.resolved_at || undefined,
            metadata: JSON.parse(row.metadata || "{}"),
        }));
    }
    /**
     * 获取告警统计
     */
    getAlertStats() {
        const totalResults = this.db.query(`SELECT COUNT(*) as total FROM alerts`);
        const activeResults = this.db.query(`SELECT COUNT(*) as active FROM alerts WHERE resolved_at IS NULL`);
        const levelResults = this.db.query(`SELECT level, COUNT(*) as count FROM alerts GROUP BY level`);
        const byLevel = {};
        for (const row of levelResults) {
            byLevel[row.level] = row.count;
        }
        return {
            total: totalResults[0]?.total ?? 0,
            active: activeResults[0]?.active ?? 0,
            resolved: (totalResults[0]?.total ?? 0) - (activeResults[0]?.active ?? 0),
            byLevel,
        };
    }
    /**
     * 清理旧告警数据
     */
    cleanupOldAlerts(olderThanDays = 90) {
        this.logger.info({ olderThanDays }, "清理旧告警数据");
        const results = this.db.query(`SELECT COUNT(*) as count FROM alerts WHERE triggered_at < datetime('now', '-' || ? || ' days')`, [olderThanDays]);
        const count = results[0]?.count ?? 0;
        if (count > 0) {
            this.db.run(`DELETE FROM alerts WHERE triggered_at < datetime('now', '-' || ? || ' days')`, [olderThanDays]);
        }
        return count;
    }
}
/**
 * 创建指标存储实例
 */
export function createMetricsStore(db) {
    return new MetricsStore(db);
}
//# sourceMappingURL=metrics-store.js.map