/**
 * 老王3.0 降级策略模块 — 管理器
 *
 * 类型定义见 fallback-types.ts
 * 缓存实现见 fallback-cache.ts
 * 条件评估、策略执行、工厂函数见 fallback-strategies.ts
 */
import type { CacheProvider, ConditionContext, FallbackCallback, FallbackConfig, FallbackHistoryEntry, FallbackManagerConfig, FallbackResult, BackupServiceCaller } from "./fallback-types";
import { CircuitState } from "./fallback-types";
export declare class FallbackManager {
    private readonly config;
    private readonly cache;
    private readonly history;
    private readonly callbacks;
    private circuitState;
    constructor(config?: Partial<FallbackManagerConfig>);
    onFallback(callback: FallbackCallback): void;
    removeCallback(callback: FallbackCallback): boolean;
    setCircuitState(state: CircuitState): void;
    getCircuitState(): CircuitState;
    setCache<T>(key: string, value: T, ttlMs?: number): void;
    getCache<T>(): CacheProvider<T>;
    execute<T>(fallbackConfig: FallbackConfig, context: ConditionContext, options?: {
        cacheKey?: string | undefined;
        backupCaller?: BackupServiceCaller<T> | undefined;
    }): Promise<FallbackResult<T>>;
    executeChain<T>(fallbackConfigs: ReadonlyArray<FallbackConfig>, context: ConditionContext, options?: {
        cacheKey?: string | undefined;
        backupCaller?: BackupServiceCaller<T> | undefined;
    }): Promise<FallbackResult<T>>;
    getHistory(limit?: number): ReadonlyArray<FallbackHistoryEntry>;
    clearHistory(): void;
    getStatus(): Readonly<{
        circuitState: CircuitState;
        historySize: number;
        cacheSize: number;
        callbackCount: number;
        config: FallbackManagerConfig;
    }>;
    cleanupCache(): number;
    private buildReason;
    private addToHistory;
    private dispatchCallbacks;
}
export declare const createFallbackManager: (config?: Partial<FallbackManagerConfig>) => FallbackManager;
export declare const createFallbackManagerWithLogging: (logger: {
    warn: (msg: string, meta?: Record<string, unknown>) => void;
}, config?: Partial<FallbackManagerConfig>) => FallbackManager;
export { FallbackStrategy, CircuitState, FallbackStrategySchema, CircuitStateSchema, FallbackConditionSchema, FallbackConfigSchema, FallbackResultSchema } from "./fallback-types";
export { MemoryCacheProvider } from "./fallback-cache";
export { evaluateCondition, executeStrategy, createCacheFallback, createDefaultFallback, createBackupServiceFallback, createSimplifiedFallback, createRejectFallback, createDefaultFallbackChain } from "./fallback-strategies";
export type { FallbackCondition, FallbackConfig, FallbackResult, FallbackHistoryEntry, FallbackCallback, ResourceUsage, CacheProvider, BackupServiceCaller, ConditionContext, StrategyExecutionContext, FallbackManagerConfig } from "./fallback-types";
//# sourceMappingURL=fallback.d.ts.map