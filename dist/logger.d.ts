/**
 * 老王3.0 日志系统
 *
 * 基于pino的结构化JSON日志，支持：
 * - 多日志级别（debug, info, warn, error, fatal）
 * - 上下文信息（请求ID、用户ID等）
 * - 性能日志（请求耗时）
 * - 日志轮转（通过pino-pretty transport）
 */
import pino from "pino";
export declare const LogLevel: {
    readonly DEBUG: "debug";
    readonly INFO: "info";
    readonly WARN: "warn";
    readonly ERROR: "error";
    readonly FATAL: "fatal";
    readonly SILENT: "silent";
};
export type LogLevel = (typeof LogLevel)[keyof typeof LogLevel];
export interface LogContext {
    readonly requestId?: string | undefined;
    readonly userId?: string | undefined;
    readonly agentName?: string | undefined;
    readonly taskId?: string | undefined;
    readonly sessionId?: string | undefined;
    readonly metadata?: Record<string, unknown> | undefined;
}
export interface PerformanceContext {
    readonly duration: number;
    readonly operation: string;
    readonly startTime?: number | undefined;
}
export interface LoggerConfig {
    readonly level?: LogLevel | undefined;
    readonly name?: string | undefined;
    readonly prettyPrint?: boolean | undefined;
    readonly filePath?: string | undefined;
    readonly enableTimestamp?: boolean | undefined;
    readonly redactPaths?: readonly string[] | undefined;
}
export declare function resetLogger(): void;
export declare function createContextLogger(context: LogContext): pino.Logger;
export declare function logPerformance(logger: pino.Logger, context: PerformanceContext, message?: string): void;
export declare function createTimer(operation: string): {
    stop: (message?: string) => number;
};
export declare function getLogger(): pino.Logger;
export declare const log: {
    debug: (msg: string, ...args: unknown[]) => void;
    info: (msg: string, ...args: unknown[]) => void;
    warn: (msg: string, ...args: unknown[]) => void;
    error: (msg: string | Error, ...args: unknown[]) => void;
    fatal: (msg: string | Error, ...args: unknown[]) => void;
};
//# sourceMappingURL=logger.d.ts.map