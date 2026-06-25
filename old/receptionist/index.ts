/**
 * 接待员Agent主入口 - 五金店AI店员助手
 *
 * Barrel file：统一导出所有子模块 + 系统级封装
 */

import { createReceptionist } from "./receptionist"
import type { ReceptionistAgent, ReceptionistConfig } from "./receptionist"
import { createContextLogger, createTimer, logPerformance } from "./logger"
// ─── 模块导出 ────────────────────────────────────────────────────────────────────

// 接待员Agent
export { ReceptionistAgent, createReceptionist, DEFAULT_SYSTEM_PROMPT, ReceptionistConfigSchema, detectIntent } from "./receptionist"
export { extractEntities } from "./entities"
export type { ReceptionistConfig, UserInput, ReceptionistResponse, Intent, HardwareEntities } from "./receptionist"

// MCP客户端
export { MCPClient, createMCPClient } from "./mcp-client"
export type {
  MCPClientConfig,
  MCPResponse,
  Product,
  SearchResult,
  NeverSayNoResult,
  ProductListResult,
  StockCheckItem,
  StockCheckResult,
  StockSummaryItem,
  StockSummaryResult,
  SearchStatusResult,
  PriceResult,
  BatchPriceItem,
  BatchPriceResult,
  QuoteResult,
  CrossSellResult,
  AlternativeResult,
  SpecSynonymResult,
  SpecExplanationResult,
  InstallationTipsResult,
  LocationResult,
  MemoryEntry,
  StoreMemoryResult,
  RecallMemoryResult,
  ForgetMemoryResult,
  ListMemoriesResult,
  HealthCheckResult,
} from "./mcp-client"

// 语音服务
export { VoiceService, createVoiceService } from "./voice-service"
export type { VoiceServiceConfig, RecognitionResult } from "./voice-service"

// 搜索缓存
export { SearchCache, LRUCache, getSearchCache, resetSearchCache } from "./search-cache"
export type { CacheStats } from "./search-cache"

// Trie前缀搜索
export { TrieSearch, buildProductTrie, getGlobalTrie, setGlobalTrie, resetGlobalTrie } from "./trie-search"
export type { ProductSummary, PrefixSearchResult } from "./trie-search"

// 输入处理器
export {
  InputProcessor,
  createInputProcessor,
  extractHardwareEntities,
  InputProcessorConfigSchema,
  HARDWARE_PRODUCT_NAMES,
  HARDWARE_SPEC_PATTERNS,
  HARDWARE_BRANDS,
  QUANTITY_PATTERN,
} from "./input-processor"
export type { InputProcessorConfig, ProcessedInput } from "./input-processor"

// 错误处理
export {
  BaseError,
  ValidationError,
  NotFoundError,
  DatabaseError,
  NetworkError,
  TimeoutError,
  ConfigurationError,
  extractErrorMessage,
} from "./errors"

// 日志
export { LogLevel, createContextLogger, createTimer, logPerformance, resetLogger, getLogger, log } from "./logger"
export type { LogContext, PerformanceContext, LoggerConfig } from "./logger"

// 持久化
export {
  DatabaseManager,
  getDatabaseManager,
  initializeDatabase,
  closeDatabase,
  SessionStore,
  createSessionStore,
} from "./persistence"
export type { DatabaseConfig, SessionData, ConversationMessage } from "./persistence"

// 任务调度
export { TaskDispatcher, ResultIntegrator, createTaskDispatcher, AGENT_CAPABILITIES } from "./task-dispatcher"
export type { TaskStatus, Task, TaskResult, IntegratedResult } from "./task-dispatcher"

// 重试机制
export {
  BackoffStrategy,
  retry,
  DEFAULT_RETRY_CONFIG,
  BackoffStrategySchema,
  RetryConfigSchema,
  exponentialBackoff,
  fixedInterval,
  linearBackoff,
  randomJitter,
} from "./retry"
export type { RetryConfig, RetryContext, RetryAttempt, RetryResult } from "./retry"

// 意图场景映射
export {
  INTENT_SCENARIOS,
  matchScenarios,
  getScenariosByCategory,
  getScenarioById,
  aggregateProducts,
  getAllCategories,
  getScenarioStats,
} from "./intent-map"
export type { IntentScenario, ScenarioCategory } from "./intent-map"

// 推荐规则引擎
export {
  CROSS_SELL_RULES,
  ALTERNATIVE_RULES,
  SCENARIO_RULES,
  ALL_RECOMMENDATION_RULES,
  matchCrossSell,
  matchAlternative,
  matchScenario,
  getComprehensiveRecommendations,
  getPersonalizedRecommendations,
  getPreferredBrands,
  recordPurchase,
  getCustomerProfile,
  clearCustomerProfiles,
  getRuleStats,
  getRulesByType,
  getRuleById,
} from "./recommendation-rules"
export type {
  RecommendationType,
  AlternativeType,
  RecommendationRule,
  PurchaseRecord,
  CustomerProfile,
  RecommendationResult,
} from "./recommendation-rules"

// 反重复机制
export {
  OrchestratorStateMachine,
  DeduplicationFilter,
  NothingNewDetector,
  SystemPromptInjector,
  CooldownTimer,
  AntiRepetitionOrchestrator,
  createAntiRepetitionOrchestrator,
  createStateMachine,
  createDeduplicationFilter,
  createNothingNewDetector,
  createCooldownTimer,
  STATE_PROMPTS,
  DEFAULT_DEDUP_CONFIG,
  DEFAULT_NOTHING_NEW_CONFIG,
  DEFAULT_COOLDOWN_CONFIG,
} from "./anti-repetition"
export type {
  OrchestratorState,
  StateEvent,
  DeduplicationConfig,
  NothingNewConfig,
  CooldownConfig,
  AntiRepetitionConfig,
  OutputDecision,
  OutputRecord,
  EventTracker,
} from "./anti-repetition"

