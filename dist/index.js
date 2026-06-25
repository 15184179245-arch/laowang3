/**
 * 接待员Agent主入口 - 五金店AI店员助手
 *
 * Barrel file：统一导出所有子模块 + 系统级封装
 */
import { ReceptionistAgent, createReceptionist } from "./receptionist";
import { createContextLogger, createTimer, logPerformance } from "./logger";
// ─── 模块导出 ────────────────────────────────────────────────────────────────────
// 接待员Agent
export { ReceptionistAgent, createReceptionist, DEFAULT_SYSTEM_PROMPT, ReceptionistConfigSchema, detectIntent, extractEntities } from "./receptionist";
// MCP客户端
export { MCPClient, createMCPClient } from "./mcp-client";
// 搜索缓存
export { SearchCache, LRUCache, getSearchCache, resetSearchCache } from "./search-cache";
// Trie前缀搜索
export { TrieSearch, buildProductTrie, getGlobalTrie, setGlobalTrie, resetGlobalTrie } from "./trie-search";
// 输入处理器
export { InputProcessor, createInputProcessor, extractHardwareEntities, InputProcessorConfigSchema, HARDWARE_PRODUCT_NAMES, HARDWARE_SPEC_PATTERNS, HARDWARE_BRANDS, QUANTITY_PATTERN, } from "./input-processor";
// 错误处理
export { BaseError, ValidationError, SystemError, extractErrorMessage } from "./errors";
// 日志
export { LogLevel, createContextLogger, createTimer, logPerformance, resetLogger, getLogger, log } from "./logger";
// 持久化
export { DatabaseManager, getDatabaseManager, initializeDatabase, closeDatabase, SessionStore, createSessionStore, } from "./persistence";
// 任务调度
export { TaskDispatcher, ResultIntegrator, createTaskDispatcher, AGENT_CAPABILITIES } from "./task-dispatcher";
// 重试机制
export { BackoffStrategy, retry, DEFAULT_RETRY_CONFIG, BackoffStrategySchema, RetryConfigSchema, exponentialBackoff, fixedInterval, linearBackoff, randomJitter, } from "./retry";
// 意图场景映射
export { INTENT_SCENARIOS, matchScenarios, getScenariosByCategory, getScenarioById, aggregateProducts, getAllCategories, getScenarioStats, } from "./intent-map";
// 推荐规则引擎
export { CROSS_SELL_RULES, ALTERNATIVE_RULES, SCENARIO_RULES, ALL_RECOMMENDATION_RULES, matchCrossSell, matchAlternative, matchScenario, getComprehensiveRecommendations, getPersonalizedRecommendations, getPreferredBrands, recordPurchase, getCustomerProfile, clearCustomerProfiles, getRuleStats, getRulesByType, getRuleById, } from "./recommendation-rules";
// 反重复机制
export { OrchestratorStateMachine, DeduplicationFilter, NothingNewDetector, SystemPromptInjector, CooldownTimer, AntiRepetitionOrchestrator, createAntiRepetitionOrchestrator, createStateMachine, createDeduplicationFilter, createNothingNewDetector, createCooldownTimer, STATE_PROMPTS, DEFAULT_DEDUP_CONFIG, DEFAULT_NOTHING_NEW_CONFIG, DEFAULT_COOLDOWN_CONFIG, } from "./anti-repetition";
// 搜索纠错
export { correctSearchQuery, correctSearchQueries, isKnownTypo, isKnownPinyin, getTypoCorrection, getPinyinMapping, getCorrectionStats, levenshteinDistance, similarity, } from "./search-correction";
// 记账估价
export { AccountingManager, createAccountingManager, } from "./accounting";
/**
 * 接待员系统 - 封装ReceptionistAgent，提供系统级方法
 *
 * 功能：
 * - 请求处理与性能追踪
 * - 系统状态查询
 * - 优雅关闭
 */
export class ReceptionistSystem {
    receptionist;
    config;
    logger;
    metrics;
    constructor(config = {}) {
        this.config = config;
        this.receptionist = createReceptionist(config.receptionist);
        this.logger = createContextLogger({ agentName: "receptionist-system" });
        this.metrics = {
            totalRequests: 0,
            successfulRequests: 0,
            failedRequests: 0,
            averageResponseTime: 0,
        };
    }
    /**
     * 处理用户请求
     */
    async processRequest(userMessage) {
        const timer = createTimer("receptionist-system.processRequest");
        const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
        const contextLogger = this.logger.child({ requestId });
        contextLogger.info({ messageLength: userMessage.length }, "开始处理用户请求");
        const startTime = Date.now();
        this.metrics.totalRequests++;
        try {
            await this.receptionist.ensureConnected();
            const response = await this.receptionist.processInput({
                message: userMessage,
            });
            const executionTime = Date.now() - startTime;
            this.metrics.successfulRequests++;
            this.updateAverageResponseTime(executionTime);
            const duration = timer.stop("用户请求处理完成");
            logPerformance(contextLogger, { operation: "receptionist-system.processRequest", duration });
            return { response, executionTime };
        }
        catch (error) {
            this.metrics.failedRequests++;
            const executionTime = Date.now() - startTime;
            contextLogger.error({ error, executionTime }, "用户请求处理失败");
            return {
                response: {
                    message: `抱歉，处理您的请求时出现错误：${error instanceof Error ? error.message : "未知错误"}`,
                    intent: "unknown",
                    entities: { productNames: [], specs: [], quantities: [], brands: [] },
                    success: false,
                },
                executionTime,
            };
        }
    }
    updateAverageResponseTime(executionTime) {
        const total = this.metrics.successfulRequests;
        this.metrics.averageResponseTime =
            (this.metrics.averageResponseTime * (total - 1) + executionTime) / total;
    }
    /**
     * 获取系统状态
     */
    getSystemStatus() {
        return {
            name: this.config.receptionist?.name || "laowang",
            description: this.config.receptionist?.description || "老王3.0 五金店AI店员助手",
            metrics: { ...this.metrics },
        };
    }
    /**
     * 获取指标
     */
    getMetrics() {
        return { ...this.metrics };
    }
    /**
     * 获取接待员Agent实例
     */
    getReceptionist() {
        return this.receptionist;
    }
    /**
     * 重置系统
     */
    reset() {
        this.receptionist.resetConversation();
        this.metrics = {
            totalRequests: 0,
            successfulRequests: 0,
            failedRequests: 0,
            averageResponseTime: 0,
        };
    }
    /**
     * 优雅关闭系统
     */
    async shutdown() {
        await this.receptionist.shutdown();
        this.metrics = {
            totalRequests: 0,
            successfulRequests: 0,
            failedRequests: 0,
            averageResponseTime: 0,
        };
    }
}
/**
 * 创建接待员系统实例
 */
export function createReceptionistSystem(config) {
    return new ReceptionistSystem(config);
}
/**
 * 默认系统配置
 */
export const DEFAULT_CONFIG = {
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
};
/**
 * 快速创建默认接待员系统
 */
export function createDefaultReceptionistSystem() {
    return createReceptionistSystem(DEFAULT_CONFIG);
}
//# sourceMappingURL=index.js.map