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

import { z } from "zod"

// ── 退避策略 ──────────────────────────────────────────────────

/** 退避策略常量 */
export const BackoffStrategy = {
  /** 指数退避: delay = base * multiplier^(attempt-1) */
  EXPONENTIAL: "exponential",
  /** 固定间隔: delay = base */
  FIXED: "fixed",
  /** 线性退避: delay = base * attempt */
  LINEAR: "linear",
  /** 随机抖动: delay = random(0, base * multiplier^(attempt-1)) */
  RANDOM: "random",
} as const

export type BackoffStrategy = (typeof BackoffStrategy)[keyof typeof BackoffStrategy]

// ── Zod Schema ────────────────────────────────────────────────

/** BackoffStrategy 枚举 Schema */
export const BackoffStrategySchema = z.enum([
  BackoffStrategy.EXPONENTIAL,
  BackoffStrategy.FIXED,
  BackoffStrategy.LINEAR,
  BackoffStrategy.RANDOM,
])

/** 重试配置 Schema — 用于运行时校验 */
export const RetryConfigSchema = z.object({
  maxAttempts: z.number().int().min(1).max(100),
  baseDelayMs: z.number().min(0),
  maxDelayMs: z.number().min(0),
  backoffMultiplier: z.number().min(1),
  jitterFactor: z.number().min(0).max(1),
  strategy: BackoffStrategySchema,
  retryableErrors: z.array(z.string()).optional(),
  isRetryable: z.function().args(z.instanceof(Error)).returns(z.boolean()).optional(),
  onRetry: z
    .function()
    .args(
      z.object({
        attempt: z.number(),
        error: z.instanceof(Error),
        delayMs: z.number(),
        totalElapsed: z.number(),
      }),
    )
    .returns(z.void())
    .optional(),
})

// ── 核心类型 ──────────────────────────────────────────────────

/** 重试上下文 — 传递给 onRetry 回调 */
export interface RetryContext {
  readonly attempt: number
  readonly error: Error
  readonly delayMs: number
  readonly totalElapsed: number
}

/** 单次重试尝试记录 */
export interface RetryAttempt {
  readonly attempt: number
  readonly timestamp: Date
  readonly error: Error | undefined
  readonly delayMs: number
  readonly durationMs: number
}

/** 重试结果 */
export interface RetryResult<T> {
  readonly success: boolean
  readonly value: T | undefined
  readonly error: Error | undefined
  readonly attempts: number
  readonly totalDurationMs: number
  readonly history: ReadonlyArray<RetryAttempt>
}

/** 重试配置 */
export interface RetryConfig {
  /** 最大重试次数（含首次执行） */
  readonly maxAttempts: number
  /** 基础延迟（毫秒） */
  readonly baseDelayMs: number
  /** 最大延迟上限（毫秒） */
  readonly maxDelayMs: number
  /** 退避乘数（用于指数/随机策略） */
  readonly backoffMultiplier: number
  /** 抖动因子 0-1（仅随机策略生效，其他策略内部计算 jitter 时使用 0） */
  readonly jitterFactor: number
  /** 退避策略 */
  readonly strategy: BackoffStrategy
  /** 可重试的错误名称列表（error.name 匹配） */
  readonly retryableErrors?: ReadonlyArray<string> | undefined
  /** 自定义可重试判断函数（优先级高于 retryableErrors） */
  readonly isRetryable?: ((error: Error) => boolean) | undefined
  /** 每次重试时的回调 */
  readonly onRetry?: ((context: RetryContext) => void) | undefined
  /** 超时控制信号 */
  readonly signal?: AbortSignal | undefined
}

// ── 默认配置 ──────────────────────────────────────────────────

/** 默认重试配置 */
export const DEFAULT_RETRY_CONFIG: Readonly<RetryConfig> = {
  maxAttempts: 3,
  baseDelayMs: 1000,
  maxDelayMs: 30_000,
  backoffMultiplier: 2,
  jitterFactor: 0.1,
  strategy: BackoffStrategy.EXPONENTIAL,
} as const

