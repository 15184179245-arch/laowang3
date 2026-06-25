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
import type { RetryConfig, RetryResult } from "./retry";
import type { CircuitBreakerConfig, CircuitBreakerStats } from "./circuit-breaker";
import type { FallbackConfig, FallbackResult } from "./fallback";
/** 容错模式常量 */
export declare const ResilienceMode: {
    /** 仅重试 */
    readonly RETRY_ONLY: "retry-only";
    /** 仅断路器 */
    readonly CIRCUIT_BREAKER_ONLY: "circuit-breaker-only";
    /** 仅降级 */
    readonly FALLBACK_ONLY: "fallback-only";
    /** 重试 + 断路器 */
    readonly RETRY_CIRCUIT_BREAKER: "retry-circuit-breaker";
    /** 重试 + 降级 */
    readonly RETRY_FALLBACK: "retry-fallback";
    /** 断路器 + 降级 */
    readonly CIRCUIT_BREAKER_FALLBACK: "circuit-breaker-fallback";
    /** 重试 + 断路器 + 降级（全量） */
    readonly FULL: "full";
};
export type ResilienceMode = (typeof ResilienceMode)[keyof typeof ResilienceMode];
/** ResilienceMode 枚举 Schema */
export declare const ResilienceModeSchema: z.ZodEnum<["retry-only", "circuit-breaker-only", "fallback-only", "retry-circuit-breaker", "retry-fallback", "circuit-breaker-fallback", "full"]>;
/** 容错配置 Schema — 用于运行时校验 */
export declare const ResilienceConfigSchema: z.ZodObject<{
    mode: z.ZodEnum<["retry-only", "circuit-breaker-only", "fallback-only", "retry-circuit-breaker", "retry-fallback", "circuit-breaker-fallback", "full"]>;
    retry: z.ZodOptional<z.ZodObject<{
        maxAttempts: z.ZodOptional<z.ZodNumber>;
        baseDelayMs: z.ZodOptional<z.ZodNumber>;
        maxDelayMs: z.ZodOptional<z.ZodNumber>;
        backoffMultiplier: z.ZodOptional<z.ZodNumber>;
        jitterFactor: z.ZodOptional<z.ZodNumber>;
        strategy: z.ZodOptional<z.ZodEnum<["exponential", "fixed", "linear", "random"]>>;
    }, "strip", z.ZodTypeAny, {
        maxAttempts?: number | undefined;
        baseDelayMs?: number | undefined;
        maxDelayMs?: number | undefined;
        backoffMultiplier?: number | undefined;
        jitterFactor?: number | undefined;
        strategy?: "exponential" | "fixed" | "linear" | "random" | undefined;
    }, {
        maxAttempts?: number | undefined;
        baseDelayMs?: number | undefined;
        maxDelayMs?: number | undefined;
        backoffMultiplier?: number | undefined;
        jitterFactor?: number | undefined;
        strategy?: "exponential" | "fixed" | "linear" | "random" | undefined;
    }>>;
    circuitBreaker: z.ZodOptional<z.ZodObject<{
        failureThreshold: z.ZodOptional<z.ZodNumber>;
        successThreshold: z.ZodOptional<z.ZodNumber>;
        timeoutMs: z.ZodOptional<z.ZodNumber>;
        monitoringWindowMs: z.ZodOptional<z.ZodNumber>;
        halfOpenMaxRequests: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        failureThreshold?: number | undefined;
        successThreshold?: number | undefined;
        timeoutMs?: number | undefined;
        monitoringWindowMs?: number | undefined;
        halfOpenMaxRequests?: number | undefined;
    }, {
        failureThreshold?: number | undefined;
        successThreshold?: number | undefined;
        timeoutMs?: number | undefined;
        monitoringWindowMs?: number | undefined;
        halfOpenMaxRequests?: number | undefined;
    }>>;
    enableMetrics: z.ZodOptional<z.ZodBoolean>;
    enableEvents: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    mode: "retry-only" | "circuit-breaker-only" | "fallback-only" | "retry-circuit-breaker" | "retry-fallback" | "circuit-breaker-fallback" | "full";
    retry?: {
        maxAttempts?: number | undefined;
        baseDelayMs?: number | undefined;
        maxDelayMs?: number | undefined;
        backoffMultiplier?: number | undefined;
        jitterFactor?: number | undefined;
        strategy?: "exponential" | "fixed" | "linear" | "random" | undefined;
    } | undefined;
    circuitBreaker?: {
        failureThreshold?: number | undefined;
        successThreshold?: number | undefined;
        timeoutMs?: number | undefined;
        monitoringWindowMs?: number | undefined;
        halfOpenMaxRequests?: number | undefined;
    } | undefined;
    enableMetrics?: boolean | undefined;
    enableEvents?: boolean | undefined;
}, {
    mode: "retry-only" | "circuit-breaker-only" | "fallback-only" | "retry-circuit-breaker" | "retry-fallback" | "circuit-breaker-fallback" | "full";
    retry?: {
        maxAttempts?: number | undefined;
        baseDelayMs?: number | undefined;
        maxDelayMs?: number | undefined;
        backoffMultiplier?: number | undefined;
        jitterFactor?: number | undefined;
        strategy?: "exponential" | "fixed" | "linear" | "random" | undefined;
    } | undefined;
    circuitBreaker?: {
        failureThreshold?: number | undefined;
        successThreshold?: number | undefined;
        timeoutMs?: number | undefined;
        monitoringWindowMs?: number | undefined;
        halfOpenMaxRequests?: number | undefined;
    } | undefined;
    enableMetrics?: boolean | undefined;
    enableEvents?: boolean | undefined;
}>;
/** 容错事件类型常量 */
export declare const ResilienceEventType: {
    readonly RETRY: "retry";
    readonly CIRCUIT_BREAKER: "circuit-breaker";
    readonly FALLBACK: "fallback";
    readonly SUCCESS: "success";
    readonly FAILURE: "failure";
};
export type ResilienceEventType = (typeof ResilienceEventType)[keyof typeof ResilienceEventType];
/** 容错事件 */
export interface ResilienceEvent {
    readonly type: ResilienceEventType;
    readonly timestamp: Date;
    readonly details: Readonly<Record<string, unknown>>;
}
/** 容错事件监听器 */
export type ResilienceEventListener = (event: ResilienceEvent) => void;
/** 容错统计信息 */
export interface ResilienceStats {
    readonly totalRequests: number;
    readonly successfulRequests: number;
    readonly failedRequests: number;
    readonly retries: number;
    readonly circuitBreakerRejects: number;
    readonly fallbacksUsed: number;
    readonly averageResponseTime: number;
}
/** 容错执行结果 */
export interface ResilienceResult<T> {
    readonly success: boolean;
    readonly value: T | undefined;
    readonly error: Error | undefined;
    readonly mode: ResilienceMode;
    readonly retryResult: RetryResult<T> | undefined;
    readonly circuitBreakerStats: CircuitBreakerStats | undefined;
    readonly fallbackResult: FallbackResult<T> | undefined;
    readonly durationMs: number;
    readonly timestamp: Date;
}
/** 容错配置 */
export interface ResilienceConfig {
    /** 容错模式 */
    readonly mode: ResilienceMode;
    /** 重试配置（可选，用于 retry-only / retry-circuit-breaker / retry-fallback / full 模式） */
    readonly retry?: Partial<RetryConfig> | undefined;
    /** 断路器配置（可选，用于 circuit-breaker-only / retry-circuit-breaker / circuit-breaker-fallback / full 模式） */
    readonly circuitBreaker?: Partial<CircuitBreakerConfig> | undefined;
    /** 降级配置（可选，用于 fallback-only / retry-fallback / circuit-breaker-fallback / full 模式） */
    readonly fallback?: FallbackConfig | undefined;
    /** 容错事件回调 */
    readonly onEvent?: ResilienceEventListener | undefined;
    /** 启用统计收集（默认 true） */
    readonly enableMetrics?: boolean | undefined;
    /** 启用事件通知（默认 true） */
    readonly enableEvents?: boolean | undefined;
}
/** 默认容错配置 */
export declare const DEFAULT_RESILIENCE_CONFIG: Readonly<ResilienceConfig>;
/**
 * 容错执行器
 *
 * 整合重试、断路器、降级三种容错机制，提供统一的执行接口。
 * 支持7种组合模式，自动根据配置选择合适的容错策略。
 */
