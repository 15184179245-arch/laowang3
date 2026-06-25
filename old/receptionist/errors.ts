/**
 * 老王3.0 错误处理
 *
 * 六类分层错误覆盖五金店助手全部场景：
 * - ValidationError: 用户输入不合法
 * - NotFoundError: 未找到资源
 * - DatabaseError: 数据库操作失败
 * - NetworkError: 网络/外部服务连接异常
 * - TimeoutError: 操作超时
 * - ConfigurationError: 配置错误
 */

/**
 * 基础错误类
 * 所有自定义错误的基类，提供统一的 name + code 结构。
 */
export abstract class BaseError extends Error {
  abstract readonly name: string;
  abstract readonly code: string;

  constructor(message: string, options?: { cause?: Error | undefined }) {
    super(message, { cause: options?.cause });
  }
}

/**
 * 验证错误 — 用户输入验证失败
 *
 * 用于：产品名称为空、数量不是正整数、规格格式错误等。
 */
export class ValidationError extends BaseError {
  readonly name = 'ValidationError';
  readonly code = 'VALIDATION_ERROR';
  readonly field: string;

  constructor(message: string, field: string, options?: { cause?: Error | undefined }) {
    super(message, { cause: options?.cause });
    this.field = field;
  }
}

/**
 * 未找到错误 — 请求的资源不存在
 *
 * 用于：产品未找到、客户记录不存在、会话不存在等。
 */
export class NotFoundError extends BaseError {
  readonly name = 'NotFoundError';
  readonly code = 'NOT_FOUND';
  readonly resource: string;

  constructor(message: string, resource: string, options?: { cause?: Error | undefined }) {
    super(message, { cause: options?.cause });
    this.resource = resource;
  }
}

/**
 * 数据库错误 — 数据库操作失败
 *
 * 用于：SQL执行异常、连接失败、约束冲突等。
 */
export class DatabaseError extends BaseError {
  readonly name = 'DatabaseError';
  readonly code = 'DATABASE_ERROR';
  readonly query: string | undefined;

  constructor(message: string, query?: string, options?: { cause?: Error | undefined }) {
    super(message, { cause: options?.cause });
    this.query = query;
  }
}

/**
 * 网络错误 — 外部服务连接异常
 *
 * 用于：MCP服务器不可达、HTTP请求失败、ASR服务超时等。
 */
export class NetworkError extends BaseError {
  readonly name = 'NetworkError';
  readonly code = 'NETWORK_ERROR';
  readonly service: string;

  constructor(message: string, service: string, options?: { cause?: Error | undefined }) {
    super(message, { cause: options?.cause });
    this.service = service;
  }
}

/**
 * 超时错误 — 操作超出指定时间限制
 *
 * 用于：MCP工具调用超时、外部API调用超时、数据库查询超时等。
 */
export class TimeoutError extends BaseError {
  readonly name = 'TimeoutError';
  readonly code = 'TIMEOUT_ERROR';
  readonly operation: string;
  readonly timeoutMs: number;

  constructor(message: string, operation: string, timeoutMs: number, options?: { cause?: Error | undefined }) {
    super(message, { cause: options?.cause });
    this.operation = operation;
    this.timeoutMs = timeoutMs;
  }
}

/**
 * 配置错误 — 系统配置无效
 *
 * 用于：环境变量缺失、路径不存在、参数类型错误等。
 */
export class ConfigurationError extends BaseError {
  readonly name = 'ConfigurationError';
  readonly code = 'CONFIGURATION_ERROR';
  readonly configKey: string;

  constructor(message: string, configKey: string, options?: { cause?: Error | undefined }) {
    super(message, { cause: options?.cause });
    this.configKey = configKey;
  }
}

/**
 * 从 unknown 错误中提取可读的错误信息
 */
export const extractErrorMessage = (error: unknown): string => {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return '未知错误';
};
