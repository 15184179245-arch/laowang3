/**
 * 老王3.0 告警机制模块
 *
 * 提供类型安全的告警规则、触发、通知和历史记录功能。
 * 支持多种告警渠道和告警抑制机制。
 */
import { z } from "zod";
// ── 告警级别 ──────────────────────────────────────────────
export const AlertLevel = {
    INFO: "info",
    WARNING: "warning",
    ERROR: "error",
    CRITICAL: "critical",
};
const AlertLevelSchema = z.enum(["info", "warning", "error", "critical"]);
const MetricsSnapshotSchema = z.object({
    timestamp: z.date(),
    errorRate: z.number().min(0).max(1),
    responseTimeMs: z.number().nonnegative(),
    requestCount: z.number().nonnegative(),
    resourceUsage: z.object({
        cpuPercent: z.number().min(0).max(100),
        memoryPercent: z.number().min(0).max(100),
        diskPercent: z.number().min(0).max(100),
    }),
    customMetrics: z.record(z.number()),
});
const AlertSchema = z.object({
    id: z.string(),
    ruleId: z.string(),
    ruleName: z.string(),
    level: AlertLevelSchema,
    message: z.string(),
    timestamp: z.date(),
    resolved: z.boolean(),
    resolvedAt: z.date().optional(),
    metrics: MetricsSnapshotSchema,
});
// ── 告警管理器配置 ────────────────────────────────────────
export const AlertManagerConfigSchema = z.object({
    maxHistorySize: z.number().positive().default(1000),
    defaultCooldownMs: z.number().nonnegative().default(60_000),
    evaluationIntervalMs: z.number().positive().default(30_000),
    enableAutoResolve: z.boolean().default(true),
    autoResolveAfterMs: z.number().positive().default(300_000),
});
// ── 内置告警渠道实现 ──────────────────────────────────────
/**
 * 控制台日志告警渠道
 */
export class ConsoleAlertChannel {
    name = "console";
    async send(alert) {
        const prefix = `[ALERT][${alert.level.toUpperCase()}]`;
        const timestamp = alert.timestamp.toISOString();
        console.log(`${prefix} ${timestamp} ${alert.ruleName}: ${alert.message}`);
    }
}
/**
 * Webhook 告警渠道
 */
export class WebhookAlertChannel {
    name;
    url;
    headers;
    constructor(url, options) {
        this.url = url;
        this.name = options?.name ?? "webhook";
        this.headers = options?.headers ?? { "Content-Type": "application/json" };
    }
    async send(alert) {
        const payload = JSON.stringify({
            id: alert.id,
            ruleId: alert.ruleId,
            ruleName: alert.ruleName,
            level: alert.level,
            message: alert.message,
            timestamp: alert.timestamp.toISOString(),
            resolved: alert.resolved,
            metrics: {
                errorRate: alert.metrics.errorRate,
                responseTimeMs: alert.metrics.responseTimeMs,
                requestCount: alert.metrics.requestCount,
                resourceUsage: alert.metrics.resourceUsage,
            },
        });
        try {
            const response = await fetch(this.url, {
                method: "POST",
                headers: this.headers,
                body: payload,
                signal: AbortSignal.timeout(10_000),
            });
            if (!response.ok) {
                console.error(`[WebhookAlertChannel] 发送告警失败: HTTP ${response.status} ${response.statusText}`);
            }
        }
        catch (error) {
            const message = error instanceof Error ? error.message : "未知错误";
            console.error(`[WebhookAlertChannel] 发送告警异常: ${message}`);
        }
    }
}
/**
 * 邮件告警渠道（预留接口）
 *
 * 需要集成实际的邮件服务（如 nodemailer、SendGrid 等）才能使用。
 */
export class EmailAlertChannel {
    name;
    recipient;
    constructor(recipient, options) {
        this.recipient = recipient;
        this.name = options?.name ?? "email";
    }
    async send(alert) {
        // 预留接口：实际使用时需集成邮件服务
        console.log(`[EmailAlertChannel] 邮件告警（预留）: 收件人=${this.recipient}, ` +
            `级别=${alert.level}, 主题=${alert.ruleName}, 消息=${alert.message}`);
    }
}
// ── 内置告警规则工厂 ──────────────────────────────────────
let ruleIdCounter = 0;
const generateRuleId = () => {
    ruleIdCounter++;
    return `rule_${Date.now()}_${ruleIdCounter}`;
};
/**
 * 创建错误率阈值告警规则
 */
export const createErrorRateRule = (options) => ({
    id: generateRuleId(),
    name: "错误率阈值告警",
    description: `当错误率超过 ${(options.threshold * 100).toFixed(1)}% 时触发`,
    level: options.level ?? AlertLevel.ERROR,
    cooldownMs: options.cooldownMs ?? 60_000,
    condition: (metrics) => metrics.errorRate > options.threshold,
    formatMessage: (metrics) => `错误率 ${(metrics.errorRate * 100).toFixed(2)}% 超过阈值 ${(options.threshold * 100).toFixed(1)}%`,
});
/**
 * 创建响应时间阈值告警规则
 */
