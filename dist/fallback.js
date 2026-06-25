/**
 * 老王3.0 降级策略模块 — 管理器
 *
 * 类型定义见 fallback-types.ts
 * 缓存实现见 fallback-cache.ts
 * 条件评估、策略执行、工厂函数见 fallback-strategies.ts
 */
import { CircuitState, FallbackStrategy } from "./fallback-types";
import { MemoryCacheProvider } from "./fallback-cache";
import { evaluateCondition, executeStrategy } from "./fallback-strategies";
let fallbackIdCounter = 0;
const generateFallbackId = () => {
    fallbackIdCounter++;
    return `fb_${Date.now()}_${fallbackIdCounter}`;
};
const DEFAULT_MANAGER_CONFIG = {
    maxHistorySize: 100,
    enableCallbacks: true,
    defaultCacheTtlMs: 60_000,
};
export class FallbackManager {
    config;
    cache;
    history = [];
    callbacks = [];
    circuitState = CircuitState.CLOSED;
    constructor(config = {}) {
        this.config = { ...DEFAULT_MANAGER_CONFIG, ...config };
        this.cache = new MemoryCacheProvider();
    }
    onFallback(callback) {
        this.callbacks.push(callback);
    }
    removeCallback(callback) {
        const index = this.callbacks.indexOf(callback);
        if (index >= 0) {
            this.callbacks.splice(index, 1);
            return true;
        }
        return false;
    }
    setCircuitState(state) {
        this.circuitState = state;
    }
    getCircuitState() {
        return this.circuitState;
    }
    setCache(key, value, ttlMs) {
        this.cache.set(key, value, ttlMs ?? this.config.defaultCacheTtlMs);
    }
    getCache() {
        return this.cache;
    }
    async execute(fallbackConfig, context, options = {}) {
        const startTime = Date.now();
        if (!evaluateCondition(fallbackConfig.condition, context)) {
            return {
                used: false,
                strategy: fallbackConfig.strategy,
                value: undefined,
                reason: "降级条件未满足",
                timestamp: new Date(),
            };
        }
        const reason = this.buildReason(fallbackConfig.condition, context);
        const result = await executeStrategy({
            config: fallbackConfig,
            cache: this.cache,
            cacheKey: options.cacheKey,
            backupCaller: options.backupCaller,
            reason,
        });
        this.addToHistory({
            strategy: fallbackConfig.strategy,
            reason,
            triggerCondition: fallbackConfig.condition,
            success: result.used,
            durationMs: Date.now() - startTime,
        });
        if (this.config.enableCallbacks) {
            this.dispatchCallbacks(result);
        }
        return result;
    }
    async executeChain(fallbackConfigs, context, options = {}) {
        const emptyResult = {
            used: false,
            strategy: FallbackStrategy.REJECT,
            value: undefined,
            reason: "无可用的降级策略",
            timestamp: new Date(),
        };
        if (fallbackConfigs.length === 0) {
            return emptyResult;
        }
        const firstConfig = fallbackConfigs[0];
        if (firstConfig === undefined) {
            return emptyResult;
        }
        const reason = this.buildReason(firstConfig.condition, context);
        const startTime = Date.now();
        const errors = [];
        for (const config of fallbackConfigs) {
            const result = await executeStrategy({
                config,
                cache: this.cache,
                cacheKey: options.cacheKey,
                backupCaller: options.backupCaller,
                reason,
            });
            if (result.used) {
                this.addToHistory({
                    strategy: config.strategy,
                    reason,
                    triggerCondition: config.condition,
                    success: true,
                    durationMs: Date.now() - startTime,
                });
                if (this.config.enableCallbacks) {
                    this.dispatchCallbacks(result);
                }
                return result;
            }
            errors.push(`${config.strategy}: ${result.reason}`);
        }
        const failedResult = {
            used: false,
            strategy: FallbackStrategy.REJECT,
            value: undefined,
            reason: `所有降级策略均失败: ${errors.join(" → ")}`,
            timestamp: new Date(),
        };
        this.addToHistory({
            strategy: FallbackStrategy.REJECT,
            reason: failedResult.reason,
            triggerCondition: firstConfig.condition,
            success: false,
            durationMs: Date.now() - startTime,
        });
        if (this.config.enableCallbacks) {
            this.dispatchCallbacks(failedResult);
        }
        return failedResult;
    }
    getHistory(limit) {
        return limit === undefined ? [...this.history] : this.history.slice(-limit);
    }
    clearHistory() {
        this.history.length = 0;
    }
    getStatus() {
        return {
            circuitState: this.circuitState,
            historySize: this.history.length,
            cacheSize: this.cache.size,
            callbackCount: this.callbacks.length,
            config: { ...this.config },
        };
    }
    cleanupCache() {
        return this.cache.cleanup();
    }
    buildReason(condition, context) {
        const parts = [];
        if (condition.errorTypes !== undefined && context.error !== undefined) {
            parts.push(`错误类型匹配: ${context.error.constructor.name}`);
        }
        if (condition.timeoutMs !== undefined && context.elapsedMs !== undefined) {
            parts.push(`超时: ${context.elapsedMs}ms >= ${condition.timeoutMs}ms`);
        }
        if (condition.circuitState === "open" && context.circuitState === CircuitState.OPEN) {
            parts.push("断路器已打开");
        }
        if (condition.resourceThreshold !== undefined && context.resourceUsage !== undefined) {
            parts.push(`资源阈值: CPU=${context.resourceUsage.cpuPercent}%, 内存=${context.resourceUsage.memoryPercent}%`);
        }
        return parts.length > 0 ? parts.join("; ") : "降级条件满足";
    }
    addToHistory(entry) {
        this.history.push({ id: generateFallbackId(), timestamp: new Date(), ...entry });
        while (this.history.length > this.config.maxHistorySize) {
            this.history.shift();
        }
    }
    dispatchCallbacks(result) {
        for (const callback of this.callbacks) {
            try {
                callback(result);
            }
            catch (error) {
                console.error("[FallbackManager] 回调执行失败:", error);
            }
        }
    }
}
// ── 管理器工厂 ────────────────────────────────────────────────
export const createFallbackManager = (config) => new FallbackManager(config);
export const createFallbackManagerWithLogging = (logger, config) => {
    const manager = new FallbackManager(config);
    manager.onFallback((result) => {
        logger.warn("降级策略已触发", {
            strategy: result.strategy,
            used: result.used,
            reason: result.reason,
            timestamp: result.timestamp.toISOString(),
        });
    });
    return manager;
};
// ── Re-exports ────────────────────────────────────────────────
export { FallbackStrategy, CircuitState, FallbackStrategySchema, CircuitStateSchema, FallbackConditionSchema, FallbackConfigSchema, FallbackResultSchema } from "./fallback-types";
export { MemoryCacheProvider } from "./fallback-cache";
export { evaluateCondition, executeStrategy, createCacheFallback, createDefaultFallback, createBackupServiceFallback, createSimplifiedFallback, createRejectFallback, createDefaultFallbackChain } from "./fallback-strategies";
//# sourceMappingURL=fallback.js.map