// ── 延迟计算 ──────────────────────────────────────────────────

/**
 * 计算退避延迟。
 * 返回值已 clamp 至 [0, maxDelayMs] 区间。
 */
function calculateDelay(config: RetryConfig, attempt: number): number {
  const { strategy, baseDelayMs, maxDelayMs, backoffMultiplier, jitterFactor } = config

  let raw: number

  switch (strategy) {
    case BackoffStrategy.EXPONENTIAL:
      raw = baseDelayMs * backoffMultiplier ** (attempt - 1)
      break
    case BackoffStrategy.FIXED:
      raw = baseDelayMs
      break
    case BackoffStrategy.LINEAR:
      raw = baseDelayMs * attempt
      break
    case BackoffStrategy.RANDOM: {
      const exponential = baseDelayMs * backoffMultiplier ** (attempt - 1)
      raw = exponential * Math.random()
      break
    }
    default: {
      // 穷尽性检查
      const _exhaustive: never = strategy
      throw new Error(`未知退避策略: ${_exhaustive as string}`)
    }
  }

  // 应用抖动（非 RANDOM 策略时也加入微量抖动防止惊群）
  if (strategy !== BackoffStrategy.RANDOM && jitterFactor > 0) {
    const jitter = raw * jitterFactor * (Math.random() * 2 - 1)
    raw = Math.max(0, raw + jitter)
  }

  return Math.min(Math.max(0, Math.round(raw)), maxDelayMs)
}

// ── 错误匹配 ──────────────────────────────────────────────────

/**
 * 判断错误是否可重试。
 * 优先使用 isRetryable 自定义函数；否则按 retryableErrors 名称列表匹配。
 * 两者都未配置时默认所有错误可重试。
 */
function isRetryableError(config: RetryConfig, error: Error): boolean {
  // 自定义谓词优先
  if (config.isRetryable !== undefined) {
    return config.isRetryable(error)
  }

  // 按错误名称匹配
  if (config.retryableErrors !== undefined && config.retryableErrors.length > 0) {
    return config.retryableErrors.includes(error.name)
  }

  // 未配置时默认可重试
  return true
}

// ── 延迟工具 ──────────────────────────────────────────────────

/** 可取消的延迟 */
function cancellableDelay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason instanceof Error ? signal.reason : new Error("Aborted"))
      return
    }

    const timer = setTimeout(resolve, ms)

    const onAbort = (): void => {
      clearTimeout(timer)
      reject(signal?.reason instanceof Error ? signal.reason : new Error("Aborted"))
    }

    signal?.addEventListener("abort", onAbort, { once: true })
  })
}

