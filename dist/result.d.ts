/**
 * 老王3.0 Result模式实现
 *
 * 提供类型安全的Result模式，用于处理预期失败。
 * 遵循"Parse, don't validate"原则。
 */
import type { BaseError } from './errors';
/**
 * Result类型 - 用于处理预期失败
 *
 * 使用判别联合类型实现类型安全的错误处理。
 */
export type Result<T, E = BaseError> = {
    readonly ok: true;
    readonly value: T;
} | {
    readonly ok: false;
    readonly error: E;
};
/**
 * 成功结果构造函数
 */
export declare const ok: <T>(value: T) => Result<T, never>;
/**
 * 失败结果构造函数
 */
export declare const err: <E>(error: E) => Result<never, E>;
/**
 * Result类型守卫
 */
export declare const isOk: <T, E>(result: Result<T, E>) => result is {
    readonly ok: true;
    readonly value: T;
};
export declare const isErr: <T, E>(result: Result<T, E>) => result is {
    readonly ok: false;
    readonly error: E;
};
/**
 * Result工具函数
 */
/**
 * 映射成功值
 */
export declare const map: <T, U, E>(result: Result<T, E>, fn: (value: T) => U) => Result<U, E>;
/**
 * 映射错误值
 */
export declare const mapErr: <T, E, F>(result: Result<T, E>, fn: (error: E) => F) => Result<T, F>;
/**
 * 链式操作 - 用于组合多个可能失败的操作
 */
export declare const flatMap: <T, U, E>(result: Result<T, E>, fn: (value: T) => Result<U, E>) => Result<U, E>;
/**
 * 提供默认值
 */
export declare const unwrapOr: <T, E>(result: Result<T, E>, defaultValue: T) => T;
/**
 * 提供默认值（惰性求值）
 */
export declare const unwrapOrElse: <T, E>(result: Result<T, E>, fn: (error: E) => T) => T;
/**
 * 提取成功值，如果是错误则抛出
 */
export declare const unwrap: <T, E>(result: Result<T, E>) => T;
/**
 * 提取错误值，如果是成功则抛出
 */
export declare const unwrapErr: <T, E>(result: Result<T, E>) => E;
/**
 * 匹配模式 - 用于处理Result的两种情况
 */
export declare const match: <T, E, U>(result: Result<T, E>, patterns: {
    ok: (value: T) => U;
    err: (error: E) => U;
}) => U;
/**
 * 过滤成功值
 */
export declare const filter: <T, E>(result: Result<T, E>, predicate: (value: T) => boolean, error: E) => Result<T, E>;
/**
 * 合并多个Result
 */
export declare const all: <T, E>(results: readonly Result<T, E>[]) => Result<readonly T[], E>;
/**
 * 并行执行多个Result操作
 */
export declare const allSettled: <T, E>(results: readonly Result<T, E>[]) => {
    successes: readonly T[];
    errors: readonly E[];
};
/**
 * 从Promise创建Result
 */
export declare const fromPromise: <T, E = BaseError>(promise: Promise<T>, errorFn: (error: unknown) => E) => Promise<Result<T, E>>;
/**
 * 从同步函数创建Result
 */
export declare const fromTry: <T, E = BaseError>(fn: () => T, errorFn: (error: unknown) => E) => Result<T, E>;
/**
 * Result组合器
 */
/**
 * 条件执行
 */
export declare const ifOk: <T, E>(result: Result<T, E>, fn: (value: T) => void) => Result<T, E>;
/**
 * 条件执行（错误情况）
 */
export declare const ifErr: <T, E>(result: Result<T, E>, fn: (error: E) => void) => Result<T, E>;
/**
 * 转换为Promise
 */
export declare const toPromise: <T, E>(result: Result<T, E>) => Promise<T>;
/**
 * Result链式操作类
 */
