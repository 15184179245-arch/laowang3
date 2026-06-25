/**
 * 老王3.0 健康检查模块 — 类型定义与管理器
 *
 * 提供健康检查类型、聚合逻辑、超时控制和历史记录。
 * 内置检查器见 health-checkers.ts。
 */
import { z } from "zod";
import { SystemResourceChecker, UptimeChecker, VersionChecker } from "./health-checkers";
// ── 健康状态常量 ──────────────────────────────────────────────
export const HealthStatus = {
    HEALTHY: "healthy",
    DEGRADED: "degraded",
    UNHEALTHY: "unhealthy",
};
// ── Zod Schema (边界验证) ──────────────────────────────────────
export const HealthStatusSchema = z.enum(["healthy", "degraded", "unhealthy"]);
export const ResourceUsageSchema = z.object({
    cpuPercent: z.number().min(0).max(100),
    memoryPercent: z.number().min(0).max(100),
    memoryUsedMB: z.number().nonnegative(),
    memoryTotalMB: z.number().nonnegative(),
    diskPercent: z.number().min(0).max(100).optional(),
});
export const HealthCheckResultSchema = z.object({
    name: z.string(),
    status: HealthStatusSchema,
    message: z.string().optional(),
    duration: z.number().nonnegative(),
    timestamp: z.date(),
    metadata: z.record(z.unknown()).optional(),
});
export const SystemHealthSchema = z.object({
    status: HealthStatusSchema,
    version: z.string(),
    uptime: z.number().nonnegative(),
    checks: z.array(HealthCheckResultSchema),
    timestamp: z.date(),
    resourceUsage: ResourceUsageSchema.optional(),
});
// ── 默认配置 ──────────────────────────────────────────────────
const DEFAULT_CONFIG = {
    timeoutMs: 5000,
    maxHistorySize: 100,
    version: "1.0.0",
};
// ── 内部工具函数 ──────────────────────────────────────────────
const extractResourceUsage = (metadata) => {
    if (metadata === undefined) {
        return undefined;
    }
    // SAFETY: SystemResourceChecker always puts ResourceUsage under "resourceUsage" key
    const value = metadata.resourceUsage;
    if (value === undefined || value === null) {
        return undefined;
    }
    return value;
};
// ── 健康检查管理器 ────────────────────────────────────────────
/** 健康检查管理器 */
export class HealthCheckManager {
    config;
    checkers = new Map();
    history = [];
    constructor(config = {}) {
        this.config = { ...DEFAULT_CONFIG, ...config };
    }
    /** 添加健康检查器 */
    addChecker(checker) {
        this.checkers.set(checker.name, checker);
    }
    /** 移除健康检查器 */
    removeChecker(name) {
        return this.checkers.delete(name);
    }
    /** 获取所有检查器名称 */
    getCheckerNames() {
        return Array.from(this.checkers.keys());
    }
    /** 运行所有健康检查 */
    async runAll() {
        const checks = [];
        // 并行执行所有检查（带超时）
        const checkPromises = Array.from(this.checkers.values()).map((checker) => this.runWithTimeout(checker));
        const results = await Promise.allSettled(checkPromises);
        for (const result of results) {
            if (result.status === "fulfilled") {
                checks.push(result.value);
            }
            else {
                checks.push({
                    name: "unknown",
                    status: HealthStatus.UNHEALTHY,
                    message: `检查执行失败: ${String(result.reason)}`,
                    duration: 0,
                    timestamp: new Date(),
                });
            }
        }
        // 聚合健康状态
        const aggregatedStatus = this.aggregateStatus(checks);
        // 获取资源使用情况
        const resourceCheck = checks.find((c) => c.name === "system-resources");
        const resourceUsage = extractResourceUsage(resourceCheck?.metadata);
        const systemHealth = {
            status: aggregatedStatus,
            version: this.config.version,
            uptime: process.uptime(),
            checks,
            timestamp: new Date(),
            resourceUsage,
        };
        // 添加到历史记录
        this.addToHistory(systemHealth);
        return systemHealth;
    }
    /** 获取健康检查历史 */
    getHistory(limit) {
        if (limit === undefined) {
            return [...this.history];
        }
        return this.history.slice(-limit);
    }
    /** 清除历史记录 */
    clearHistory() {
        this.history.length = 0;
    }
    /** 获取管理器状态 */
    getStatus() {
        return {
            checkerCount: this.checkers.size,
            historySize: this.history.length,
            config: { ...this.config },
        };
    }
    // ── 内部方法 ──────────────────────────────────────────
    async runWithTimeout(checker) {
        const timeoutPromise = new Promise((resolve) => {
            setTimeout(() => {
                resolve({
                    name: checker.name,
                    status: HealthStatus.UNHEALTHY,
                    message: `检查超时 (${this.config.timeoutMs}ms)`,
                    duration: this.config.timeoutMs,
                    timestamp: new Date(),
                });
            }, this.config.timeoutMs);
        });
        return Promise.race([checker.check(), timeoutPromise]);
    }
    aggregateStatus(checks) {
        if (checks.length === 0) {
            return HealthStatus.HEALTHY;
        }
        const hasUnhealthy = checks.some((c) => c.status === HealthStatus.UNHEALTHY);
        if (hasUnhealthy) {
            return HealthStatus.UNHEALTHY;
        }
        const hasDegraded = checks.some((c) => c.status === HealthStatus.DEGRADED);
        if (hasDegraded) {
            return HealthStatus.DEGRADED;
        }
        return HealthStatus.HEALTHY;
    }
    addToHistory(systemHealth) {
        this.history.push(systemHealth);
        // 裁剪历史记录
        while (this.history.length > this.config.maxHistorySize) {
            this.history.shift();
        }
    }
}
// ── 工厂函数 ──────────────────────────────────────────────────
/** 创建健康检查管理器 */
export const createHealthCheckManager = (config) => new HealthCheckManager(config);
/** 创建带有默认检查器的健康检查管理器 */
export const createDefaultHealthCheckManager = (config) => {
    const manager = new HealthCheckManager(config);
    manager.addChecker(new SystemResourceChecker());
    manager.addChecker(new UptimeChecker());
    manager.addChecker(new VersionChecker(config?.version ?? DEFAULT_CONFIG.version));
    return manager;
};
export { ExternalServiceChecker, SystemResourceChecker, UptimeChecker, VersionChecker, } from "./health-checkers";
//# sourceMappingURL=health.js.map