/**
 * 接待员Agent主入口 - 五金店AI店员助手
 *
 * Barrel file：统一导出所有子模块 + 系统级封装
 */
import { ReceptionistAgent } from "./receptionist";
import type { ReceptionistConfig } from "./receptionist";
export { ReceptionistAgent, createReceptionist, DEFAULT_SYSTEM_PROMPT, ReceptionistConfigSchema, detectIntent, extractEntities } from "./receptionist";
export type { ReceptionistConfig, UserInput, ReceptionistResponse, Intent, ExtractedEntities } from "./receptionist";
export { MCPClient, createMCPClient } from "./mcp-client";
export type { MCPClientConfig, MCPResponse, Product, SearchResult, NeverSayNoResult, ProductListResult, StockCheckItem, StockCheckResult, StockSummaryItem, StockSummaryResult, SearchStatusResult, PriceResult, BatchPriceItem, BatchPriceResult, QuoteResult, CrossSellResult, AlternativeResult, SpecSynonymResult, SpecExplanationResult, InstallationTipsResult, LocationResult, MemoryEntry, StoreMemoryResult, RecallMemoryResult, ForgetMemoryResult, ListMemoriesResult, HealthCheckResult, } from "./mcp-client";
export { SearchCache, LRUCache, getSearchCache, resetSearchCache } from "./search-cache";
export type { CacheStats } from "./search-cache";
export { TrieSearch, buildProductTrie, getGlobalTrie, setGlobalTrie, resetGlobalTrie } from "./trie-search";
export type { ProductSummary, PrefixSearchResult } from "./trie-search";
export { InputProcessor, createInputProcessor, extractHardwareEntities, InputProcessorConfigSchema, HARDWARE_PRODUCT_NAMES, HARDWARE_SPEC_PATTERNS, HARDWARE_BRANDS, QUANTITY_PATTERN, } from "./input-processor";
export type { InputProcessorConfig, HardwareEntities, ProcessedInput } from "./input-processor";
export { BaseError, ValidationError, SystemError, extractErrorMessage } from "./errors";
export { LogLevel, createContextLogger, createTimer, logPerformance, resetLogger, getLogger, log } from "./logger";
export type { LogContext, PerformanceContext, LoggerConfig } from "./logger";
export { DatabaseManager, getDatabaseManager, initializeDatabase, closeDatabase, SessionStore, createSessionStore, } from "./persistence";
export type { DatabaseConfig, SessionData, ConversationMessage } from "./persistence";
export { TaskDispatcher, ResultIntegrator, createTaskDispatcher, AGENT_CAPABILITIES } from "./task-dispatcher";
export type { TaskStatus, Task, TaskResult, IntegratedResult } from "./task-dispatcher";
export { BackoffStrategy, retry, DEFAULT_RETRY_CONFIG, BackoffStrategySchema, RetryConfigSchema, exponentialBackoff, fixedInterval, linearBackoff, randomJitter, } from "./retry";
export type { RetryConfig, RetryContext, RetryAttempt, RetryResult } from "./retry";
export { INTENT_SCENARIOS, matchScenarios, getScenariosByCategory, getScenarioById, aggregateProducts, getAllCategories, getScenarioStats, } from "./intent-map";
export type { IntentScenario, ScenarioCategory } from "./intent-map";
export { CROSS_SELL_RULES, ALTERNATIVE_RULES, SCENARIO_RULES, ALL_RECOMMENDATION_RULES, matchCrossSell, matchAlternative, matchScenario, getComprehensiveRecommendations, getPersonalizedRecommendations, getPreferredBrands, recordPurchase, getCustomerProfile, clearCustomerProfiles, getRuleStats, getRulesByType, getRuleById, } from "./recommendation-rules";
export type { RecommendationType, AlternativeType, RecommendationRule, PurchaseRecord, CustomerProfile, RecommendationResult, } from "./recommendation-rules";
export { OrchestratorStateMachine, DeduplicationFilter, NothingNewDetector, SystemPromptInjector, CooldownTimer, AntiRepetitionOrchestrator, createAntiRepetitionOrchestrator, createStateMachine, createDeduplicationFilter, createNothingNewDetector, createCooldownTimer, STATE_PROMPTS, DEFAULT_DEDUP_CONFIG, DEFAULT_NOTHING_NEW_CONFIG, DEFAULT_COOLDOWN_CONFIG, } from "./anti-repetition";
export type { OrchestratorState, StateEvent, DeduplicationConfig, NothingNewConfig, CooldownConfig, AntiRepetitionConfig, OutputDecision, OutputRecord, EventTracker, } from "./anti-repetition";
export { correctSearchQuery, correctSearchQueries, isKnownTypo, isKnownPinyin, getTypoCorrection, getPinyinMapping, getCorrectionStats, levenshteinDistance, similarity, } from "./search-correction";
export type { CorrectionResult } from "./search-correction";
export { AccountingManager, createAccountingManager, } from "./accounting";
export type { SalesRecord, SalesItem, StockMovement, DailySummary, WeeklySummary, MonthlySummary, EstimateResult, EnhancedBatchQuote, BatchQuoteItem, } from "./accounting";
export interface ReceptionistSystemConfig {
    receptionist?: Partial<ReceptionistConfig>;
    mcpServerPath?: string;
    enableLogging?: boolean;
    persistence?: {
        enabled: boolean;
        dbPath?: string;
        autoSave?: boolean;
        autoSaveIntervalMs?: number;
    };
}
interface SystemMetrics {
    totalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    averageResponseTime: number;
}
/**
 * 接待员系统 - 封装ReceptionistAgent，提供系统级方法
 *
 * 功能：
 * - 请求处理与性能追踪
 * - 系统状态查询
 * - 优雅关闭
 */
export declare class ReceptionistSystem {
    private receptionist;
    private config;
    private readonly logger;
    private metrics;
    constructor(config?: ReceptionistSystemConfig);
    /**
     * 处理用户请求
     */
    processRequest(userMessage: string): Promise<{
        response: import("./receptionist").ReceptionistResponse;
        executionTime: number;
    }>;
    private updateAverageResponseTime;
    /**
     * 获取系统状态
     */
    getSystemStatus(): {
        name: string;
        description: string;
        metrics: SystemMetrics;
    };
    /**
     * 获取指标
     */
    getMetrics(): SystemMetrics;
    /**
     * 获取接待员Agent实例
     */
    getReceptionist(): ReceptionistAgent;
    /**
     * 重置系统
     */
    reset(): void;
    /**
     * 优雅关闭系统
     */
    shutdown(): Promise<void>;
}
/**
 * 创建接待员系统实例
 */
export declare function createReceptionistSystem(config?: ReceptionistSystemConfig): ReceptionistSystem;
/**
 * 默认系统配置
 */
export declare const DEFAULT_CONFIG: ReceptionistSystemConfig;
/**
 * 快速创建默认接待员系统
 */
export declare function createDefaultReceptionistSystem(): ReceptionistSystem;
//# sourceMappingURL=index.d.ts.map