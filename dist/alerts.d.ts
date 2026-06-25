/**
 * 老王3.0 告警机制模块
 *
 * 提供类型安全的告警规则、触发、通知和历史记录功能。
 * 支持多种告警渠道和告警抑制机制。
 */
import { z } from "zod";
export declare const AlertLevel: {
    readonly INFO: "info";
    readonly WARNING: "warning";
    readonly ERROR: "error";
    readonly CRITICAL: "critical";
};
export type AlertLevel = (typeof AlertLevel)[keyof typeof AlertLevel];
declare const AlertLevelSchema: z.ZodEnum<["info", "warning", "error", "critical"]>;
export interface MetricsSnapshot {
    readonly timestamp: Date;
    readonly errorRate: number;
    readonly responseTimeMs: number;
    readonly requestCount: number;
    readonly resourceUsage: Readonly<{
        cpuPercent: number;
        memoryPercent: number;
        diskPercent: number;
    }>;
    readonly customMetrics: Readonly<Record<string, number>>;
}
declare const MetricsSnapshotSchema: z.ZodObject<{
    timestamp: z.ZodDate;
    errorRate: z.ZodNumber;
    responseTimeMs: z.ZodNumber;
    requestCount: z.ZodNumber;
    resourceUsage: z.ZodObject<{
        cpuPercent: z.ZodNumber;
        memoryPercent: z.ZodNumber;
        diskPercent: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        cpuPercent: number;
        memoryPercent: number;
        diskPercent: number;
    }, {
        cpuPercent: number;
        memoryPercent: number;
        diskPercent: number;
    }>;
    customMetrics: z.ZodRecord<z.ZodString, z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    timestamp: Date;
    errorRate: number;
    responseTimeMs: number;
    requestCount: number;
    resourceUsage: {
        cpuPercent: number;
        memoryPercent: number;
        diskPercent: number;
    };
    customMetrics: Record<string, number>;
}, {
    timestamp: Date;
    errorRate: number;
    responseTimeMs: number;
    requestCount: number;
    resourceUsage: {
        cpuPercent: number;
        memoryPercent: number;
        diskPercent: number;
    };
    customMetrics: Record<string, number>;
}>;
export interface AlertRule {
    readonly id: string;
    readonly name: string;
    readonly description: string;
    readonly level: AlertLevel;
    readonly cooldownMs: number;
    readonly condition: (metrics: MetricsSnapshot) => boolean;
    readonly formatMessage: (metrics: MetricsSnapshot) => string;
}
export interface Alert {
    readonly id: string;
    readonly ruleId: string;
    readonly ruleName: string;
    readonly level: AlertLevel;
    readonly message: string;
    readonly timestamp: Date;
    readonly resolved: boolean;
    readonly resolvedAt?: Date | undefined;
    readonly metrics: MetricsSnapshot;
}
declare const AlertSchema: z.ZodObject<{
    id: z.ZodString;
    ruleId: z.ZodString;
    ruleName: z.ZodString;
    level: z.ZodEnum<["info", "warning", "error", "critical"]>;
    message: z.ZodString;
    timestamp: z.ZodDate;
    resolved: z.ZodBoolean;
    resolvedAt: z.ZodOptional<z.ZodDate>;
    metrics: z.ZodObject<{
        timestamp: z.ZodDate;
        errorRate: z.ZodNumber;
        responseTimeMs: z.ZodNumber;
        requestCount: z.ZodNumber;
        resourceUsage: z.ZodObject<{
            cpuPercent: z.ZodNumber;
            memoryPercent: z.ZodNumber;
            diskPercent: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            cpuPercent: number;
            memoryPercent: number;
            diskPercent: number;
        }, {
            cpuPercent: number;
            memoryPercent: number;
            diskPercent: number;
        }>;
        customMetrics: z.ZodRecord<z.ZodString, z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        timestamp: Date;
        errorRate: number;
        responseTimeMs: number;
        requestCount: number;
        resourceUsage: {
            cpuPercent: number;
            memoryPercent: number;
            diskPercent: number;
        };
        customMetrics: Record<string, number>;
    }, {
        timestamp: Date;
        errorRate: number;
        responseTimeMs: number;
        requestCount: number;
        resourceUsage: {
            cpuPercent: number;
            memoryPercent: number;
            diskPercent: number;
        };
        customMetrics: Record<string, number>;
    }>;
}, "strip", z.ZodTypeAny, {
    message: string;
    timestamp: Date;
    id: string;
    level: "error" | "info" | "warning" | "critical";
    metrics: {
        timestamp: Date;
        errorRate: number;
        responseTimeMs: number;
        requestCount: number;
        resourceUsage: {
            cpuPercent: number;
            memoryPercent: number;
            diskPercent: number;
        };
        customMetrics: Record<string, number>;
    };
    ruleId: string;
    ruleName: string;
    resolved: boolean;
    resolvedAt?: Date | undefined;
}, {
    message: string;
    timestamp: Date;
    id: string;
    level: "error" | "info" | "warning" | "critical";
    metrics: {
        timestamp: Date;
        errorRate: number;
        responseTimeMs: number;
        requestCount: number;
        resourceUsage: {
            cpuPercent: number;
            memoryPercent: number;
            diskPercent: number;
        };
        customMetrics: Record<string, number>;
    };
    ruleId: string;
    ruleName: string;
    resolved: boolean;
    resolvedAt?: Date | undefined;
}>;
export interface AlertChannel {
    readonly name: string;
    send(alert: Alert): Promise<void>;
}
export declare const AlertManagerConfigSchema: z.ZodObject<{
    maxHistorySize: z.ZodDefault<z.ZodNumber>;
    defaultCooldownMs: z.ZodDefault<z.ZodNumber>;
    evaluationIntervalMs: z.ZodDefault<z.ZodNumber>;
    enableAutoResolve: z.ZodDefault<z.ZodBoolean>;
    autoResolveAfterMs: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    maxHistorySize: number;
    defaultCooldownMs: number;
    evaluationIntervalMs: number;
    enableAutoResolve: boolean;
    autoResolveAfterMs: number;
}, {
    maxHistorySize?: number | undefined;
    defaultCooldownMs?: number | undefined;
    evaluationIntervalMs?: number | undefined;
    enableAutoResolve?: boolean | undefined;
    autoResolveAfterMs?: number | undefined;
}>;
export type AlertManagerConfig = z.infer<typeof AlertManagerConfigSchema>;
/**
 * 控制台日志告警渠道
 */
