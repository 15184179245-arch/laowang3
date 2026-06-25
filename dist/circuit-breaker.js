/**
 * 老王3.0 断路器模式模块
 *
 * 提供类型安全的断路器实现，用于保护系统免受级联故障影响。
 * 支持三种状态：关闭（正常）、打开（快速失败）、半开（测试恢复）。
 *
 * 功能特性：
 * - 三种状态管理（Closed / Open / Half-Open）
 * - 可配置的失败阈值、成功阈值、超时时间、监控窗口、半开最大请求数
 * - 监控窗口内的失败时间戳自动清理
 * - 事件通知（状态变化、失败、成功、拒绝）
 * - 完整的统计数据收集
 * - 手动重置支持
 * - Zod 运行时配置校验
 */
import { z } from "zod";
// ── 断路器状态 ──────────────────────────────────────────────
/** 断路器状态常量 */
export const CircuitBreakerState = {
    /** 关闭 — 正常处理请求 */
    CLOSED: "closed",
    /** 打开 — 快速失败，返回降级响应 */
    OPEN: "open",
    /** 半开 — 允许部分请求测试恢复 */
    HALF_OPEN: "half-open",
};
// ── Zod Schema ────────────────────────────────────────────────
/** CircuitBreakerState 枚举 Schema */
export const CircuitBreakerStateSchema = z.enum(["closed", "open", "half-open"]);
/** 断路器配置 Schema — 用于运行时校验 */
export const CircuitBreakerConfigSchema = z.object({
    /** 触发打开状态的连续失败次数阈值 */
    failureThreshold: z.number().int().min(1),
    /** 从半开恢复到关闭状态的连续成功次数阈值 */
    successThreshold: z.number().int().min(1),
    /** 打开状态持续时间（毫秒），超时后转为半开 */
    timeoutMs: z.number().int().min(0),
    /** 统计时间窗口（毫秒），超出窗口的失败记录会被清理 */
    monitoringWindowMs: z.number().int().min(0),
    /** 半开状态允许的最大并发请求数 */
    halfOpenMaxRequests: z.number().int().min(1),
});
/** 默认断路器配置 */
export const DEFAULT_CIRCUIT_BREAKER_CONFIG = {
    failureThreshold: 5,
    successThreshold: 3,
    timeoutMs: 30_000,
    monitoringWindowMs: 60_000,
    halfOpenMaxRequests: 1,
};
// ── 断路器错误 ──────────────────────────────────────────────
/**
 * 断路器打开错误 — 当断路器处于打开状态时拒绝请求
 */
export class CircuitBreakerOpenError extends Error {
    name = "CircuitBreakerOpenError";
    nextAttemptTime;
    constructor(nextAttemptTime) {
        super("断路器处于打开状态，请求被拒绝");
        this.nextAttemptTime = nextAttemptTime;
    }
}
// ── 断路器实现 ──────────────────────────────────────────────
/**
 * 断路器
 *
 * 管理断路器状态转换、请求执行、事件通知和统计收集。
 *
 * 状态转换规则：
 * - Closed → Open：连续失败次数达到 failureThreshold
 * - Open → Half-Open：超时时间 timeoutMs 到达
 * - Half-Open → Closed：连续成功次数达到 successThreshold
 * - Half-Open → Open：任何一次失败
 */
