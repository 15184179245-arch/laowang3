/**
 * 系统指标持久化模块
 *
 * 负责保存和查询系统指标、健康检查、告警数据
 */
import type { DatabaseManager } from "./database";
export interface MetricData {
    id?: number | undefined;
    metricName: string;
    metricValue: number;
    labels?: Record<string, unknown> | undefined;
    recordedAt: string;
}
export interface HealthCheckData {
    id?: number | undefined;
    checkName: string;
    status: "healthy" | "degraded" | "unhealthy";
    details?: Record<string, unknown> | undefined;
    checkedAt: string;
}
export interface AlertData {
    id?: number | undefined;
    ruleName: string;
    level: "info" | "warning" | "error" | "critical";
    message: string;
    triggeredAt: string;
    resolvedAt?: string | undefined;
    metadata?: Record<string, unknown> | undefined;
}
/**
 * 指标存储管理器
 */
export declare class MetricsStore {
    private db;
    private logger;
    constructor(db: DatabaseManager);
    /**
     * 记录指标
     */
    recordMetric(name: string, value: number, labels?: Record<string, unknown>): void;
    /**
     * 获取指标历史
     */
    getMetricHistory(name: string, options?: {
        startTime?: string;
        endTime?: string;
        limit?: number;
    }): MetricData[];
    /**
     * 获取最新指标值
     */
    getLatestMetric(name: string): MetricData | null;
    /**
     * 获取指标统计
     */
    getMetricStats(name: string, startTime?: string, endTime?: string): {
        count: number;
        min: number;
        max: number;
        avg: number;
        sum: number;
    };
    /**
     * 清理旧指标数据
     */
    cleanupOldMetrics(olderThanDays?: number): number;
    /**
     * 记录健康检查
     */
    recordHealthCheck(checkName: string, status: "healthy" | "degraded" | "unhealthy", details?: Record<string, unknown>): void;
    /**
     * 获取健康检查历史
     */
    getHealthCheckHistory(checkName?: string, options?: {
        startTime?: string;
        endTime?: string;
        limit?: number;
    }): HealthCheckData[];
    /**
     * 获取最新健康状态
     */
    getLatestHealthStatus(checkName: string): HealthCheckData | null;
    /**
     * 清理旧健康检查数据
     */
    cleanupOldHealthChecks(olderThanDays?: number): number;
    /**
     * 记录告警
     */
    recordAlert(ruleName: string, level: "info" | "warning" | "error" | "critical", message: string, metadata?: Record<string, unknown>): void;
    /**
     * 解决告警
     */
    resolveAlert(alertId: number): void;
    /**
     * 获取活跃告警（未解决）
     */
    getActiveAlerts(): AlertData[];
    /**
     * 获取告警历史
     */
    getAlertHistory(options?: {
        startTime?: string;
        endTime?: string;
        level?: "info" | "warning" | "error" | "critical";
        limit?: number;
    }): AlertData[];
    /**
     * 获取告警统计
     */
    getAlertStats(): {
        total: number;
        active: number;
        resolved: number;
        byLevel: Record<string, number>;
    };
    /**
     * 清理旧告警数据
     */
    cleanupOldAlerts(olderThanDays?: number): number;
}
/**
 * 创建指标存储实例
 */
export declare function createMetricsStore(db: DatabaseManager): MetricsStore;
//# sourceMappingURL=metrics-store.d.ts.map