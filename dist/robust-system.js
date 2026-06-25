/**
 * 老王3.0 自驱动鲁棒性系统
 *
 * 自动集成日志、指标、健康检查、告警和容错机制。
 * 所有鲁棒性功能在系统启动时自动启用，无需手动调用，后台持续运行。
 *
 * allow: SIZE_OK — 集成5个子系统的编排层，拆分将破坏自驱动一致性
 */
import { createContextLogger, createTimer, logPerformance } from "./logger";
import { MetricsRegistry, createDefaultMetrics } from "./metrics";
import { createDefaultHealthCheckManager } from "./health";
import { createDefaultAlertManager, createErrorRateRule, createResponseTimeRule, createResourceUsageRule, } from "./alerts";
import { createResilienceExecutor, ResilienceMode } from "./resilience";
import { ReceptionistSystem } from "./index";
// ── 配置与类型 ──────────────────────────────────────────────
const ROBUST_DEFAULTS = {
    healthCheckIntervalMs: 30_000,
    alertEvaluationIntervalMs: 10_000,
    metricsExportIntervalMs: 60_000,
};
const SystemState = { RUNNING: "running", STOPPED: "stopped" };
// ── 自驱动鲁棒性系统 ──────────────────────────────────────
class RobustReceptionistSystem {
    system;
    logger;
    metricsRegistry;
    defaultMetrics;
    healthManager;
    alertManager;
    resilienceExecutor;
    timers = [];
    config;
    state = SystemState.STOPPED;
    startedAt = new Date();
    lastHealth = null;
    requestCount = 0;
    successCount = 0;
    failureCount = 0;
    totalResponseTime = 0;
    constructor(config = {}) {
        this.config = {
            healthCheckIntervalMs: config.healthCheckIntervalMs ?? ROBUST_DEFAULTS.healthCheckIntervalMs,
            alertEvaluationIntervalMs: config.alertEvaluationIntervalMs ?? ROBUST_DEFAULTS.alertEvaluationIntervalMs,
            metricsExportIntervalMs: config.metricsExportIntervalMs ?? ROBUST_DEFAULTS.metricsExportIntervalMs,
        };
        this.logger = createContextLogger({ agentName: "robust-system" });
        // 初始化核心模块
        this.system = new ReceptionistSystem(config.receptionist);
        this.metricsRegistry = new MetricsRegistry();
        this.defaultMetrics = createDefaultMetrics(this.metricsRegistry);
        this.healthManager = createDefaultHealthCheckManager();
        // 初始化告警（带默认规则和渠道）
        this.alertManager = createDefaultAlertManager();
        this.alertManager.addRule(createErrorRateRule({ threshold: 0.1, level: "error" }));
        this.alertManager.addRule(createResponseTimeRule({ thresholdMs: 5_000, level: "warning" }));
        this.alertManager.addRule(createResourceUsageRule({ resource: "cpuPercent", thresholdPercent: 80, level: "warning" }));
        this.alertManager.addRule(createResourceUsageRule({ resource: "memoryPercent", thresholdPercent: 85, level: "warning" }));
        this.alertManager.setMetricsProvider(() => this.buildAlertMetricsSnapshot());
        // 初始化容错执行器（全量模式：重试 + 断路器 + 降级）
        this.resilienceExecutor = createResilienceExecutor({
            mode: ResilienceMode.FULL,
            retry: { maxAttempts: 3, baseDelayMs: 1_000, strategy: "exponential" },
            circuitBreaker: { failureThreshold: 5, timeoutMs: 30_000 },
            enableMetrics: true,
            enableEvents: true,
            onEvent: (event) => this.logger.warn({ eventType: event.type }, "容错事件触发"),
            ...config.resilience,
        });
        // 默认自动启动所有监控
        if (config.autoStart !== false) {
            this.start();
        }
    }
    // ── 生命周期 ──────────────────────────────────────────
    /** 启动所有自动监控功能 */
    start() {
        if (this.state === SystemState.RUNNING)
            return;
        this.state = SystemState.RUNNING;
        // 自动启动健康检查定时器（每30秒）
        this.timers.push(setInterval(() => {
            void this.healthManager
                .runAll()
                .then((health) => {
                this.lastHealth = health;
                if (health.status !== "healthy") {
                    this.logger.warn({ status: health.status }, "健康检查异常");
                }
            })
                .catch((e) => {
                this.logger.error({ error: e instanceof Error ? e.message : "未知错误" }, "健康检查执行失败");
            });
        }, this.config.healthCheckIntervalMs));
        // 自动启动告警评估定时器（每10秒）
        this.alertManager.startAutoEvaluation();
        this.timers.push(setInterval(() => this.evaluateAlerts(), this.config.alertEvaluationIntervalMs));
        // 自动启动指标导出定时器
        this.timers.push(setInterval(() => {
            const snapshot = this.metricsRegistry.toJSON();
            this.logger.debug({ metricCount: snapshot.metrics.length }, "指标导出");
        }, this.config.metricsExportIntervalMs));
        this.logger.info({
            healthMs: this.config.healthCheckIntervalMs,
            alertMs: this.config.alertEvaluationIntervalMs,
            metricsMs: this.config.metricsExportIntervalMs,
        }, "自驱动鲁棒性系统已启动，所有监控功能自动生效");
    }
    /** 停止所有自动监控功能 */
    stop() {
        if (this.state === SystemState.STOPPED)
            return;
        this.state = SystemState.STOPPED;
        for (const timer of this.timers)
            clearInterval(timer);
        this.timers.length = 0;
        this.alertManager.shutdown();
        this.logger.info("自驱动鲁棒性系统已停止");
    }
    /** 优雅关闭系统 */
    async shutdown() {
        this.stop();
        this.resilienceExecutor.resetStats();
        this.metricsRegistry.resetAll();
        await this.system.shutdown();
        this.logger.info("自驱动鲁棒性系统已关闭");
    }
    // ── 请求处理（自动集成所有鲁棒性功能）────────────────
    async processRequest(message) {
        const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const requestLogger = this.logger.child({ requestId });
        const timer = createTimer("robust-system.processRequest");
        // 自动记录请求开始日志
        requestLogger.info({ messageLength: message.length }, "开始处理用户请求");
        // 自动增加请求计数和活跃连接
        this.requestCount++;
        this.defaultMetrics.requestTotal.inc({
            method: "process",
            path: "/request",
            status: "started",
        });
        this.defaultMetrics.activeConnections.inc();
        const startTime = Date.now();
        try {
            // 使用容错机制执行（自动重试 + 断路器 + 降级）
            const result = await this.resilienceExecutor.execute(() => this.system.processRequest(message));
            if (!result.success || result.value === undefined) {
                throw result.error ?? new Error("容错执行失败");
            }
            const executionTime = Date.now() - startTime;
            this.successCount++;
            this.totalResponseTime += executionTime;
            // 自动记录成功指标
            this.defaultMetrics.requestTotal.inc({
                method: "process",
                path: "/request",
                status: "success",
            });
            this.defaultMetrics.requestDuration.observe({ method: "process", path: "/request" }, executionTime / 1000);
            this.defaultMetrics.activeConnections.dec();
            const duration = timer.stop("用户请求处理完成");
            logPerformance(requestLogger, { operation: "robust-system.processRequest", duration });
            requestLogger.info({ executionTime, taskCount: result.value.response.tasks?.length ?? 0 }, "用户请求处理完成");
            // 自动触发告警评估
            this.evaluateAlerts();
            return {
                response: result.value.response,
                processedInput: result.value.processedInput,
                taskResults: result.value.taskResults,
                executionTime,
            };
        }
        catch (error) {
            const executionTime = Date.now() - startTime;
            this.failureCount++;
            this.totalResponseTime += executionTime;
            // 自动记录失败指标
            this.defaultMetrics.requestTotal.inc({
                method: "process",
                path: "/request",
                status: "error",
            });
            this.defaultMetrics.errorTotal.inc({ type: "request", code: "processing_error" });
            this.defaultMetrics.activeConnections.dec();
            timer.stop("用户请求处理失败");
            requestLogger.error({ error: error instanceof Error ? error.message : "未知错误", executionTime }, "用户请求处理失败");
            // 异常时自动触发告警评估
            this.evaluateAlerts();
            // 返回降级响应
            return {
                response: {
                    message: `抱歉，处理您的请求时出现错误: ${error instanceof Error ? error.message : "未知错误"}`,
                    needsClarification: true,
                    clarificationQuestion: "请重新描述您的需求，或尝试更简单的表述。",
                },
                processedInput: {
                    original: message,
                    cleaned: message,
                    language: "zh",
                    tokens: [],
                    sentences: [],
                    entities: [],
                    intent: { primary: "general", secondary: [], confidence: 0 },
                    complexity: { level: "medium", factors: ["错误恢复模式"] },
                },
                taskResults: undefined,
                executionTime,
            };
        }
    }
    // ── 状态查询接口 ──────────────────────────────────────
    /** 获取系统整体状态 */
    getStatus() {
        return {
            state: this.state,
            uptimeMs: Date.now() - this.startedAt.getTime(),
            receptionist: this.system.getSystemStatus(),
            resilience: this.resilienceExecutor.getStats(),
        };
    }
    /** 获取健康状态（执行一次完整健康检查） */
    async getHealth() {
        const health = await this.healthManager.runAll();
        this.lastHealth = health;
        return health;
    }
    /** 获取最近一次健康检查结果（缓存） */
    getLastHealth() {
        return this.lastHealth;
    }
    /** 获取性能指标 */
    getMetrics() {
        return this.metricsRegistry.toJSON();
    }
    /** 获取容错统计 */
    getResilienceStats() {
        return this.resilienceExecutor.getStats();
    }
    /** 获取告警信息（活跃 + 历史） */
    getAlerts() {
        return {
            active: this.alertManager.getActiveAlerts(),
            history: this.alertManager.getHistory(),
        };
    }
    // ── 内部方法 ──────────────────────────────────────────
    /** 构建告警系统所需的指标快照 */
    buildAlertMetricsSnapshot() {
        const mem = process.memoryUsage();
        return {
            timestamp: new Date(),
            errorRate: this.requestCount > 0 ? this.failureCount / this.requestCount : 0,
            responseTimeMs: this.requestCount > 0 ? this.totalResponseTime / this.requestCount : 0,
            requestCount: this.requestCount,
            resourceUsage: {
                cpuPercent: 0,
                memoryPercent: (mem.heapUsed / mem.heapTotal) * 100,
                diskPercent: 0,
            },
            customMetrics: {},
        };
    }
    /** 评估告警规则 */
    evaluateAlerts() {
        try {
            const triggered = this.alertManager.evaluate(this.buildAlertMetricsSnapshot());
            if (triggered.length > 0) {
                this.logger.warn({ count: triggered.length, rules: triggered.map((a) => a.ruleName) }, "触发告警");
            }
        }
        catch (error) {
            this.logger.error({ error: error instanceof Error ? error.message : "未知错误" }, "告警评估失败");
        }
    }
}
// ── 工厂函数 ──────────────────────────────────────────────
const createRobustReceptionistSystem = (config) => new RobustReceptionistSystem(config);
// ── 导出 ──────────────────────────────────────────────────
export { RobustReceptionistSystem, SystemState, createRobustReceptionistSystem };
//# sourceMappingURL=robust-system.js.map