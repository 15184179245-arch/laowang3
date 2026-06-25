/**
 * 老王3.0 容错机制集成模块
 *
 * 整合重试（retry）、断路器（circuit-breaker）、降级（fallback）三种容错策略，
 * 提供统一的容错执行接口，支持7种组合模式。
 *
 * 功能特性：
 * - 7种容错模式（仅重试、仅断路器、仅降级、重试+断路器、重试+降级、断路器+降级、全量）
 * - 统一的容错配置
 * - 容错策略组合（重试 + 断路器 + 降级）
 * - 容错执行器
 * - 容错统计（跨机制聚合）
 * - 容错事件通知
 *
 * @example
 * ```typescript
 * import { createResilienceExecutor, ResilienceMode } from './resilience'
 *
 * const executor = createResilienceExecutor({
 *   mode: 'full',
 *   retry: { maxAttempts: 3, baseDelayMs: 1000, strategy: 'exponential' },
 *   circuitBreaker: { failureThreshold: 5, timeoutMs: 30_000 },
 *   fallback: { strategy: 'default', defaultValue: 'fallback-value' },
 *   onEvent: (event) => console.log('容错事件:', event),
 * })
 *
 * const result = await executor.execute(() => fetchFromAPI())
 * ```
 */
import { z } from "zod";
import { retry, DEFAULT_RETRY_CONFIG } from "./retry";
import { CircuitBreaker, CircuitBreakerOpenError, DEFAULT_CIRCUIT_BREAKER_CONFIG, } from "./circuit-breaker";
import { FallbackManager, createFallbackManager } from "./fallback";
import { CircuitState } from "./fallback-types";
// ── 容错模式 ──────────────────────────────────────────────────
/** 容错模式常量 */
export const ResilienceMode = {
    /** 仅重试 */
    RETRY_ONLY: "retry-only",
    /** 仅断路器 */
    CIRCUIT_BREAKER_ONLY: "circuit-breaker-only",
    /** 仅降级 */
    FALLBACK_ONLY: "fallback-only",
    /** 重试 + 断路器 */
    RETRY_CIRCUIT_BREAKER: "retry-circuit-breaker",
    /** 重试 + 降级 */
    RETRY_FALLBACK: "retry-fallback",
    /** 断路器 + 降级 */
    CIRCUIT_BREAKER_FALLBACK: "circuit-breaker-fallback",
    /** 重试 + 断路器 + 降级（全量） */
    FULL: "full",
};
// ── Zod Schema ────────────────────────────────────────────────
/** ResilienceMode 枚举 Schema */
export const ResilienceModeSchema = z.enum([
    ResilienceMode.RETRY_ONLY,
    ResilienceMode.CIRCUIT_BREAKER_ONLY,
    ResilienceMode.FALLBACK_ONLY,
    ResilienceMode.RETRY_CIRCUIT_BREAKER,
    ResilienceMode.RETRY_FALLBACK,
    ResilienceMode.CIRCUIT_BREAKER_FALLBACK,
    ResilienceMode.FULL,
]);
/** 容错配置 Schema — 用于运行时校验 */
export const ResilienceConfigSchema = z.object({
    mode: ResilienceModeSchema,
    retry: z
        .object({
        maxAttempts: z.number().int().min(1).max(100),
        baseDelayMs: z.number().min(0),
        maxDelayMs: z.number().min(0),
        backoffMultiplier: z.number().min(1),
        jitterFactor: z.number().min(0).max(1),
        strategy: z.enum(["exponential", "fixed", "linear", "random"]),
    })
        .partial()
        .optional(),
    circuitBreaker: z
        .object({
        failureThreshold: z.number().int().min(1),
        successThreshold: z.number().int().min(1),
        timeoutMs: z.number().int().min(0),
        monitoringWindowMs: z.number().int().min(0),
        halfOpenMaxRequests: z.number().int().min(1),
    })
        .partial()
        .optional(),
    enableMetrics: z.boolean().optional(),
    enableEvents: z.boolean().optional(),
});
// ── 容错事件类型 ──────────────────────────────────────────────
/** 容错事件类型常量 */
export const ResilienceEventType = {
    RETRY: "retry",
    CIRCUIT_BREAKER: "circuit-breaker",
    FALLBACK: "fallback",
    SUCCESS: "success",
    FAILURE: "failure",
};
/** 默认容错配置 */
export const DEFAULT_RESILIENCE_CONFIG = {
    mode: ResilienceMode.RETRY_ONLY,
    enableMetrics: true,
    enableEvents: true,
};
// ── 工具函数 ──────────────────────────────────────────────────
/** 检查模式是否包含重试 */
const modeHasRetry = (mode) => mode === ResilienceMode.RETRY_ONLY ||
    mode === ResilienceMode.RETRY_CIRCUIT_BREAKER ||
    mode === ResilienceMode.RETRY_FALLBACK ||
    mode === ResilienceMode.FULL;
