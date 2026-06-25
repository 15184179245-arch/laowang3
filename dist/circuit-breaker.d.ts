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
/** 断路器状态常量 */
export declare const CircuitBreakerState: {
    /** 关闭 — 正常处理请求 */
    readonly CLOSED: "closed";
    /** 打开 — 快速失败，返回降级响应 */
    readonly OPEN: "open";
    /** 半开 — 允许部分请求测试恢复 */
    readonly HALF_OPEN: "half-open";
};
export type CircuitBreakerState = (typeof CircuitBreakerState)[keyof typeof CircuitBreakerState];
/** CircuitBreakerState 枚举 Schema */
export declare const CircuitBreakerStateSchema: z.ZodEnum<["closed", "open", "half-open"]>;
/** 断路器配置 Schema — 用于运行时校验 */
export declare const CircuitBreakerConfigSchema: z.ZodObject<{
    /** 触发打开状态的连续失败次数阈值 */
    failureThreshold: z.ZodNumber;
    /** 从半开恢复到关闭状态的连续成功次数阈值 */
    successThreshold: z.ZodNumber;
    /** 打开状态持续时间（毫秒），超时后转为半开 */
    timeoutMs: z.ZodNumber;
    /** 统计时间窗口（毫秒），超出窗口的失败记录会被清理 */
    monitoringWindowMs: z.ZodNumber;
    /** 半开状态允许的最大并发请求数 */
    halfOpenMaxRequests: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    failureThreshold: number;
    successThreshold: number;
    timeoutMs: number;
    monitoringWindowMs: number;
    halfOpenMaxRequests: number;
}, {
    failureThreshold: number;
    successThreshold: number;
    timeoutMs: number;
    monitoringWindowMs: number;
    halfOpenMaxRequests: number;
}>;
/** 断路器配置 */
export interface CircuitBreakerConfig {
    /** 触发打开状态的连续失败次数阈值 */
    readonly failureThreshold: number;
    /** 从半开恢复到关闭状态的连续成功次数阈值 */
    readonly successThreshold: number;
    /** 打开状态持续时间（毫秒），超时后转为半开 */
    readonly timeoutMs: number;
    /** 统计时间窗口（毫秒），超出窗口的失败记录会被清理 */
    readonly monitoringWindowMs: number;
    /** 半开状态允许的最大并发请求数 */
    readonly halfOpenMaxRequests: number;
}
/** 默认断路器配置 */
export declare const DEFAULT_CIRCUIT_BREAKER_CONFIG: CircuitBreakerConfig;
/** 断路器统计信息 */
export interface CircuitBreakerStats {
    readonly state: CircuitBreakerState;
    readonly failures: number;
    readonly successes: number;
    readonly consecutiveFailures: number;
    readonly consecutiveSuccesses: number;
    readonly rejections: number;
    readonly lastFailureTime: Date | undefined;
    readonly lastSuccessTime: Date | undefined;
    readonly nextAttemptTime: Date | undefined;
    readonly totalRequests: number;
}
/** 断路器事件类型 */
export type CircuitBreakerEventType = "stateChange" | "failure" | "success" | "rejected";
/** 状态变更事件 */
export interface CircuitBreakerStateChangeEvent {
    readonly type: "stateChange";
    readonly timestamp: Date;
    readonly fromState: CircuitBreakerState;
    readonly toState: CircuitBreakerState;
}
/** 失败事件 */
export interface CircuitBreakerFailureEvent {
    readonly type: "failure";
    readonly timestamp: Date;
    readonly error: Error;
    readonly consecutiveFailures: number;
}
/** 成功事件 */
export interface CircuitBreakerSuccessEvent {
    readonly type: "success";
    readonly timestamp: Date;
    readonly consecutiveSuccesses: number;
}
/** 拒绝事件 */
export interface CircuitBreakerRejectedEvent {
    readonly type: "rejected";
    readonly timestamp: Date;
    readonly state: CircuitBreakerState;
}
/** 断路器事件联合类型 */
export type CircuitBreakerEvent = CircuitBreakerStateChangeEvent | CircuitBreakerFailureEvent | CircuitBreakerSuccessEvent | CircuitBreakerRejectedEvent;
/** 事件监听器类型 */
export type CircuitBreakerEventListener = (event: CircuitBreakerEvent) => void;
/** 断路器日志器接口 */
export interface CircuitBreakerLogger {
    readonly info: (msg: string) => void;
    readonly warn: (msg: string) => void;
    readonly error: (msg: string) => void;
}
/**
 * 断路器打开错误 — 当断路器处于打开状态时拒绝请求
 */
export declare class CircuitBreakerOpenError extends Error {
    readonly name: "CircuitBreakerOpenError";
    readonly nextAttemptTime: Date;
    constructor(nextAttemptTime: Date);
}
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
export declare class CircuitBreaker {
    private readonly config;
    private state;
    private failures;
    private successes;
    private consecutiveFailures;
    private consecutiveSuccesses;
    private rejections;
    private lastFailureTime;
    private lastSuccessTime;
    private nextAttemptTime;
    private halfOpenRequests;
    private readonly eventListeners;
    private readonly failureTimestamps;
    constructor(config?: CircuitBreakerConfig);
    /**
     * 获取当前断路器状态
     */
    getState(): CircuitBreakerState;
    /**
     * 获取断路器配置（只读快照）
     */
    getConfig(): CircuitBreakerConfig;
    /**
     * 获取断路器统计信息
     */
    getStats(): CircuitBreakerStats;
    /**
     * 添加事件监听器
     */
    addEventListener(listener: CircuitBreakerEventListener): void;
    /**
     * 移除事件监听器
     */
    removeEventListener(listener: CircuitBreakerEventListener): void;
    /**
     * 执行受断路器保护的操作
     *
     * - 关闭状态：正常执行，失败时计数
     * - 打开状态：快速失败，抛出 CircuitBreakerOpenError
     * - 半开状态：允许有限请求测试恢复
     */
    execute<T>(operation: () => Promise<T>): Promise<T>;
    /**
     * 手动重置断路器到关闭状态
     */
    reset(): void;
    private executeInClosedState;
    private executeInOpenState;
    private executeInHalfOpenState;
    private recordSuccess;
    private recordFailure;
    /**
     * 计算监控窗口内的失败次数
     */
    private failuresInWindow;
    /**
     * 清理监控窗口外的旧失败时间戳
     */
    private pruneFailureTimestamps;
    private transitionTo;
    private tryTransitionToHalfOpen;
    private emitEvent;
}
/**
 * 创建断路器实例
 */
export declare const createCircuitBreaker: (config?: Partial<CircuitBreakerConfig>) => CircuitBreaker;
/**
 * 创建带有日志的断路器实例
 *
 * 自动监听断路器事件并通过提供的日志器输出。
 */
export declare const createCircuitBreakerWithLogging: (logger: CircuitBreakerLogger, config?: Partial<CircuitBreakerConfig>) => CircuitBreaker;
//# sourceMappingURL=circuit-breaker.d.ts.map