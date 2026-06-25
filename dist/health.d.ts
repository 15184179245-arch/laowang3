/**
 * 老王3.0 健康检查模块 — 类型定义与管理器
 *
 * 提供健康检查类型、聚合逻辑、超时控制和历史记录。
 * 内置检查器见 health-checkers.ts。
 */
import { z } from "zod";
import type { HealthChecker } from "./health-checkers";
export declare const HealthStatus: {
    readonly HEALTHY: "healthy";
    readonly DEGRADED: "degraded";
    readonly UNHEALTHY: "unhealthy";
};
export type HealthStatus = (typeof HealthStatus)[keyof typeof HealthStatus];
export declare const HealthStatusSchema: z.ZodEnum<["healthy", "degraded", "unhealthy"]>;
export declare const ResourceUsageSchema: z.ZodObject<{
    cpuPercent: z.ZodNumber;
    memoryPercent: z.ZodNumber;
    memoryUsedMB: z.ZodNumber;
    memoryTotalMB: z.ZodNumber;
    diskPercent: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    cpuPercent: number;
    memoryPercent: number;
    memoryUsedMB: number;
    memoryTotalMB: number;
    diskPercent?: number | undefined;
}, {
    cpuPercent: number;
    memoryPercent: number;
    memoryUsedMB: number;
    memoryTotalMB: number;
    diskPercent?: number | undefined;
}>;
export declare const HealthCheckResultSchema: z.ZodObject<{
    name: z.ZodString;
    status: z.ZodEnum<["healthy", "degraded", "unhealthy"]>;
    message: z.ZodOptional<z.ZodString>;
    duration: z.ZodNumber;
    timestamp: z.ZodDate;
    metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, "strip", z.ZodTypeAny, {
    status: "healthy" | "degraded" | "unhealthy";
    timestamp: Date;
    name: string;
    duration: number;
    message?: string | undefined;
    metadata?: Record<string, unknown> | undefined;
}, {
    status: "healthy" | "degraded" | "unhealthy";
    timestamp: Date;
    name: string;
    duration: number;
    message?: string | undefined;
    metadata?: Record<string, unknown> | undefined;
}>;
export declare const SystemHealthSchema: z.ZodObject<{
    status: z.ZodEnum<["healthy", "degraded", "unhealthy"]>;
    version: z.ZodString;
    uptime: z.ZodNumber;
    checks: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        status: z.ZodEnum<["healthy", "degraded", "unhealthy"]>;
        message: z.ZodOptional<z.ZodString>;
        duration: z.ZodNumber;
        timestamp: z.ZodDate;
        metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, "strip", z.ZodTypeAny, {
        status: "healthy" | "degraded" | "unhealthy";
        timestamp: Date;
        name: string;
        duration: number;
        message?: string | undefined;
        metadata?: Record<string, unknown> | undefined;
    }, {
        status: "healthy" | "degraded" | "unhealthy";
        timestamp: Date;
        name: string;
        duration: number;
        message?: string | undefined;
        metadata?: Record<string, unknown> | undefined;
    }>, "many">;
    timestamp: z.ZodDate;
    resourceUsage: z.ZodOptional<z.ZodObject<{
        cpuPercent: z.ZodNumber;
        memoryPercent: z.ZodNumber;
        memoryUsedMB: z.ZodNumber;
        memoryTotalMB: z.ZodNumber;
        diskPercent: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        cpuPercent: number;
        memoryPercent: number;
        memoryUsedMB: number;
        memoryTotalMB: number;
        diskPercent?: number | undefined;
    }, {
        cpuPercent: number;
        memoryPercent: number;
        memoryUsedMB: number;
        memoryTotalMB: number;
        diskPercent?: number | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    status: "healthy" | "degraded" | "unhealthy";
    timestamp: Date;
    uptime: number;
    version: string;
    checks: {
        status: "healthy" | "degraded" | "unhealthy";
        timestamp: Date;
        name: string;
        duration: number;
        message?: string | undefined;
        metadata?: Record<string, unknown> | undefined;
    }[];
    resourceUsage?: {
        cpuPercent: number;
        memoryPercent: number;
        memoryUsedMB: number;
        memoryTotalMB: number;
        diskPercent?: number | undefined;
    } | undefined;
}, {
    status: "healthy" | "degraded" | "unhealthy";
    timestamp: Date;
    uptime: number;
    version: string;
    checks: {
        status: "healthy" | "degraded" | "unhealthy";
        timestamp: Date;
        name: string;
        duration: number;
        message?: string | undefined;
        metadata?: Record<string, unknown> | undefined;
    }[];
    resourceUsage?: {
        cpuPercent: number;
        memoryPercent: number;
        memoryUsedMB: number;
        memoryTotalMB: number;
        diskPercent?: number | undefined;
    } | undefined;
}>;
/** 资源使用情况 */
export interface ResourceUsage {
    readonly cpuPercent: number;
    readonly memoryPercent: number;
    readonly memoryUsedMB: number;
    readonly memoryTotalMB: number;
    readonly diskPercent?: number | undefined;
}
/** 单项健康检查结果 */
export interface HealthCheckResult {
    readonly name: string;
    readonly status: HealthStatus;
    readonly message?: string | undefined;
    readonly duration: number;
    readonly timestamp: Date;
    readonly metadata?: Readonly<Record<string, unknown>> | undefined;
}
/** 系统整体健康状态 */
export interface SystemHealth {
    readonly status: HealthStatus;
    readonly version: string;
    readonly uptime: number;
    readonly checks: ReadonlyArray<HealthCheckResult>;
    readonly timestamp: Date;
    readonly resourceUsage?: ResourceUsage | undefined;
}
/** 健康检查管理器配置 */
export interface HealthCheckConfig {
    readonly timeoutMs: number;
    readonly maxHistorySize: number;
    readonly version: string;
}
/** 健康检查管理器 */
export declare class HealthCheckManager {
    private readonly config;
    private readonly checkers;
    private readonly history;
    constructor(config?: Partial<HealthCheckConfig>);
    /** 添加健康检查器 */
    addChecker(checker: HealthChecker): void;
    /** 移除健康检查器 */
    removeChecker(name: string): boolean;
    /** 获取所有检查器名称 */
    getCheckerNames(): ReadonlyArray<string>;
    /** 运行所有健康检查 */
    runAll(): Promise<SystemHealth>;
    /** 获取健康检查历史 */
    getHistory(limit?: number): ReadonlyArray<SystemHealth>;
    /** 清除历史记录 */
    clearHistory(): void;
    /** 获取管理器状态 */
    getStatus(): Readonly<{
        checkerCount: number;
        historySize: number;
        config: HealthCheckConfig;
    }>;
    private runWithTimeout;
    private aggregateStatus;
    private addToHistory;
}
/** 创建健康检查管理器 */
export declare const createHealthCheckManager: (config?: Partial<HealthCheckConfig>) => HealthCheckManager;
/** 创建带有默认检查器的健康检查管理器 */
export declare const createDefaultHealthCheckManager: (config?: Partial<HealthCheckConfig>) => HealthCheckManager;
export type { HealthChecker } from "./health-checkers";
export { ExternalServiceChecker, SystemResourceChecker, UptimeChecker, VersionChecker, } from "./health-checkers";
//# sourceMappingURL=health.d.ts.map