/** 检查模式是否包含断路器 */
const modeHasCircuitBreaker = (mode) => mode === ResilienceMode.CIRCUIT_BREAKER_ONLY ||
    mode === ResilienceMode.RETRY_CIRCUIT_BREAKER ||
    mode === ResilienceMode.CIRCUIT_BREAKER_FALLBACK ||
    mode === ResilienceMode.FULL;
/** 检查模式是否包含降级 */
const modeHasFallback = (mode) => mode === ResilienceMode.FALLBACK_ONLY ||
    mode === ResilienceMode.RETRY_FALLBACK ||
    mode === ResilienceMode.CIRCUIT_BREAKER_FALLBACK ||
    mode === ResilienceMode.FULL;
// ── 容错执行器 ────────────────────────────────────────────────
/**
 * 容错执行器
 *
 * 整合重试、断路器、降级三种容错机制，提供统一的执行接口。
 * 支持7种组合模式，自动根据配置选择合适的容错策略。
 */
export class ResilienceExecutor {
    config;
    circuitBreaker;
    fallbackManager;
    eventListeners = [];
    // 统计数据
    totalRequests = 0;
    successfulRequests = 0;
    failedRequests = 0;
    retries = 0;
    circuitBreakerRejects = 0;
    fallbacksUsed = 0;
    totalResponseTime = 0;
    constructor(config = {}) {
        this.config = {
            ...DEFAULT_RESILIENCE_CONFIG,
            ...config,
        };
        // 根据模式初始化组件
        if (modeHasCircuitBreaker(this.config.mode)) {
            this.circuitBreaker = new CircuitBreaker({
                ...DEFAULT_CIRCUIT_BREAKER_CONFIG,
                ...this.config.circuitBreaker,
            });
        }
        if (modeHasFallback(this.config.mode)) {
            this.fallbackManager = createFallbackManager();
        }
        // 注册事件回调
        if (this.config.onEvent !== undefined) {
            this.eventListeners.push(this.config.onEvent);
        }
        // 配置校验
        ResilienceConfigSchema.parse({
            mode: this.config.mode,
            retry: this.config.retry,
            circuitBreaker: this.config.circuitBreaker,
            enableMetrics: this.config.enableMetrics,
            enableEvents: this.config.enableEvents,
        });
    }
    /**
     * 执行带容错保护的异步操作
     *
     * @param fn - 要执行的异步函数
     * @returns 包含完整容错信息的执行结果
     */
    async execute(fn) {
        const startTime = Date.now();
        this.totalRequests++;
        const emitEvent = (type, details) => {
            if (this.config.enableEvents !== false) {
                const event = {
                    type,
                    timestamp: new Date(),
                    details,
                };
                for (const listener of this.eventListeners) {
                    listener(event);
                }
            }
        };
        try {
            let result;
            switch (this.config.mode) {
                case ResilienceMode.RETRY_ONLY:
                    result = await this.executeWithRetryOnly(fn, emitEvent);
                    break;
                case ResilienceMode.CIRCUIT_BREAKER_ONLY:
                    result = await this.executeWithCircuitBreakerOnly(fn, emitEvent);
                    break;
                case ResilienceMode.FALLBACK_ONLY:
                    result = await this.executeWithFallbackOnly(fn, emitEvent);
                    break;
                case ResilienceMode.RETRY_CIRCUIT_BREAKER:
                    result = await this.executeWithRetryCircuitBreaker(fn, emitEvent);
                    break;
                case ResilienceMode.RETRY_FALLBACK:
                    result = await this.executeWithRetryFallback(fn, emitEvent);
                    break;
                case ResilienceMode.CIRCUIT_BREAKER_FALLBACK:
                    result = await this.executeWithCircuitBreakerFallback(fn, emitEvent);
                    break;
                case ResilienceMode.FULL:
                    result = await this.executeWithFull(fn, emitEvent);
                    break;
                default: {
                    const _exhaustive = this.config.mode;
                    throw new Error(`未知容错模式: ${_exhaustive}`);
                }
            }
            const durationMs = Date.now() - startTime;
            this.successfulRequests++;
            this.totalResponseTime += durationMs;
            emitEvent(ResilienceEventType.SUCCESS, {
                mode: this.config.mode,
                durationMs,
            });
            return {
                success: true,
                value: result,
                error: undefined,
                mode: this.config.mode,
                retryResult: undefined,
                circuitBreakerStats: this.circuitBreaker?.getStats(),
                fallbackResult: undefined,
                durationMs,
                timestamp: new Date(),
            };
        }
        catch (error) {
            const durationMs = Date.now() - startTime;
            const normalizedError = error instanceof Error ? error : new Error(String(error));
            this.failedRequests++;
            this.totalResponseTime += durationMs;
            emitEvent(ResilienceEventType.FAILURE, {
                mode: this.config.mode,
                error: normalizedError.message,
                durationMs,
            });
            return {
                success: false,
                value: undefined,
                error: normalizedError,
                mode: this.config.mode,
                retryResult: undefined,
                circuitBreakerStats: this.circuitBreaker?.getStats(),
                fallbackResult: undefined,
                durationMs,
                timestamp: new Date(),
            };
        }
    }
    /**
     * 获取容错统计信息
     */
    getStats() {
        return {
            totalRequests: this.totalRequests,
            successfulRequests: this.successfulRequests,
            failedRequests: this.failedRequests,
            retries: this.retries,
            circuitBreakerRejects: this.circuitBreakerRejects,
            fallbacksUsed: this.fallbacksUsed,
            averageResponseTime: this.totalRequests > 0 ? this.totalResponseTime / this.totalRequests : 0,
        };
    }
    /**
     * 获取断路器统计信息（如果启用了断路器）
     */
    getCircuitBreakerStats() {
        return this.circuitBreaker?.getStats();
    }
    /**
     * 获取当前容错配置
     */
    getConfig() {
        return { ...this.config };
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
     * 重置断路器状态（如果启用了断路器）
     */
    resetCircuitBreaker() {
        this.circuitBreaker?.reset();
    }
    /**
     * 重置所有统计数据
     */
    resetStats() {
        this.totalRequests = 0;
        this.successfulRequests = 0;
        this.failedRequests = 0;
        this.retries = 0;
        this.circuitBreakerRejects = 0;
        this.fallbacksUsed = 0;
        this.totalResponseTime = 0;
    }
    // ── 私有执行方法 ──────────────────────────────────────────
    /** 仅重试模式 */
    async executeWithRetryOnly(fn, emitEvent) {
        const retryConfig = {
            ...DEFAULT_RETRY_CONFIG,
            ...this.config.retry,
            onRetry: (context) => {
                this.retries++;
                emitEvent(ResilienceEventType.RETRY, {
                    attempt: context.attempt,
                    error: context.error.message,
                    delayMs: context.delayMs,
                });
                this.config.retry?.onRetry?.(context);
            },
        };
        const result = await retry(fn, retryConfig);
        if (!result.success) {
            throw result.error ?? new Error("重试失败");
        }
        return result.value;
    }
    /** 仅断路器模式 */
    async executeWithCircuitBreakerOnly(fn, emitEvent) {
        try {
            return await this.circuitBreaker.execute(fn);
        }
        catch (error) {
            if (error instanceof CircuitBreakerOpenError) {
                this.circuitBreakerRejects++;
                emitEvent(ResilienceEventType.CIRCUIT_BREAKER, {
                    state: "open",
                    nextAttemptTime: error.nextAttemptTime.toISOString(),
                });
            }
            throw error;
        }
    }
    /** 仅降级模式 */
    async executeWithFallbackOnly(fn, emitEvent) {
        try {
            return await fn();
        }
        catch (error) {
            if (this.config.fallback !== undefined) {
                const fallbackResult = await this.fallbackManager.execute(this.config.fallback, { error: error instanceof Error ? error : new Error(String(error)) });
                if (fallbackResult.used) {
                    this.fallbacksUsed++;
                    emitEvent(ResilienceEventType.FALLBACK, {
                        strategy: fallbackResult.strategy,
                        reason: fallbackResult.reason,
                    });
                    return fallbackResult.value;
                }
            }
            throw error;
        }
    }
    /** 重试 + 断路器模式 */
    async executeWithRetryCircuitBreaker(fn, emitEvent) {
        const retryConfig = {
            ...DEFAULT_RETRY_CONFIG,
            ...this.config.retry,
            isRetryable: (error) => {
                // 断路器打开错误不可重试
                if (error instanceof CircuitBreakerOpenError) {
                    return false;
                }
                return this.config.retry?.isRetryable?.(error) ?? true;
            },
            onRetry: (context) => {
                this.retries++;
                emitEvent(ResilienceEventType.RETRY, {
                    attempt: context.attempt,
                    error: context.error.message,
                    delayMs: context.delayMs,
                });
                this.config.retry?.onRetry?.(context);
            },
        };
        const result = await retry(() => this.circuitBreaker.execute(fn), retryConfig);
        if (!result.success) {
            if (result.error instanceof CircuitBreakerOpenError) {
                this.circuitBreakerRejects++;
                emitEvent(ResilienceEventType.CIRCUIT_BREAKER, {
                    state: "open",
                    nextAttemptTime: result.error.nextAttemptTime.toISOString(),
                });
            }
            throw result.error ?? new Error("重试+断路器失败");
        }
        return result.value;
    }
    /** 重试 + 降级模式 */
    async executeWithRetryFallback(fn, emitEvent) {
        const retryConfig = {
            ...DEFAULT_RETRY_CONFIG,
            ...this.config.retry,
            onRetry: (context) => {
                this.retries++;
                emitEvent(ResilienceEventType.RETRY, {
                    attempt: context.attempt,
                    error: context.error.message,
                    delayMs: context.delayMs,
                });
                this.config.retry?.onRetry?.(context);
            },
        };
        try {
            const result = await retry(fn, retryConfig);
            if (!result.success) {
                throw result.error ?? new Error("重试失败");
            }
            return result.value;
        }
        catch (error) {
            if (this.config.fallback !== undefined) {
                const fallbackResult = await this.fallbackManager.execute(this.config.fallback, { error: error instanceof Error ? error : new Error(String(error)) });
                if (fallbackResult.used) {
                    this.fallbacksUsed++;
                    emitEvent(ResilienceEventType.FALLBACK, {
                        strategy: fallbackResult.strategy,
                        reason: fallbackResult.reason,
                    });
                    return fallbackResult.value;
                }
            }
            throw error;
        }
    }
    /** 断路器 + 降级模式 */
    async executeWithCircuitBreakerFallback(fn, emitEvent) {
        try {
            return await this.circuitBreaker.execute(fn);
        }
        catch (error) {
            if (error instanceof CircuitBreakerOpenError) {
                this.circuitBreakerRejects++;
                emitEvent(ResilienceEventType.CIRCUIT_BREAKER, {
                    state: "open",
                    nextAttemptTime: error.nextAttemptTime.toISOString(),
                });
            }
            if (this.config.fallback !== undefined) {
                const fallbackResult = await this.fallbackManager.execute(this.config.fallback, { error: error instanceof Error ? error : new Error(String(error)) });
                if (fallbackResult.used) {
                    this.fallbacksUsed++;
                    emitEvent(ResilienceEventType.FALLBACK, {
                        strategy: fallbackResult.strategy,
                        reason: fallbackResult.reason,
                    });
                    return fallbackResult.value;
                }
            }
            throw error;
        }
    }
    /** 全量模式（重试 + 断路器 + 降级） */
    async executeWithFull(fn, emitEvent) {
        const retryConfig = {
            ...DEFAULT_RETRY_CONFIG,
            ...this.config.retry,
            isRetryable: (error) => {
                // 断路器打开错误不可重试
                if (error instanceof CircuitBreakerOpenError) {
                    return false;
                }
                return this.config.retry?.isRetryable?.(error) ?? true;
            },
            onRetry: (context) => {
                this.retries++;
                emitEvent(ResilienceEventType.RETRY, {
                    attempt: context.attempt,
                    error: context.error.message,
                    delayMs: context.delayMs,
                });
                this.config.retry?.onRetry?.(context);
            },
        };
        try {
            const result = await retry(() => this.circuitBreaker.execute(fn), retryConfig);
            if (!result.success) {
                throw result.error ?? new Error("重试失败");
            }
            return result.value;
        }
        catch (error) {
            if (error instanceof CircuitBreakerOpenError) {
                this.circuitBreakerRejects++;
                emitEvent(ResilienceEventType.CIRCUIT_BREAKER, {
                    state: "open",
                    nextAttemptTime: error.nextAttemptTime.toISOString(),
                });
            }
            if (this.config.fallback !== undefined) {
                const fallbackResult = await this.fallbackManager.execute(this.config.fallback, { error: error instanceof Error ? error : new Error(String(error)) });
                if (fallbackResult.used) {
                    this.fallbacksUsed++;
                    emitEvent(ResilienceEventType.FALLBACK, {
                        strategy: fallbackResult.strategy,
                        reason: fallbackResult.reason,
                    });
                    return fallbackResult.value;
                }
            }
            throw error;
        }
    }
}
// ── 工厂函数 ──────────────────────────────────────────────────
/**
 * 创建容错执行器实例
 *
 * @param config - 容错配置（可选）
 * @returns 容错执行器实例
 */
export const createResilienceExecutor = (config) => new ResilienceExecutor(config);
/**
 * 创建带日志的容错执行器实例
 *
 * 自动监听容错事件并通过提供的日志器输出。
 */
export const createResilienceExecutorWithLogging = (logger, config) => {
    const executor = new ResilienceExecutor(config);
    executor.addEventListener((event) => {
        switch (event.type) {
            case ResilienceEventType.RETRY:
                logger.warn("容错重试", {
                    attempt: event.details["attempt"],
                    error: event.details["error"],
                    delayMs: event.details["delayMs"],
                });
                break;
            case ResilienceEventType.CIRCUIT_BREAKER:
                logger.warn("断路器触发", {
                    state: event.details["state"],
                    nextAttemptTime: event.details["nextAttemptTime"],
                });
                break;
            case ResilienceEventType.FALLBACK:
                logger.warn("降级策略触发", {
                    strategy: event.details["strategy"],
                    reason: event.details["reason"],
                });
                break;
            case ResilienceEventType.SUCCESS:
                logger.info("容错执行成功", {
                    mode: event.details["mode"],
                    durationMs: event.details["durationMs"],
                });
                break;
            case ResilienceEventType.FAILURE:
                logger.error("容错执行失败", {
                    mode: event.details["mode"],
                    error: event.details["error"],
                    durationMs: event.details["durationMs"],
                });
                break;
            default: {
                const _exhaustive = event.type;
                throw new Error(`未知容错事件类型: ${_exhaustive}`);
            }
        }
    });
    return executor;
};
// ── 预设配置工厂 ──────────────────────────────────────────────
/** 仅重试模式预设配置 */
export const retryOnlyConfig = (overrides = {}) => ({
    mode: ResilienceMode.RETRY_ONLY,
    retry: { ...DEFAULT_RETRY_CONFIG, ...overrides },
});
/** 仅断路器模式预设配置 */
export const circuitBreakerOnlyConfig = (overrides = {}) => ({
    mode: ResilienceMode.CIRCUIT_BREAKER_ONLY,
    circuitBreaker: { ...DEFAULT_CIRCUIT_BREAKER_CONFIG, ...overrides },
});
/** 仅降级模式预设配置 */
export const fallbackOnlyConfig = (fallback) => ({
    mode: ResilienceMode.FALLBACK_ONLY,
    fallback,
});
/** 重试 + 断路器模式预设配置 */
export const retryCircuitBreakerConfig = (retryOverrides = {}, circuitBreakerOverrides = {}) => ({
    mode: ResilienceMode.RETRY_CIRCUIT_BREAKER,
    retry: { ...DEFAULT_RETRY_CONFIG, ...retryOverrides },
    circuitBreaker: { ...DEFAULT_CIRCUIT_BREAKER_CONFIG, ...circuitBreakerOverrides },
});
/** 重试 + 降级模式预设配置 */
export const retryFallbackConfig = (fallback, retryOverrides = {}) => ({
    mode: ResilienceMode.RETRY_FALLBACK,
    retry: { ...DEFAULT_RETRY_CONFIG, ...retryOverrides },
    fallback,
});
/** 断路器 + 降级模式预设配置 */
export const circuitBreakerFallbackConfig = (fallback, circuitBreakerOverrides = {}) => ({
    mode: ResilienceMode.CIRCUIT_BREAKER_FALLBACK,
    circuitBreaker: { ...DEFAULT_CIRCUIT_BREAKER_CONFIG, ...circuitBreakerOverrides },
    fallback,
});
/** 全量模式预设配置 */
export const fullResilienceConfig = (fallback, retryOverrides = {}, circuitBreakerOverrides = {}) => ({
    mode: ResilienceMode.FULL,
    retry: { ...DEFAULT_RETRY_CONFIG, ...retryOverrides },
    circuitBreaker: { ...DEFAULT_CIRCUIT_BREAKER_CONFIG, ...circuitBreakerOverrides },
    fallback,
});
//# sourceMappingURL=resilience.js.map