export const createResponseTimeRule = (options) => ({
    id: generateRuleId(),
    name: "响应时间阈值告警",
    description: `当响应时间超过 ${options.thresholdMs}ms 时触发`,
    level: options.level ?? AlertLevel.WARNING,
    cooldownMs: options.cooldownMs ?? 60_000,
    condition: (metrics) => metrics.responseTimeMs > options.thresholdMs,
    formatMessage: (metrics) => `响应时间 ${metrics.responseTimeMs.toFixed(0)}ms 超过阈值 ${options.thresholdMs}ms`,
});
/**
 * 创建资源使用阈值告警规则
 */
export const createResourceUsageRule = (options) => {
    const resourceNames = {
        cpuPercent: "CPU",
        memoryPercent: "内存",
        diskPercent: "磁盘",
    };
    const resourceName = resourceNames[options.resource] ?? options.resource;
    return {
        id: generateRuleId(),
        name: `${resourceName}使用率阈值告警`,
        description: `当${resourceName}使用率超过 ${options.thresholdPercent}% 时触发`,
        level: options.level ?? AlertLevel.WARNING,
        cooldownMs: options.cooldownMs ?? 60_000,
        condition: (metrics) => metrics.resourceUsage[options.resource] > options.thresholdPercent,
        formatMessage: (metrics) => `${resourceName}使用率 ${metrics.resourceUsage[options.resource].toFixed(1)}% 超过阈值 ${options.thresholdPercent}%`,
    };
};
/**
 * 创建自定义规则告警
 */
export const createCustomRule = (options) => ({
    id: generateRuleId(),
    name: options.name,
    description: options.description,
    level: options.level ?? AlertLevel.INFO,
    cooldownMs: options.cooldownMs ?? 60_000,
    condition: options.condition,
    formatMessage: options.formatMessage,
});
// ── 告警管理器 ────────────────────────────────────────────
let alertIdCounter = 0;
const generateAlertId = () => {
    alertIdCounter++;
    return `alert_${Date.now()}_${alertIdCounter}`;
};
/**
 * 告警管理器
 *
 * 负责规则管理、指标评估、告警触发、抑制和通知分发。
 */
