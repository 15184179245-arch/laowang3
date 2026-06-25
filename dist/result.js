/**
 * 老王3.0 Result模式实现
 *
 * 提供类型安全的Result模式，用于处理预期失败。
 * 遵循"Parse, don't validate"原则。
 */
import { SystemError } from './errors';
/**
 * 成功结果构造函数
 */
export const ok = (value) => ({
    ok: true,
    value,
});
/**
 * 失败结果构造函数
 */
export const err = (error) => ({
    ok: false,
    error,
});
/**
 * Result类型守卫
 */
export const isOk = (result) => result.ok;
export const isErr = (result) => !result.ok;
/**
 * Result工具函数
 */
/**
 * 映射成功值
 */
export const map = (result, fn) => isOk(result) ? ok(fn(result.value)) : result;
/**
 * 映射错误值
 */
export const mapErr = (result, fn) => isErr(result) ? err(fn(result.error)) : result;
/**
 * 链式操作 - 用于组合多个可能失败的操作
 */
export const flatMap = (result, fn) => isOk(result) ? fn(result.value) : result;
/**
 * 提供默认值
 */
export const unwrapOr = (result, defaultValue) => isOk(result) ? result.value : defaultValue;
/**
 * 提供默认值（惰性求值）
 */
export const unwrapOrElse = (result, fn) => isOk(result) ? result.value : fn(result.error);
/**
 * 提取成功值，如果是错误则抛出
 */
export const unwrap = (result) => {
    if (isOk(result)) {
        return result.value;
    }
    throw result.error;
};
/**
 * 提取错误值，如果是成功则抛出
 */
export const unwrapErr = (result) => {
    if (isErr(result)) {
        return result.error;
    }
    throw new SystemError('Expected error, got success', {
        component: 'Result',
        errorCode: 'UNEXPECTED_SUCCESS',
    });
};
/**
 * 匹配模式 - 用于处理Result的两种情况
 */
export const match = (result, patterns) => isOk(result) ? patterns.ok(result.value) : patterns.err(result.error);
/**
 * 过滤成功值
 */
export const filter = (result, predicate, error) => isOk(result) && predicate(result.value) ? result : err(error);
/**
 * 合并多个Result
 */
export const all = (results) => {
    const values = [];
    for (const result of results) {
        if (isErr(result)) {
            return result;
        }
        values.push(result.value);
    }
    return ok(values);
};
/**
 * 并行执行多个Result操作
 */
export const allSettled = (results) => {
    const successes = [];
    const errors = [];
    for (const result of results) {
        if (isOk(result)) {
            successes.push(result.value);
        }
        else {
            errors.push(result.error);
        }
    }
    return { successes, errors };
};
/**
 * 从Promise创建Result
 */
export const fromPromise = async (promise, errorFn) => {
    try {
        const value = await promise;
        return ok(value);
    }
    catch (error) {
        return err(errorFn(error));
    }
};
/**
 * 从同步函数创建Result
 */
export const fromTry = (fn, errorFn) => {
    try {
        return ok(fn());
    }
    catch (error) {
        return err(errorFn(error));
    }
};
/**
 * Result组合器
 */
/**
 * 条件执行
 */
export const ifOk = (result, fn) => {
    if (isOk(result)) {
        fn(result.value);
    }
    return result;
};
/**
 * 条件执行（错误情况）
 */
export const ifErr = (result, fn) => {
    if (isErr(result)) {
        fn(result.error);
    }
    return result;
};
/**
 * 转换为Promise
 */
export const toPromise = (result) => isOk(result) ? Promise.resolve(result.value) : Promise.reject(result.error);
/**
 * Result链式操作类
 */
export class ResultChain {
    result;
    constructor(result) {
        this.result = result;
    }
    map(fn) {
        return new ResultChain(map(this.result, fn));
    }
    mapErr(fn) {
        return new ResultChain(mapErr(this.result, fn));
    }
    flatMap(fn) {
        return new ResultChain(flatMap(this.result, fn));
    }
    filter(predicate, error) {
        return new ResultChain(filter(this.result, predicate, error));
    }
    unwrapOr(defaultValue) {
        return unwrapOr(this.result, defaultValue);
    }
    unwrapOrElse(fn) {
        return unwrapOrElse(this.result, fn);
    }
    unwrap() {
        return unwrap(this.result);
    }
    match(patterns) {
        return match(this.result, patterns);
    }
    ifOk(fn) {
        return new ResultChain(ifOk(this.result, fn));
    }
    ifErr(fn) {
        return new ResultChain(ifErr(this.result, fn));
    }
    toPromise() {
        return toPromise(this.result);
    }
    get value() {
        return this.result;
    }
}
/**
 * 创建Result链式操作
 */