export declare class ConsoleAlertChannel implements AlertChannel {
    readonly name: "console";
    send(alert: Alert): Promise<void>;
}
/**
 * Webhook 告警渠道
 */
export declare class WebhookAlertChannel implements AlertChannel {
    readonly name: string;
    private readonly url;
    private readonly headers;
    constructor(url: string, options?: Readonly<{
        name?: string;
        headers?: Record<string, string>;
    }>);
    send(alert: Alert): Promise<void>;
}
/**
 * 邮件告警渠道（预留接口）
 *
 * 需要集成实际的邮件服务（如 nodemailer、SendGrid 等）才能使用。
 */
export declare class EmailAlertChannel implements AlertChannel {
    readonly name: string;
    private readonly recipient;
    constructor(recipient: string, options?: Readonly<{
        name?: string;
    }>);
    send(alert: Alert): Promise<void>;
}
/**
 * 创建错误率阈值告警规则
 */
export declare const createErrorRateRule: (options: Readonly<{
    threshold: number;
    level?: AlertLevel;
    cooldownMs?: number;
}>) => AlertRule;
/**
 * 创建响应时间阈值告警规则
 */
export declare const createResponseTimeRule: (options: Readonly<{
    thresholdMs: number;
    level?: AlertLevel;
    cooldownMs?: number;
}>) => AlertRule;
/**
 * 创建资源使用阈值告警规则
 */
export declare const createResourceUsageRule: (options: Readonly<{
    resource: "cpuPercent" | "memoryPercent" | "diskPercent";
    thresholdPercent: number;
    level?: AlertLevel;
    cooldownMs?: number;
}>) => AlertRule;
/**
 * 创建自定义规则告警
 */
export declare const createCustomRule: (options: Readonly<{
    name: string;
    description: string;
    condition: (metrics: MetricsSnapshot) => boolean;
    formatMessage: (metrics: MetricsSnapshot) => string;
    level?: AlertLevel;
    cooldownMs?: number;
}>) => AlertRule;
/**
 * 告警管理器
 *
 * 负责规则管理、指标评估、告警触发、抑制和通知分发。
 */
export declare class AlertManager {
    private readonly config;
    private readonly rules;
    private readonly channels;
    private readonly history;
    private readonly activeAlerts;
    private readonly lastTriggeredAt;
    private evaluationTimer;
    private metricsProvider;
    constructor(config?: Partial<AlertManagerConfig>);
    /**
     * 添加告警规则
     */
    addRule(rule: AlertRule): void;
    /**
     * 移除告警规则
     */
    removeRule(ruleId: string): boolean;
    /**
     * 获取所有规则
     */
    getRules(): readonly AlertRule[];
    /**
     * 添加告警渠道
     */
    addChannel(channel: AlertChannel): void;
    /**
     * 移除告警渠道
     */
    removeChannel(name: string): boolean;
    /**
     * 获取所有渠道
     */
    getChannels(): readonly AlertChannel[];
    /**
     * 设置指标提供者（用于自动评估模式）
     */
    setMetricsProvider(provider: () => MetricsSnapshot): void;
    /**
     * 启动自动评估
     */
    startAutoEvaluation(): void;
    /**
     * 停止自动评估
     */
    stopAutoEvaluation(): void;
    /**
     * 评估指标快照，触发符合条件的告警
     *
     * 返回本次评估触发的新告警列表。
     */
    evaluate(metrics: MetricsSnapshot): readonly Alert[];
    /**
     * 获取活跃告警
     */
    getActiveAlerts(): readonly Alert[];
    /**
     * 获取告警历史
     */
    getHistory(limit?: number): readonly Alert[];
    /**
     * 按级别获取历史告警
     */
    getHistoryByLevel(level: AlertLevel, limit?: number): readonly Alert[];
    /**
     * 手动解决告警
     */
    resolveAlert(alertId: boolean): boolean;
    resolveAlert(alertId: string): boolean;
    /**
     * 清除所有告警历史
     */
    clearHistory(): void;
    /**
     * 获取管理器状态
     */
    getStatus(): Readonly<{
        ruleCount: number;
        channelCount: number;
        activeAlertCount: number;
        historySize: number;
        isAutoEvaluating: boolean;
    }>;
    /**
     * 关闭管理器，释放资源
     */
    shutdown(): void;
    private isSuppressed;
    private createAlert;
    private addToHistory;
    private dispatchAlert;
    private resolveStaleAlerts;
}
/**
 * 创建告警管理器实例
 */
export declare const createAlertManager: (config?: Partial<AlertManagerConfig>) => AlertManager;
/**
 * 创建带有默认控制台渠道的告警管理器
 */
export declare const createDefaultAlertManager: (config?: Partial<AlertManagerConfig>) => AlertManager;
export { AlertLevelSchema, MetricsSnapshotSchema, AlertSchema };
//# sourceMappingURL=alerts.d.ts.map