/**
 * 老王3.0 降级策略模块 — 条件评估与策略执行
 */
import { CircuitState, FallbackStrategy } from "./fallback-types";
export const evaluateCondition = (condition, context) => {
    if (condition.errorTypes !== undefined && condition.errorTypes.length > 0) {
        if (context.error !== undefined) {
            const errorName = context.error.constructor.name;
            const errorMessage = context.error.message;
            const matches = condition.errorTypes.some((type) => errorName.includes(type) || errorMessage.includes(type));
            if (matches)
                return true;
        }
    }
    if (condition.timeoutMs !== undefined && context.elapsedMs !== undefined) {
        if (context.elapsedMs >= condition.timeoutMs)
            return true;
    }
    if (condition.circuitState === "open" && context.circuitState === CircuitState.OPEN) {
        return true;
    }
    if (condition.resourceThreshold !== undefined && context.resourceUsage !== undefined) {
        if (context.resourceUsage.cpuPercent >= condition.resourceThreshold ||
            context.resourceUsage.memoryPercent >= condition.resourceThreshold) {
            return true;
        }
    }
    return false;
};
export const executeStrategy = async (context) => {
    const { config, cache, cacheKey, backupCaller, reason } = context;
    const timestamp = new Date();
    switch (config.strategy) {
        case FallbackStrategy.CACHE: {
            if (cache === undefined || cacheKey === undefined) {
                return {
                    used: false,
                    strategy: FallbackStrategy.CACHE,
                    value: undefined,
                    reason: "缓存提供者或缓存键未配置",
                    timestamp,
                };
            }
            const cached = cache.get(cacheKey);
            if (cached === undefined) {
                return {
                    used: false,
                    strategy: FallbackStrategy.CACHE,
                    value: undefined,
                    reason: `缓存未命中: ${cacheKey}`,
                    timestamp,
                };
            }
            return { used: true, strategy: FallbackStrategy.CACHE, value: cached, reason, timestamp };
        }
        case FallbackStrategy.DEFAULT: {
            return {
                used: true,
                strategy: FallbackStrategy.DEFAULT,
                value: config.defaultValue,
                reason,
                timestamp,
            };
        }
        case FallbackStrategy.BACKUP_SERVICE: {
            if (backupCaller === undefined || config.backupServiceUrl === undefined) {
                return {
                    used: false,
                    strategy: FallbackStrategy.BACKUP_SERVICE,
                    value: undefined,
                    reason: "备用服务调用者或URL未配置",
                    timestamp,
                };
            }
            try {
                const value = await backupCaller.call(config.backupServiceUrl);
                return { used: true, strategy: FallbackStrategy.BACKUP_SERVICE, value, reason, timestamp };
            }
            catch (error) {
                return {
                    used: false,
                    strategy: FallbackStrategy.BACKUP_SERVICE,
                    value: undefined,
                    reason: `备用服务调用失败: ${error instanceof Error ? error.message : "未知错误"}`,
                    timestamp,
                };
            }
        }
        case FallbackStrategy.SIMPLIFIED: {
            if (config.simplifiedHandler === undefined) {
                return {
                    used: false,
                    strategy: FallbackStrategy.SIMPLIFIED,
                    value: undefined,
                    reason: "简化处理器未配置",
                    timestamp,
                };
            }
            try {
                const value = config.simplifiedHandler();
                return { used: true, strategy: FallbackStrategy.SIMPLIFIED, value, reason, timestamp };
            }
            catch (error) {
                return {
                    used: false,
                    strategy: FallbackStrategy.SIMPLIFIED,
                    value: undefined,
                    reason: `简化处理器执行失败: ${error instanceof Error ? error.message : "未知错误"}`,
                    timestamp,
                };
            }
        }
        case FallbackStrategy.REJECT: {
            return { used: true, strategy: FallbackStrategy.REJECT, value: undefined, reason, timestamp };
        }
    }
};
// ── 预定义降级策略工厂 ────────────────────────────────────────
export const createCacheFallback = (condition, cacheTtlMs) => ({
    strategy: FallbackStrategy.CACHE,
    condition,
    cacheTtlMs,
});
export const createDefaultFallback = (condition, defaultValue) => ({
    strategy: FallbackStrategy.DEFAULT,
    condition,
    defaultValue,
});
export const createBackupServiceFallback = (condition, backupServiceUrl) => ({
    strategy: FallbackStrategy.BACKUP_SERVICE,
    condition,
    backupServiceUrl,
});
export const createSimplifiedFallback = (condition, handler) => ({
    strategy: FallbackStrategy.SIMPLIFIED,
    condition,
    simplifiedHandler: handler,
});
export const createRejectFallback = (condition) => ({
    strategy: FallbackStrategy.REJECT,
    condition,
});
export const createDefaultFallbackChain = (condition, defaultValue, simplifiedHandler) => [
    createCacheFallback(condition),
    createDefaultFallback(condition, defaultValue),
    ...(simplifiedHandler !== undefined
        ? [createSimplifiedFallback(condition, simplifiedHandler)]
        : []),
    createRejectFallback(condition),
];
//# sourceMappingURL=fallback-strategies.js.map