export const chain = (result) => new ResultChain(result);
/**
 * Result管道操作
 */
export const pipe = (...fns) => (result) => fns.reduce((acc, fn) => fn(acc), result);
/**
 * Result组合函数
 */
export const combine = (...results) => all(results);
/**
 * Result序列化
 */
export const serialize = (result) => {
    if (isOk(result)) {
        return { ok: true, value: result.value };
    }
    return { ok: false, error: result.error };
};
/**
 * Result反序列化
 */
export const deserialize = (data) => {
    if (data.ok && data.value !== undefined) {
        return ok(data.value);
    }
    if (data.error !== undefined) {
        return err(data.error);
    }
    // SAFETY: SystemError extends BaseError which is the default E type.
    // This cast is necessary when deserializing invalid data where neither value nor error is present.
    return err(new SystemError('Invalid Result data: neither value nor error present', {
        component: 'Result',
        errorCode: 'INVALID_DESERIALIZATION',
    }));
};
/**
 * Result转换工具
 */
/**
 * 将null/undefined转换为Result
 */
export const fromNullable = (value, error) => value != null ? ok(value) : err(error);
/**
 * 将Result转换为nullable
 */
export const toNullable = (result) => isOk(result) ? result.value : null;
/**
 * 将Result转换为optional
 */
export const toOptional = (result) => isOk(result) ? result.value : undefined;
/**
 * Result调试工具
 */
export const tap = (result, fn) => {
    fn(result);
    return result;
};
/**
 * Result日志记录
 */
export const log = (result, logger) => tap(result, (r) => match(r, {
    ok: logger.success,
    err: logger.error,
}));
/**
 * Result重试机制
 */
export const retry = async (fn, maxAttempts, delayMs = 1000) => {
    let lastError;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const result = fn();
        if (isOk(result)) {
            return result;
        }
        lastError = result.error;
        if (attempt < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, delayMs));
        }
    }
    if (lastError !== undefined) {
        return err(lastError);
    }
    return err(new SystemError('Retry failed with no error recorded', {
        component: 'Result',
        errorCode: 'RETRY_NO_ERROR',
    }));
};
/**
 * Result超时机制
 */
export const withTimeout = async (resultPromise, timeoutMs, timeoutError) => {
    let timeoutId;
    const timeoutPromise = new Promise((resolve) => {
        timeoutId = setTimeout(() => resolve(err(timeoutError)), timeoutMs);
    });
    try {
        const result = await Promise.race([resultPromise, timeoutPromise]);
        return result;
    }
    finally {
        if (timeoutId !== undefined) {
            clearTimeout(timeoutId);
        }
    }
};
/**
 * Result缓存机制
 */
export const memoize = (fn) => {
    let cached = null;
    return () => {
        if (cached === null) {
            cached = fn();
        }
        return cached;
    };
};
/**
 * Result批处理
 */
export const batch = async (tasks, concurrency = 5) => {
    const results = [];
    const errors = [];
    const executeTask = async (task) => {
        const result = await task();
        if (isOk(result)) {
            results.push(result.value);
        }
        else {
            errors.push(result.error);
        }
    };
    const chunks = [];
    for (let i = 0; i < tasks.length; i += concurrency) {
        chunks.push(tasks.slice(i, i + concurrency));
    }
    for (const chunk of chunks) {
        await Promise.all(chunk.map(executeTask));
    }
    if (errors.length > 0) {
        const firstError = errors[0];
        if (firstError !== undefined) {
            return err(firstError);
        }
    }
    return ok(results);
};
/**
 * Result条件执行
 */
export const when = (condition, value, error) => condition ? ok(value) : err(error);
/**
 * Result异步条件执行
 */
export const whenAsync = async (condition, value, error) => {
    const result = await condition();
    return result ? ok(value) : err(error);
};
/**
 * Result验证链
 */
export const validate = (value, validators) => {
    for (const validator of validators) {
        const result = validator(value);
        if (isErr(result)) {
            return result;
        }
    }
    return ok(value);
};
/**
 * Result转换链
 */
export const transform = (value, transformers) => {
    for (const transformer of transformers) {
        const result = transformer(value);
        if (isErr(result)) {
            return result;
        }
    }
    return err(new SystemError('No transformer produced a result', {
        component: 'Result',
        errorCode: 'NO_TRANSFORMER_RESULT',
    }));
};
//# sourceMappingURL=result.js.map