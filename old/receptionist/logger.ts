/**
 * 老王3.0 日志系统
 *
 * 基于pino的结构化JSON日志，支持：
 * - 多日志级别（debug, info, warn, error, fatal）
 * - 上下文信息（请求ID、用户ID等）
 * - 性能日志（请求耗时）
 * - 日志轮转（通过pino-pretty transport）
 */

import pino from "pino"

// 日志级别常量
export const LogLevel = {
  DEBUG: "debug",
  INFO: "info",
  WARN: "warn",
  ERROR: "error",
  FATAL: "fatal",
  SILENT: "silent",
} as const

export type LogLevel = (typeof LogLevel)[keyof typeof LogLevel]

// 日志上下文接口
export interface LogContext {
  readonly requestId?: string | undefined
  readonly userId?: string | undefined
  readonly agentName?: string | undefined
  readonly taskId?: string | undefined
  readonly sessionId?: string | undefined
  readonly metadata?: Record<string, unknown> | undefined
}

// 性能日志上下文
export interface PerformanceContext {
  readonly duration: number
  readonly operation: string
  readonly startTime?: number | undefined
}

// 日志配置
export interface LoggerConfig {
  readonly level?: LogLevel | undefined
  readonly name?: string | undefined
  readonly prettyPrint?: boolean | undefined
  readonly filePath?: string | undefined
  readonly enableTimestamp?: boolean | undefined
  readonly redactPaths?: readonly string[] | undefined
}

// 创建根日志器
function createRootLogger(config: LoggerConfig = {}): pino.Logger {
  const level = config.level ?? (process.env['LOG_LEVEL'] as LogLevel | undefined) ?? LogLevel.INFO
  const name = config.name ?? "laowang-3.0"
  const enableTimestamp = config.enableTimestamp ?? true

  const options: pino.LoggerOptions = {
    level,
    name,
    timestamp: enableTimestamp ? pino.stdTimeFunctions.isoTime : false,
    formatters: {
      level: (label: string) => ({ level: label }),
    },
    base: {
      pid: process.pid,
      hostname: process.env['HOSTNAME'] ?? "unknown",
    },
  }

  if (config.prettyPrint) {
    options.transport = {
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "SYS:standard",
        singleLine: false,
      },
    }
  } else if (config.filePath) {
    options.transport = {
      target: "pino/file",
      options: { destination: config.filePath, mkdir: true },
    }
  }

  if (config.redactPaths) {
    options.redact = { paths: [...config.redactPaths], censor: "[REDACTED]" }
  }

  return pino(options)
}

// 默认根日志器
let rootLogger: pino.Logger | null = null

// 获取或创建根日志器
function getRootLogger(config?: LoggerConfig): pino.Logger {
  if (rootLogger === null) {
    rootLogger = createRootLogger(config)
  }
  return rootLogger
}

// 重置根日志器（用于测试）
export function resetLogger(): void {
  rootLogger = null
}

// 创建子日志器（带上下文）
export function createContextLogger(context: LogContext): pino.Logger {
  const root = getRootLogger()
  const bindings: Record<string, unknown> = {}

  if (context.requestId !== undefined) {
    bindings['requestId'] = context.requestId
  }
  if (context.userId !== undefined) {
    bindings['userId'] = context.userId
  }
  if (context.agentName !== undefined) {
    bindings['agentName'] = context.agentName
  }
  if (context.taskId !== undefined) {
    bindings['taskId'] = context.taskId
  }
  if (context.sessionId !== undefined) {
    bindings['sessionId'] = context.sessionId
  }
  if (context.metadata !== undefined) {
    bindings['metadata'] = context.metadata
  }

  return root.child(bindings)
}

// 记录性能日志
export function logPerformance(
  logger: pino.Logger,
  context: PerformanceContext,
  message: string = "操作完成",
): void {
  logger.info(
    {
      performance: {
        operation: context.operation,
        duration: context.duration,
        startTime: context.startTime,
      },
    },
    `${message} [${context.operation}] ${context.duration}ms`,
  )
}

// 创建性能计时器
export function createTimer(operation: string): {
  stop: (message?: string) => number
} {
  const startTime = Date.now()

  return {
    stop: (message?: string): number => {
      const duration = Date.now() - startTime
      if (rootLogger !== null) {
        logPerformance(
          rootLogger,
          {
            operation,
            duration,
            startTime,
          },
          message ?? "操作完成",
        )
      }
      return duration
    },
  }
}

// 导出根日志器getter
export function getLogger(): pino.Logger {
  return getRootLogger()
}

// 便捷日志方法
export const log = {
  debug: (msg: string, ...args: unknown[]): void => {
    ;(getRootLogger().debug as (...args: unknown[]) => void)(msg, ...args)
  },
  info: (msg: string, ...args: unknown[]): void => {
    ;(getRootLogger().info as (...args: unknown[]) => void)(msg, ...args)
  },
  warn: (msg: string, ...args: unknown[]): void => {
    ;(getRootLogger().warn as (...args: unknown[]) => void)(msg, ...args)
  },
  error: (msg: string | Error, ...args: unknown[]): void => {
    ;(getRootLogger().error as (...args: unknown[]) => void)(msg, ...args)
  },
  fatal: (msg: string | Error, ...args: unknown[]): void => {
    ;(getRootLogger().fatal as (...args: unknown[]) => void)(msg, ...args)
  },
}
