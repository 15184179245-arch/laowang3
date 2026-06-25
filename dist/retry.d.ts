/**
 * 老王3.0 重试机制模块
 *
 * 提供类型安全的重试执行器，支持：
 * - 四种退避策略（指数、固定、线性、随机）
 * - 可配置重试条件（最大次数、间隔、退避因子、最大延迟）
 * - 可重试错误过滤（错误名称列表 + 自定义谓词）
 * - 重试回调通知
 * - 完整重试历史记录
 * - AbortSignal 超时控制
 */
import { z } from "zod";
/** 退避策略常量 */
export declare const BackoffStrategy: {
    /** 指数退避: delay = base * multiplier^(attempt-1) */
    readonly EXPONENTIAL: "exponential";
    /** 固定间隔: delay = base */
    readonly FIXED: "fixed";
    /** 线性退避: delay = base * attempt */
    readonly LINEAR: "linear";
    /** 随机抖动: delay = random(0, base * multiplier^(attempt-1)) */
    readonly RANDOM: "random";
};
export type BackoffStrategy = (typeof BackoffStrategy)[keyof typeof BackoffStrategy];
/** BackoffStrategy 枚举 Schema */
export declare const BackoffStrategySchema: z.ZodEnum<["exponential", "fixed", "linear", "random"]>;
/** 重试配置 Schema — 用于运行时校验 */
export declare const RetryConfigSchema: z.ZodObject<{
    maxAttempts: z.ZodNumber;
    baseDelayMs: z.ZodNumber;
    maxDelayMs: z.ZodNumber;
    backoffMultiplier: z.ZodNumber;
    jitterFactor: z.ZodNumber;
    strategy: z.ZodEnum<["exponential", "fixed", "linear", "random"]>;
    retryableErrors: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    isRetryable: z.ZodOptional<z.ZodFunction<z.ZodTuple<[z.ZodType<Error, z.ZodTypeDef, Error>], z.ZodUnknown>, z.ZodBoolean>>;
    onRetry: z.ZodOptional<z.ZodFunction<z.ZodTuple<[z.ZodObject<{
        attempt: z.ZodNumber;
        error: z.ZodType<Error, z.ZodTypeDef, Error>;
        delayMs: z.ZodNumber;
        totalElapsed: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        error: Error;
        attempt: number;
        delayMs: number;
        totalElapsed: number;
    }, {
        error: Error;
        attempt: number;
        delayMs: number;
        totalElapsed: number;
    }>], z.ZodUnknown>, z.ZodVoid>>;
}, "strip", z.ZodTypeAny, {
    maxAttempts: number;
    baseDelayMs: number;
    maxDelayMs: number;
    backoffMultiplier: number;
    jitterFactor: number;
    strategy: "exponential" | "fixed" | "linear" | "random";
    retryableErrors?: string[] | undefined;
    isRetryable?: ((args_0: Error, ...args: unknown[]) => boolean) | undefined;
    onRetry?: ((args_0: {
        error: Error;
        attempt: number;
        delayMs: number;
        totalElapsed: number;
    }, ...args: unknown[]) => void) | undefined;
}, {
    maxAttempts: number;
    baseDelayMs: number;
    maxDelayMs: number;
    backoffMultiplier: number;
    jitterFactor: number;
    strategy: "exponential" | "fixed" | "linear" | "random";
    retryableErrors?: string[] | undefined;
    isRetryable?: ((args_0: Error, ...args: unknown[]) => boolean) | undefined;
    onRetry?: ((args_0: {
        error: Error;
        attempt: number;
        delayMs: number;
        totalElapsed: number;
    }, ...args: unknown[]) => void) | undefined;
}>;
/** 重试上下文 — 传递给 onRetry 回调 */
export interface RetryContext {
    readonly attempt: number;
    readonly error: Error;
    readonly delayMs: number;
    readonly totalElapsed: number;
}
/** 单次重试尝试记录 */
export interface RetryAttempt {
    readonly attempt: number;
    readonly timestamp: Date;
    readonly error: Error | undefined;
    readonly delayMs: number;
    readonly durationMs: number;
}
/** 重试结果 */
export interface RetryResult<T> {
    readonly success: boolean;
    readonly value: T | undefined;
    readonly error: Error | undefined;
    readonly attempts: number;
    readonly totalDurationMs: number;
    readonly history: ReadonlyArray<RetryAttempt>;
}
/** 重试配置 */
export interface RetryConfig {
    /** 最大重试次数（含首次执行） */
    readonly maxAttempts: number;
    /** 基础延迟（毫秒） */
    readonly baseDelayMs: number;
    /** 最大延迟上限（毫秒） */
    readonly maxDelayMs: number;
    /** 退避乘数（用于指数/随机策略） */
    readonly backoffMultiplier: number;
    /** 抖动因子 0-1（仅随机策略生效，其他策略内部计算 jitter 时使用 0） */
    readonly jitterFactor: number;
    /** 退避策略 */
    readonly strategy: BackoffStrategy;
    /** 可重试的错误名称列表（error.name 匹配） */
    readonly retryableErrors?: ReadonlyArray<string> | undefined;
    /** 自定义可重试判断函数（优先级高于 retryableErrors） */
    readonly isRetryable?: ((error: Error) => boolean) | undefined;
    /** 每次重试时的回调 */
    readonly onRetry?: ((context: RetryContext) => void) | undefined;
    /** 超时控制信号 */
    readonly signal?: AbortSignal | undefined;
}
/** 默认重试配置 */
export declare const DEFAULT_RETRY_CONFIG: Readonly<RetryConfig>;
/**
 * 计算退避延迟。
 * 返回值已 clamp 至 [0, maxDelayMs] 区间。
 */
declare function calculateDelay(config: RetryConfig, attempt: number): number;
/**
 * 判断错误是否可重试。
 * 优先使用 isRetryable 自定义函数；否则按 retryableErrors 名称列表匹配。
 * 两者都未配置时默认所有错误可重试。
 */
declare function isRetryableError(config: RetryConfig, error: Error): boolean;
/**
 * 执行带重试的异步操作。
 *
 * @param fn - 要重试的异步函数
 * @param config - 重试配置（与 DEFAULT_RETRY_CONFIG 合并）
 * @returns 包含完整历史记录的重试结果
 *
 * @example
 * ```typescript
 * const result = await retry(
 *   () => fetch("https://api.example.com/data"),
 *   { maxAttempts: 5, baseDelayMs: 500, strategy: BackoffStrategy.EXPONENTIAL }
 * )
 * ```
 */
export declare function retry<T>(fn: () => Promise<T>, config?: Partial<RetryConfig>): Promise<RetryResult<T>>;
/** 创建指数退避重试配置 */
export declare const exponentialBackoff: (overrides?: Partial<RetryConfig>) => RetryConfig;
/** 创建固定间隔重试配置 */
export declare const fixedInterval: (overrides?: Partial<RetryConfig>) => RetryConfig;
/** 创建线性退避重试配置 */
export declare const linearBackoff: (overrides?: Partial<RetryConfig>) => RetryConfig;
/** 创建随机抖动重试配置 */
export declare const randomJitter: (overrides?: Partial<RetryConfig>) => RetryConfig;
export { calculateDelay as _calculateDelay, isRetryableError as _isRetryableError };
//# sourceMappingURL=retry.d.ts.map