// 搜索纠错
export {
  correctSearchQuery,
  correctSearchQueries,
  isKnownTypo,
  isKnownPinyin,
  getTypoCorrection,
  getPinyinMapping,
  getCorrectionStats,
  levenshteinDistance,
  similarity,
} from "./search-correction"
export type { CorrectionResult } from "./search-correction"

// 记账估价
export {
  AccountingManager,
  createAccountingManager,
} from "./accounting"
export type {
  SalesRecord,
  SalesItem,
  StockMovement,
  DailySummary,
  WeeklySummary,
  MonthlySummary,
  EstimateResult,
  EnhancedBatchQuote,
  BatchQuoteItem,
} from "./accounting"

// ─── 系统配置 ───────────────────────────────────────────────────────────────────

export interface ReceptionistSystemConfig {
  receptionist?: Partial<ReceptionistConfig>
  mcpServerPath?: string
  enableLogging?: boolean
  persistence?: {
    enabled: boolean
    dbPath?: string
    autoSave?: boolean
    autoSaveIntervalMs?: number
  }
}

// ─── 接待员系统 ─────────────────────────────────────────────────────────────────

interface SystemMetrics {
  totalRequests: number
  successfulRequests: number
  failedRequests: number
  averageResponseTime: number
}

/**
 * 接待员系统 - 封装ReceptionistAgent，提供系统级方法
 *
 * 功能：
 * - 请求处理与性能追踪
 * - 系统状态查询
 * - 优雅关闭
 */
export class ReceptionistSystem {
  private receptionist: ReceptionistAgent
  private config: ReceptionistSystemConfig
  private readonly logger
  private metrics: SystemMetrics

  constructor(config: ReceptionistSystemConfig = {}) {
    this.config = config
    this.receptionist = createReceptionist(config.receptionist)
    this.logger = createContextLogger({ agentName: "receptionist-system" })
    this.metrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageResponseTime: 0,
    }
  }

  /**
   * 处理用户请求
   */
  async processRequest(userMessage: string): Promise<{
    response: import("./receptionist").ReceptionistResponse
    executionTime: number
  }> {
    const timer = createTimer("receptionist-system.processRequest")
    const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    const contextLogger = this.logger.child({ requestId })

    contextLogger.info({ messageLength: userMessage.length }, "开始处理用户请求")

    const startTime = Date.now()
    this.metrics.totalRequests++

    try {
      await this.receptionist.ensureConnected()

      const response = await this.receptionist.processInput({
        message: userMessage,
      })

      const executionTime = Date.now() - startTime
      this.metrics.successfulRequests++
      this.updateAverageResponseTime(executionTime)

      const duration = timer.stop("用户请求处理完成")
      logPerformance(contextLogger, { operation: "receptionist-system.processRequest", duration })

      return { response, executionTime }
    } catch (error) {
      this.metrics.failedRequests++
      const executionTime = Date.now() - startTime

      contextLogger.error({ error, executionTime }, "用户请求处理失败")

      return {
        response: {
          message: `抱歉，处理您的请求时出现错误：${error instanceof Error ? error.message : "未知错误"}`,
          intent: "unknown",
          entities: { productNames: [], specs: [], quantities: [], brands: [] },
          success: false,
        },
        executionTime,
      }
    }
  }

  private updateAverageResponseTime(executionTime: number): void {
    const total = this.metrics.successfulRequests
    this.metrics.averageResponseTime =
      (this.metrics.averageResponseTime * (total - 1) + executionTime) / total
  }

  /**
   * 获取系统状态
   */
  getSystemStatus(): {
    name: string
    description: string
    metrics: SystemMetrics
  } {
    return {
      name: this.config.receptionist?.name || "laowang",
      description: this.config.receptionist?.description || "老王3.0 五金店AI店员助手",
      metrics: { ...this.metrics },
    }
  }

  /**
   * 获取指标
   */
  getMetrics(): SystemMetrics {
    return { ...this.metrics }
  }

  /**
   * 获取接待员Agent实例
   */
  getReceptionist(): ReceptionistAgent {
    return this.receptionist
  }

  /**
   * 重置系统
   */
  reset(): void {
    this.receptionist.resetConversation()
    this.metrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageResponseTime: 0,
    }
  }

  /**
   * 优雅关闭系统
   */
  async shutdown(): Promise<void> {
    await this.receptionist.shutdown()
    this.metrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageResponseTime: 0,
    }
  }
}

/**
 * 创建接待员系统实例
 */
export function createReceptionistSystem(config?: ReceptionistSystemConfig): ReceptionistSystem {
  return new ReceptionistSystem(config)
}

/**
 * 默认系统配置
 */
export const DEFAULT_CONFIG: ReceptionistSystemConfig = {
  receptionist: {
    name: "laowang",
    description: "老王3.0 五金店AI店员助手",
  },
  enableLogging: true,
  persistence: {
    enabled: true,
    dbPath: "./data/laowang.db",
    autoSave: true,
    autoSaveIntervalMs: 5000,
  },
}

/**
 * 快速创建默认接待员系统
 */
export function createDefaultReceptionistSystem(): ReceptionistSystem {
  return createReceptionistSystem(DEFAULT_CONFIG)
}