export class AlertManager {
    config;
    rules = new Map();
    channels = new Map();
    history = [];
    activeAlerts = new Map();
    lastTriggeredAt = new Map();
    evaluationTimer = null;
    metricsProvider = null;
    constructor(config = {}) {
        this.config = AlertManagerConfigSchema.parse(config);
    }
    // ── 规则管理 ──────────────────────────────────────────
    /**
     * 添加告警规则
     */
    addRule(rule) {
        this.rules.set(rule.id, rule);
    }
    /**
     * 移除告警规则
     */
    removeRule(ruleId) {
        this.lastTriggeredAt.delete(ruleId);
        return this.rules.delete(ruleId);
    }
    /**
     * 获取所有规则
     */
    getRules() {
        return Array.from(this.rules.values());
    }
    // ── 渠道管理 ──────────────────────────────────────────
    /**
     * 添加告警渠道
     */
    addChannel(channel) {
        this.channels.set(channel.name, channel);
    }
    /**
     * 移除告警渠道
     */
    removeChannel(name) {
        return this.channels.delete(name);
    }
    /**
     * 获取所有渠道
     */
    getChannels() {
        return Array.from(this.channels.values());
    }
    // ── 指标评估 ──────────────────────────────────────────
    /**
     * 设置指标提供者（用于自动评估模式）
     */
    setMetricsProvider(provider) {
        this.metricsProvider = provider;
    }
    /**
     * 启动自动评估
     */
    startAutoEvaluation() {
        if (this.evaluationTimer !== null) {
            return;
        }
        this.evaluationTimer = setInterval(() => {
            if (this.metricsProvider !== null) {
                this.evaluate(this.metricsProvider());
            }
        }, this.config.evaluationIntervalMs);
    }
    /**
     * 停止自动评估
     */
    stopAutoEvaluation() {
        if (this.evaluationTimer !== null) {
            clearInterval(this.evaluationTimer);
            this.evaluationTimer = null;
        }
    }
    /**
     * 评估指标快照，触发符合条件的告警
     *
     * 返回本次评估触发的新告警列表。
     */
    evaluate(metrics) {
        const triggeredAlerts = [];
        for (const rule of this.rules.values()) {
            if (!rule.condition(metrics)) {
                continue;
            }
            // 检查抑制：冷却期内不重复触发
            if (this.isSuppressed(rule)) {
                continue;
            }
            const alert = this.createAlert(rule, metrics);
            this.activeAlerts.set(alert.id, alert);
            this.lastTriggeredAt.set(rule.id, alert.timestamp);
            this.addToHistory(alert);
            this.dispatchAlert(alert);
            triggeredAlerts.push(alert);
        }
        // 自动解决不再触发的告警
        if (this.config.enableAutoResolve) {
            this.resolveStaleAlerts(metrics);
        }
        return triggeredAlerts;
    }
    // ── 告警查询 ──────────────────────────────────────────
    /**
     * 获取活跃告警
     */
    getActiveAlerts() {
        return Array.from(this.activeAlerts.values());
    }
    /**
     * 获取告警历史
     */
    getHistory(limit) {
        if (limit === undefined) {
            return [...this.history];
        }
        return this.history.slice(-limit);
    }
    /**
     * 按级别获取历史告警
     */
    getHistoryByLevel(level, limit) {
        const filtered = this.history.filter((a) => a.level === level);
        if (limit === undefined) {
            return filtered;
        }
        return filtered.slice(-limit);
    }
    resolveAlert(alertId) {
        if (typeof alertId === "boolean") {
            return false;
        }
        const alert = this.activeAlerts.get(alertId);
        if (alert === undefined) {
            return false;
        }
        const resolved = {
            ...alert,
            resolved: true,
            resolvedAt: new Date(),
        };
        this.activeAlerts.delete(alertId);
        // 更新历史记录
        const historyIndex = this.history.findIndex((a) => a.id === alertId);
        if (historyIndex !== -1) {
            this.history[historyIndex] = resolved;
        }
        return true;
    }
    /**
     * 清除所有告警历史
     */
    clearHistory() {
        this.history.length = 0;
    }
    /**
     * 获取管理器状态
     */
    getStatus() {
        return {
            ruleCount: this.rules.size,
            channelCount: this.channels.size,
            activeAlertCount: this.activeAlerts.size,
            historySize: this.history.length,
            isAutoEvaluating: this.evaluationTimer !== null,
        };
    }
    /**
     * 关闭管理器，释放资源
     */
    shutdown() {
        this.stopAutoEvaluation();
        this.activeAlerts.clear();
        this.lastTriggeredAt.clear();
    }
    // ── 内部方法 ──────────────────────────────────────────
    isSuppressed(rule) {
        const lastTriggered = this.lastTriggeredAt.get(rule.id);
        if (lastTriggered === undefined) {
            return false;
        }
        const cooldownMs = rule.cooldownMs > 0 ? rule.cooldownMs : this.config.defaultCooldownMs;
        const elapsed = Date.now() - lastTriggered.getTime();
        return elapsed < cooldownMs;
    }
    createAlert(rule, metrics) {
        return {
            id: generateAlertId(),
            ruleId: rule.id,
            ruleName: rule.name,
            level: rule.level,
            message: rule.formatMessage(metrics),
            timestamp: new Date(),
            resolved: false,
            metrics,
        };
    }
    addToHistory(alert) {
        this.history.push(alert);
        // 裁剪历史记录
        while (this.history.length > this.config.maxHistorySize) {
            this.history.shift();
        }
    }
    dispatchAlert(alert) {
        for (const channel of this.channels.values()) {
            channel.send(alert).catch((error) => {
                const message = error instanceof Error ? error.message : "未知错误";
                console.error(`[AlertManager] 渠道 ${channel.name} 发送告警失败: ${message}`);
            });
        }
    }
    resolveStaleAlerts(currentMetrics) {
        const now = Date.now();
        const staleAlertIds = [];
        for (const [alertId, alert] of this.activeAlerts.entries()) {
            const rule = this.rules.get(alert.ruleId);
            if (rule === undefined) {
                staleAlertIds.push(alertId);
                continue;
            }
            // 规则条件不再满足，且超过自动解决时间
            const elapsed = now - alert.timestamp.getTime();
            if (!rule.condition(currentMetrics) && elapsed > this.config.autoResolveAfterMs) {
                staleAlertIds.push(alertId);
            }
        }
        for (const alertId of staleAlertIds) {
            this.resolveAlert(alertId);
        }
    }
}
// ── 工厂函数 ──────────────────────────────────────────────
/**
 * 创建告警管理器实例
 */
export const createAlertManager = (config) => new AlertManager(config);
/**
 * 创建带有默认控制台渠道的告警管理器
 */
export const createDefaultAlertManager = (config) => {
    const manager = new AlertManager(config);
    manager.addChannel(new ConsoleAlertChannel());
    return manager;
};
// ── 导出 schema ──────────────────────────────────────────
export { AlertLevelSchema, MetricsSnapshotSchema, AlertSchema };
//# sourceMappingURL=alerts.js.map