export declare class ResilienceExecutor {
    private readonly config;
    private readonly circuitBreaker;
    private readonly fallbackManager;
    private readonly eventListeners;
    private totalRequests;
    private successfulRequests;
    private failedRequests;
    private retries;
    private circuitBreakerRejects;
    private fallbacksUsed;
    private totalResponseTime;
    constructor(config?: Partial<ResilienceConfig>);
    /**
     * 执行带容错保护的异步操作
     *
     * @param fn - 要执行的异步函数
     * @returns 包含完整容错信息的执行结果
     */
    execute<T>(fn: () => Promise<T>): Promise<ResilienceResult<T>>;
    /**
     * 获取容错统计信息
     */
    getStats(): ResilienceStats;
    /**
     * 获取断路器统计信息（如果启用了断路器）
     */
    getCircuitBreakerStats(): CircuitBreakerStats | undefined;
    /**
     * 获取当前容错配置
     */
    getConfig(): ResilienceConfig;
    /**
     * 添加事件监听器
     */
    addEventListener(listener: ResilienceEventListener): void;
    /**
     * 移除事件监听器
     */
    removeEventListener(listener: ResilienceEventListener): void;
    /**
     * 重置断路器状态（如果启用了断路器）
     */
    resetCircuitBreaker(): void;
    /**
     * 重置所有统计数据
     */
    resetStats(): void;
    /** 仅重试模式 */
    private executeWithRetryOnly;
    /** 仅断路器模式 */
    private executeWithCircuitBreakerOnly;
    /** 仅降级模式 */
    private executeWithFallbackOnly;
    /** 重试 + 断路器模式 */
    private executeWithRetryCircuitBreaker;
    /** 重试 + 降级模式 */
    private executeWithRetryFallback;
    /** 断路器 + 降级模式 */
    private executeWithCircuitBreakerFallback;
    /** 全量模式（重试 + 断路器 + 降级） */
    private executeWithFull;
}
/**
 * 创建容错执行器实例
 *
 * @param config - 容错配置（可选）
 * @returns 容错执行器实例
 */
