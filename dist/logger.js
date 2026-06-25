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
// 日志级别常量
export const LogLevel = {
    DEBUG: "debug",
    INFO: "info",
    WARN: "warn",
    ERROR: "error",
    FATAL: "fatal",
    SILENT: "silent",
};
// 创建根日志器
function createRootLogger(config = {}) {
    const level = config.level ?? process.env['LOG_LEVEL'] ?? LogLevel.INFO;
    const name = config.name ?? "laowang-3.0";
    const enableTimestamp = config.enableTimestamp ?? true;
    const options = {
        level,
        name,
        timestamp: enableTimestamp ? pino.stdTimeFunctions.isoTime : false,
        formatters: {
            level: (label) => ({ level: label }),
        },
        base: {
            pid: process.pid,
            hostname: process.env['HOSTNAME'] ?? "unknown",
        },
    };
    if (config.prettyPrint) {
        options.transport = {
            target: "pino-pretty",
            options: {
                colorize: true,
                translateTime: "SYS:standard",
                singleLine: false,
            },
        };
    }
    else if (config.filePath) {
        options.transport = {
            target: "pino/file",
            options: { destination: config.filePath, mkdir: true },
        };
    }
    if (config.redactPaths) {
        options.redact = { paths: [...config.redactPaths], censor: "[REDACTED]" };
    }
    return pino(options);
}
// 默认根日志器
let rootLogger = null;
// 获取或创建根日志器
function getRootLogger(config) {
    if (rootLogger === null) {
        rootLogger = createRootLogger(config);
    }
    return rootLogger;
}
// 重置根日志器（用于测试）
export function resetLogger() {
    rootLogger = null;
}
// 创建子日志器（带上下文）
export function createContextLogger(context) {
    const root = getRootLogger();
    const bindings = {};
    if (context.requestId !== undefined) {
        bindings['requestId'] = context.requestId;
    }
    if (context.userId !== undefined) {
        bindings['userId'] = context.userId;
    }
    if (context.agentName !== undefined) {
        bindings['agentName'] = context.agentName;
    }
    if (context.taskId !== undefined) {
        bindings['taskId'] = context.taskId;
    }
    if (context.sessionId !== undefined) {
        bindings['sessionId'] = context.sessionId;
    }
    if (context.metadata !== undefined) {
        bindings['metadata'] = context.metadata;
    }
    return root.child(bindings);
}
// 记录性能日志
export function logPerformance(logger, context, message = "操作完成") {
    logger.info({
        performance: {
            operation: context.operation,
            duration: context.duration,
            startTime: context.startTime,
        },
    }, `${message} [${context.operation}] ${context.duration}ms`);
}
// 创建性能计时器
export function createTimer(operation) {
    const startTime = Date.now();
    return {
        stop: (message) => {
            const duration = Date.now() - startTime;
            if (rootLogger !== null) {
                logPerformance(rootLogger, {
                    operation,
                    duration,
                    startTime,
                }, message ?? "操作完成");
            }
            return duration;
        },
    };
}
// 导出根日志器getter
export function getLogger() {
    return getRootLogger();
}
// 便捷日志方法
export const log = {
    debug: (msg, ...args) => {
        ;
        getRootLogger().debug(msg, ...args);
    },
    info: (msg, ...args) => {
        ;
        getRootLogger().info(msg, ...args);
    },
    warn: (msg, ...args) => {
        ;
        getRootLogger().warn(msg, ...args);
    },
    error: (msg, ...args) => {
        ;
        getRootLogger().error(msg, ...args);
    },
    fatal: (msg, ...args) => {
        ;
        getRootLogger().fatal(msg, ...args);
    },
};
//# sourceMappingURL=logger.js.map