export declare class ResultChain<T, E> {
    private readonly result;
    constructor(result: Result<T, E>);
    map<U>(fn: (value: T) => U): ResultChain<U, E>;
    mapErr<F>(fn: (error: E) => F): ResultChain<T, F>;
    flatMap<U>(fn: (value: T) => Result<U, E>): ResultChain<U, E>;
    filter(predicate: (value: T) => boolean, error: E): ResultChain<T, E>;
    unwrapOr(defaultValue: T): T;
    unwrapOrElse(fn: (error: E) => T): T;
    unwrap(): T;
    match<U>(patterns: {
        ok: (value: T) => U;
        err: (error: E) => U;
    }): U;
    ifOk(fn: (value: T) => void): ResultChain<T, E>;
    ifErr(fn: (error: E) => void): ResultChain<T, E>;
    toPromise(): Promise<T>;
    get value(): Result<T, E>;
}
/**
 * 创建Result链式操作
 */
export declare const chain: <T, E>(result: Result<T, E>) => ResultChain<T, E>;
/**
 * Result管道操作
 */
export declare const pipe: <T, E>(...fns: ReadonlyArray<(result: Result<T, E>) => Result<T, E>>) => (result: Result<T, E>) => Result<T, E>;
/**
 * Result组合函数
 */
export declare const combine: <T, E>(...results: ReadonlyArray<Result<T, E>>) => Result<readonly T[], E>;
/**
 * Result序列化
 */
export declare const serialize: <T, E>(result: Result<T, E>) => {
    ok: boolean;
    value?: T | undefined;
    error?: E | undefined;
};
/**
 * Result反序列化
 */
export declare const deserialize: <T, E>(data: {
    ok: boolean;
    value?: T;
    error?: E;
}) => Result<T, E>;
/**
 * Result转换工具
 */
/**
 * 将null/undefined转换为Result
 */
export declare const fromNullable: <T, E>(value: T | null | undefined, error: E) => Result<T, E>;
/**
 * 将Result转换为nullable
 */
export declare const toNullable: <T, E>(result: Result<T, E>) => T | null;
/**
 * 将Result转换为optional
 */
export declare const toOptional: <T, E>(result: Result<T, E>) => T | undefined;
/**
 * Result调试工具
 */
export declare const tap: <T, E>(result: Result<T, E>, fn: (result: Result<T, E>) => void) => Result<T, E>;
/**
 * Result日志记录
 */
export declare const log: <T, E>(result: Result<T, E>, logger: {
    success: (value: T) => void;
    error: (error: E) => void;
}) => Result<T, E>;
/**
 * Result重试机制
 */
export declare const retry: <T, E>(fn: () => Result<T, E>, maxAttempts: number, delayMs?: number) => Promise<Result<T, E>>;
/**
 * Result超时机制
 */
export declare const withTimeout: <T, E>(resultPromise: Promise<Result<T, E>>, timeoutMs: number, timeoutError: E) => Promise<Result<T, E>>;
/**
 * Result缓存机制
 */
export declare const memoize: <T, E>(fn: () => Result<T, E>) => (() => Result<T, E>);
/**
 * Result批处理
 */
export declare const batch: <T, E>(tasks: ReadonlyArray<() => Promise<Result<T, E>>>, concurrency?: number) => Promise<Result<readonly T[], E>>;
/**
 * Result条件执行
 */
export declare const when: <T, E>(condition: boolean, value: T, error: E) => Result<T, E>;
/**
 * Result异步条件执行
 */
export declare const whenAsync: <T, E>(condition: () => Promise<boolean>, value: T, error: E) => Promise<Result<T, E>>;
/**
 * Result验证链
 */
export declare const validate: <T, E>(value: T, validators: ReadonlyArray<(value: T) => Result<T, E>>) => Result<T, E>;
/**
 * Result转换链
 */
export declare const transform: <T, U, E>(value: T, transformers: ReadonlyArray<(value: T) => Result<U, E>>) => Result<U, E>;
//# sourceMappingURL=result.d.ts.map