export class CircuitBreaker {
    config;
    state = CircuitBreakerState.CLOSED;
    failures = 0;
    successes = 0;
    consecutiveFailures = 0;
    consecutiveSuccesses = 0;
    rejections = 0;
    lastFailureTime;
    lastSuccessTime;
    nextAttemptTime;
    halfOpenRequests = 0;
    eventListeners = [];
    failureTimestamps = [];
    constructor(config = DEFAULT_CIRCUIT_BREAKER_CONFIG) {
        this.config = config;
        CircuitBreakerConfigSchema.parse(config);
    }
    /**
     * 获取当前断路器状态
     */
    getState() {
        this.tryTransitionToHalfOpen();
        return this.state;
    }
    /**
     * 获取断路器配置（只读快照）
     */
    getConfig() {
        return { ...this.config };
    }
    /**
     * 获取断路器统计信息
     */
    getStats() {
        this.tryTransitionToHalfOpen();
        return {
            state: this.state,
            failures: this.failures,
            successes: this.successes,
            consecutiveFailures: this.consecutiveFailures,
            consecutiveSuccesses: this.consecutiveSuccesses,
            rejections: this.rejections,
            lastFailureTime: this.lastFailureTime,
            lastSuccessTime: this.lastSuccessTime,
            nextAttemptTime: this.nextAttemptTime,
            totalRequests: this.failures + this.successes + this.rejections,
        };
    }
    /**
     * 添加事件监听器
     */
    addEventListener(listener) {
        this.eventListeners.push(listener);
    }
    /**
     * 移除事件监听器
     */
    removeEventListener(listener) {
        const index = this.eventListeners.indexOf(listener);
        if (index !== -1) {
            this.eventListeners.splice(index, 1);
        }
    }
    /**
     * 执行受断路器保护的操作
     *
     * - 关闭状态：正常执行，失败时计数
     * - 打开状态：快速失败，抛出 CircuitBreakerOpenError
     * - 半开状态：允许有限请求测试恢复
     */
    async execute(operation) {
        this.tryTransitionToHalfOpen();
        switch (this.state) {
            case CircuitBreakerState.CLOSED:
                return this.executeInClosedState(operation);
            case CircuitBreakerState.OPEN:
                return this.executeInOpenState();
            case CircuitBreakerState.HALF_OPEN:
                return this.executeInHalfOpenState(operation);
            default: {
                const _exhaustive = this.state;
                throw new Error(`未知断路器状态: ${JSON.stringify(_exhaustive)}`);
            }
        }
    }
    /**
     * 手动重置断路器到关闭状态
     */
    reset() {
        const previousState = this.state;
        this.state = CircuitBreakerState.CLOSED;
        this.failures = 0;
        this.successes = 0;
        this.consecutiveFailures = 0;
        this.consecutiveSuccesses = 0;
        this.rejections = 0;
        this.lastFailureTime = undefined;
        this.lastSuccessTime = undefined;
        this.nextAttemptTime = undefined;
        this.halfOpenRequests = 0;
        this.failureTimestamps.length = 0;
        if (previousState !== CircuitBreakerState.CLOSED) {
            this.emitEvent({
                type: "stateChange",
                timestamp: new Date(),
                fromState: previousState,
                toState: CircuitBreakerState.CLOSED,
            });
        }
    }
    // ── 内部方法 ──────────────────────────────────────────
    async executeInClosedState(operation) {
        try {
            const result = await operation();
            this.recordSuccess();
            return result;
        }
        catch (error) {
            this.recordFailure(error instanceof Error ? error : new Error(String(error)));
            throw error;
        }
    }
    executeInOpenState() {
        this.rejections++;
        this.emitEvent({
            type: "rejected",
            timestamp: new Date(),
            state: CircuitBreakerState.OPEN,
        });
        throw new CircuitBreakerOpenError(this.nextAttemptTime ?? new Date());
    }
    async executeInHalfOpenState(operation) {
        if (this.halfOpenRequests >= this.config.halfOpenMaxRequests) {
            this.rejections++;
            this.emitEvent({
                type: "rejected",
                timestamp: new Date(),
                state: CircuitBreakerState.HALF_OPEN,
            });
            throw new CircuitBreakerOpenError(this.nextAttemptTime ?? new Date());
        }
        this.halfOpenRequests++;
        try {
            const result = await operation();
            this.recordSuccess();
            return result;
        }
        catch (error) {
            this.recordFailure(error instanceof Error ? error : new Error(String(error)));
            throw error;
        }
    }
    recordSuccess() {
        this.successes++;
        this.consecutiveSuccesses++;
        this.consecutiveFailures = 0;
        this.lastSuccessTime = new Date();
        this.emitEvent({
            type: "success",
            timestamp: new Date(),
            consecutiveSuccesses: this.consecutiveSuccesses,
        });
        if (this.state === CircuitBreakerState.HALF_OPEN &&
            this.consecutiveSuccesses >= this.config.successThreshold) {
            this.transitionTo(CircuitBreakerState.CLOSED);
        }
    }
    recordFailure(error) {
        this.failures++;
        this.consecutiveFailures++;
        this.consecutiveSuccesses = 0;
        this.lastFailureTime = new Date();
        this.failureTimestamps.push(new Date());
        // 清理监控窗口外的旧失败时间戳
        this.pruneFailureTimestamps();
        this.emitEvent({
            type: "failure",
            timestamp: new Date(),
            error,
            consecutiveFailures: this.consecutiveFailures,
        });
        if (this.state === CircuitBreakerState.HALF_OPEN) {
            this.transitionTo(CircuitBreakerState.OPEN);
        }
        else if (this.failuresInWindow() >= this.config.failureThreshold) {
            this.transitionTo(CircuitBreakerState.OPEN);
        }
    }
    /**
     * 计算监控窗口内的失败次数
     */
    failuresInWindow() {
        return this.failureTimestamps.length;
    }
    /**
     * 清理监控窗口外的旧失败时间戳
     */
    pruneFailureTimestamps() {
        if (this.config.monitoringWindowMs <= 0) {
            return;
        }
        const cutoff = Date.now() - this.config.monitoringWindowMs;
        let pruneIndex = 0;
        // 找到第一个在窗口内的索引
        while (pruneIndex < this.failureTimestamps.length &&
            (this.failureTimestamps[pruneIndex]?.getTime() ?? 0) < cutoff) {
            pruneIndex++;
        }
        // 移除窗口外的条目
        if (pruneIndex > 0) {
            this.failureTimestamps.splice(0, pruneIndex);
        }
    }
    transitionTo(newState) {
        const previousState = this.state;
        if (previousState === newState) {
            return;
        }
        this.state = newState;
        switch (newState) {
            case CircuitBreakerState.OPEN:
                this.nextAttemptTime = new Date(Date.now() + this.config.timeoutMs);
                this.halfOpenRequests = 0;
                break;
            case CircuitBreakerState.HALF_OPEN:
                this.halfOpenRequests = 0;
                break;
            case CircuitBreakerState.CLOSED:
                this.consecutiveFailures = 0;
                this.consecutiveSuccesses = 0;
                this.halfOpenRequests = 0;
                this.nextAttemptTime = undefined;
                this.failureTimestamps.length = 0;
                break;
            default: {
                const _exhaustive = newState;
                throw new Error(`未知断路器状态: ${JSON.stringify(_exhaustive)}`);
            }
        }
        this.emitEvent({
            type: "stateChange",
            timestamp: new Date(),
            fromState: previousState,
            toState: newState,
        });
    }
    tryTransitionToHalfOpen() {
        if (this.state !== CircuitBreakerState.OPEN) {
            return;
        }
        if (this.nextAttemptTime === undefined) {
            return;
        }
        if (Date.now() >= this.nextAttemptTime.getTime()) {
            this.transitionTo(CircuitBreakerState.HALF_OPEN);
        }
    }
    emitEvent(event) {
        for (const listener of this.eventListeners) {
            listener(event);
        }
    }
}
// ── 工厂函数 ──────────────────────────────────────────────
/**
 * 创建断路器实例
 */
export const createCircuitBreaker = (config) => {
    const fullConfig = {
        ...DEFAULT_CIRCUIT_BREAKER_CONFIG,
        ...config,
    };
    return new CircuitBreaker(fullConfig);
};
/**
 * 创建带有日志的断路器实例
 *
 * 自动监听断路器事件并通过提供的日志器输出。
 */
export const createCircuitBreakerWithLogging = (logger, config) => {
    const breaker = createCircuitBreaker(config);
    breaker.addEventListener((event) => {
        switch (event.type) {
            case "stateChange":
                logger.warn(`断路器状态变更: ${event.fromState} -> ${event.toState}`);
                break;
            case "failure":
                logger.error(`断路器记录失败: ${event.error.message} (连续失败: ${event.consecutiveFailures})`);
                break;
            case "success":
                logger.info(`断路器记录成功 (连续成功: ${event.consecutiveSuccesses})`);
                break;
            case "rejected":
                logger.warn(`断路器拒绝请求 (状态: ${event.state})`);
                break;
            default: {
                const _exhaustive = event;
                throw new Error(`未知断路器事件类型: ${JSON.stringify(_exhaustive)}`);
            }
        }
    });
    return breaker;
};
//# sourceMappingURL=circuit-breaker.js.map