export declare const createResilienceExecutor: (config?: Partial<ResilienceConfig>) => ResilienceExecutor;
/**
 * 创建带日志的容错执行器实例
 *
 * 自动监听容错事件并通过提供的日志器输出。
 */
export declare const createResilienceExecutorWithLogging: (logger: {
    readonly info: (msg: string, meta?: Record<string, unknown>) => void;
    readonly warn: (msg: string, meta?: Record<string, unknown>) => void;
    readonly error: (msg: string, meta?: Record<string, unknown>) => void;
}, config?: Partial<ResilienceConfig>) => ResilienceExecutor;
/** 仅重试模式预设配置 */
export declare const retryOnlyConfig: (overrides?: Partial<RetryConfig>) => ResilienceConfig;
/** 仅断路器模式预设配置 */
export declare const circuitBreakerOnlyConfig: (overrides?: Partial<CircuitBreakerConfig>) => ResilienceConfig;
/** 仅降级模式预设配置 */
export declare const fallbackOnlyConfig: (fallback: FallbackConfig) => ResilienceConfig;
/** 重试 + 断路器模式预设配置 */
export declare const retryCircuitBreakerConfig: (retryOverrides?: Partial<RetryConfig>, circuitBreakerOverrides?: Partial<CircuitBreakerConfig>) => ResilienceConfig;
/** 重试 + 降级模式预设配置 */
export declare const retryFallbackConfig: (fallback: FallbackConfig, retryOverrides?: Partial<RetryConfig>) => ResilienceConfig;
/** 断路器 + 降级模式预设配置 */
export declare const circuitBreakerFallbackConfig: (fallback: FallbackConfig, circuitBreakerOverrides?: Partial<CircuitBreakerConfig>) => ResilienceConfig;
/** 全量模式预设配置 */
export declare const fullResilienceConfig: (fallback: FallbackConfig, retryOverrides?: Partial<RetryConfig>, circuitBreakerOverrides?: Partial<CircuitBreakerConfig>) => ResilienceConfig;
//# sourceMappingURL=resilience.d.ts.map