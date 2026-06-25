/**
 * 老王3.0 错误处理
 *
 * 三类错误覆盖五金店助手全部场景：
 * - ValidationError: 用户输入不合法（数量、规格、格式等）
 * - SystemError: 系统内部故障（数据库、外部服务、未知异常）
 */
/**
 * 基础错误类
 * 所有自定义错误的基类，提供统一的 name + code 结构。
 */
export declare abstract class BaseError extends Error {
    abstract readonly name: string;
    abstract readonly code: string;
    constructor(message: string, options?: {
        cause?: Error | undefined;
    });
}
/**
 * 验证错误 — 用户输入验证失败
 *
 * 用于：产品名称为空、数量不是正整数、规格格式错误等。
 */
export declare class ValidationError extends BaseError {
    readonly name = "ValidationError";
    readonly code = "VALIDATION_ERROR";
    readonly field: string;
    constructor(message: string, field: string, options?: {
        cause?: Error | undefined;
    });
}
/**
 * 系统错误 — 内部系统故障
 *
 * 用于：数据库连接失败、外部API不可达、未预期的运行时错误等。
 */
export declare class SystemError extends BaseError {
    readonly name = "SystemError";
    readonly code = "SYSTEM_ERROR";
    readonly component: string;
    constructor(message: string, component: string, options?: {
        cause?: Error | undefined;
    });
}
/**
 * 从 unknown 错误中提取可读的错误信息
 */
export declare const extractErrorMessage: (error: unknown) => string;
//# sourceMappingURL=errors.d.ts.map