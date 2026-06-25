/**
 * 老王3.0 降级策略模块 — 条件评估与策略执行
 */
import type { ConditionContext, FallbackConfig, FallbackCondition, FallbackResult, StrategyExecutionContext } from "./fallback-types";
export declare const evaluateCondition: (condition: FallbackCondition, context: ConditionContext) => boolean;
export declare const executeStrategy: <T>(context: StrategyExecutionContext<T>) => Promise<FallbackResult<T>>;
export declare const createCacheFallback: (condition: FallbackCondition, cacheTtlMs?: number) => FallbackConfig;
export declare const createDefaultFallback: <T>(condition: FallbackCondition, defaultValue: T) => FallbackConfig;
export declare const createBackupServiceFallback: (condition: FallbackCondition, backupServiceUrl: string) => FallbackConfig;
export declare const createSimplifiedFallback: (condition: FallbackCondition, handler: () => unknown) => FallbackConfig;
export declare const createRejectFallback: (condition: FallbackCondition) => FallbackConfig;
export declare const createDefaultFallbackChain: <T>(condition: FallbackCondition, defaultValue: T, simplifiedHandler?: () => unknown) => ReadonlyArray<FallbackConfig>;
//# sourceMappingURL=fallback-strategies.d.ts.map