// ── 重试执行器 ────────────────────────────────────────────────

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
export async function retry<T>(
  fn: () => Promise<T>,
  config: Partial<RetryConfig> = {},
): Promise<RetryResult<T>> {
  const merged: RetryConfig = {
    maxAttempts: config.maxAttempts ?? DEFAULT_RETRY_CONFIG.maxAttempts,
    baseDelayMs: config.baseDelayMs ?? DEFAULT_RETRY_CONFIG.baseDelayMs,
    maxDelayMs: config.maxDelayMs ?? DEFAULT_RETRY_CONFIG.maxDelayMs,
    backoffMultiplier: config.backoffMultiplier ?? DEFAULT_RETRY_CONFIG.backoffMultiplier,
    jitterFactor: config.jitterFactor ?? DEFAULT_RETRY_CONFIG.jitterFactor,
    strategy: config.strategy ?? DEFAULT_RETRY_CONFIG.strategy,
    retryableErrors: config.retryableErrors,
    isRetryable: config.isRetryable,
    onRetry: config.onRetry,
    signal: config.signal,
  }

  // 校验配置
  RetryConfigSchema.parse({
    maxAttempts: merged.maxAttempts,
    baseDelayMs: merged.baseDelayMs,
    maxDelayMs: merged.maxDelayMs,
    backoffMultiplier: merged.backoffMultiplier,
    jitterFactor: merged.jitterFactor,
    strategy: merged.strategy,
  })

  const history: RetryAttempt[] = []
  const startMs = Date.now()
  let lastError: Error | undefined

  for (let attempt = 1; attempt <= merged.maxAttempts; attempt++) {
    // 检查 abort signal
    if (merged.signal?.aborted) {
      const abortError =
        merged.signal.reason instanceof Error ? merged.signal.reason : new Error("Aborted")
      return buildFailureResult<T>(history, abortError, startMs)
    }

    const attemptStart = Date.now()

    try {
      const value = await fn()
      const durationMs = Date.now() - attemptStart

      history.push({
        attempt,
        timestamp: new Date(attemptStart),
        error: undefined,
        delayMs: 0,
        durationMs,
      })

      return {
        success: true,
        value,
        error: undefined,
        attempts: attempt,
        totalDurationMs: Date.now() - startMs,
        history,
      }
    } catch (caught: unknown) {
      const error = caught instanceof Error ? caught : new Error(String(caught))
      const durationMs = Date.now() - attemptStart
      lastError = error

      // 不可重试的错误立即返回
      if (!isRetryableError(merged, error)) {
        history.push({
          attempt,
          timestamp: new Date(attemptStart),
          error,
          delayMs: 0,
          durationMs,
        })
        return buildFailureResult<T>(history, error, startMs)
      }

      // 最后一次尝试不再延迟
      const isLastAttempt = attempt >= merged.maxAttempts
      const delayMs = isLastAttempt ? 0 : calculateDelay(merged, attempt)

      history.push({
        attempt,
        timestamp: new Date(attemptStart),
        error,
        delayMs,
        durationMs,
      })

      if (isLastAttempt) {
        break
      }

      // 触发回调
      merged.onRetry?.({
        attempt,
        error,
        delayMs,
        totalElapsed: Date.now() - startMs,
      })

      // 等待退避延迟
      try {
        await cancellableDelay(delayMs, merged.signal)
      } catch {
        // abort during delay
        return buildFailureResult<T>(
          history,
          merged.signal?.reason instanceof Error ? merged.signal.reason : new Error("Aborted"),
          startMs,
        )
      }
    }
  }

  return buildFailureResult<T>(history, lastError, startMs)
}

/**
 * 构建失败结果。
 */
function buildFailureResult<T>(
  history: ReadonlyArray<RetryAttempt>,
  error: Error | undefined,
  startMs: number,
): RetryResult<T> {
  return {
    success: false,
    value: undefined,
    error,
    attempts: history.length,
    totalDurationMs: Date.now() - startMs,
    history,
  }
}

// ── 预设工厂 ──────────────────────────────────────────────────

/** 创建指数退避重试配置 */
export const exponentialBackoff = (overrides: Partial<RetryConfig> = {}): RetryConfig => ({
  ...DEFAULT_RETRY_CONFIG,
  strategy: BackoffStrategy.EXPONENTIAL,
  ...overrides,
})

/** 创建固定间隔重试配置 */
export const fixedInterval = (overrides: Partial<RetryConfig> = {}): RetryConfig => ({
  ...DEFAULT_RETRY_CONFIG,
  strategy: BackoffStrategy.FIXED,
  jitterFactor: 0,
  ...overrides,
})

/** 创建线性退避重试配置 */
export const linearBackoff = (overrides: Partial<RetryConfig> = {}): RetryConfig => ({
  ...DEFAULT_RETRY_CONFIG,
  strategy: BackoffStrategy.LINEAR,
  ...overrides,
})

/** 创建随机抖动重试配置 */
export const randomJitter = (overrides: Partial<RetryConfig> = {}): RetryConfig => ({
  ...DEFAULT_RETRY_CONFIG,
  strategy: BackoffStrategy.RANDOM,
  jitterFactor: 1,
  ...overrides,
})

// ── 导出 ──────────────────────────────────────────────────────

export { calculateDelay as _calculateDelay, isRetryableError as _isRetryableError }
