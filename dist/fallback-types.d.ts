/**
 * 老王3.0 降级策略模块 — 类型定义与 Zod Schema
 */
import { z } from "zod";
export declare const FallbackStrategy: {
    readonly CACHE: "cache";
    readonly DEFAULT: "default";
    readonly BACKUP_SERVICE: "backup-service";
    readonly SIMPLIFIED: "simplified";
    readonly REJECT: "reject";
};
export type FallbackStrategy = (typeof FallbackStrategy)[keyof typeof FallbackStrategy];
export declare const CircuitState: {
    readonly CLOSED: "closed";
    readonly OPEN: "open";
    readonly HALF_OPEN: "half-open";
};
export type CircuitState = (typeof CircuitState)[keyof typeof CircuitState];
export declare const FallbackStrategySchema: z.ZodEnum<["cache", "default", "backup-service", "simplified", "reject"]>;
export declare const CircuitStateSchema: z.ZodEnum<["closed", "open", "half-open"]>;
export declare const FallbackConditionSchema: z.ZodObject<{
    errorTypes: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    timeoutMs: z.ZodOptional<z.ZodNumber>;
    circuitState: z.ZodOptional<z.ZodEnum<["open"]>>;
    resourceThreshold: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    timeoutMs?: number | undefined;
    circuitState?: "open" | undefined;
    errorTypes?: string[] | undefined;
    resourceThreshold?: number | undefined;
}, {
    timeoutMs?: number | undefined;
    circuitState?: "open" | undefined;
    errorTypes?: string[] | undefined;
    resourceThreshold?: number | undefined;
}>;
export declare const FallbackConfigSchema: z.ZodObject<{
    strategy: z.ZodEnum<["cache", "default", "backup-service", "simplified", "reject"]>;
    condition: z.ZodObject<{
        errorTypes: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        timeoutMs: z.ZodOptional<z.ZodNumber>;
        circuitState: z.ZodOptional<z.ZodEnum<["open"]>>;
        resourceThreshold: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        timeoutMs?: number | undefined;
        circuitState?: "open" | undefined;
        errorTypes?: string[] | undefined;
        resourceThreshold?: number | undefined;
    }, {
        timeoutMs?: number | undefined;
        circuitState?: "open" | undefined;
        errorTypes?: string[] | undefined;
        resourceThreshold?: number | undefined;
    }>;
    cacheTtlMs: z.ZodOptional<z.ZodNumber>;
    defaultValue: z.ZodOptional<z.ZodUnknown>;
    backupServiceUrl: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    strategy: "cache" | "default" | "backup-service" | "simplified" | "reject";
    condition: {
        timeoutMs?: number | undefined;
        circuitState?: "open" | undefined;
        errorTypes?: string[] | undefined;
        resourceThreshold?: number | undefined;
    };
    cacheTtlMs?: number | undefined;
    defaultValue?: unknown;
    backupServiceUrl?: string | undefined;
}, {
    strategy: "cache" | "default" | "backup-service" | "simplified" | "reject";
    condition: {
        timeoutMs?: number | undefined;
        circuitState?: "open" | undefined;
        errorTypes?: string[] | undefined;
        resourceThreshold?: number | undefined;
    };
    cacheTtlMs?: number | undefined;
    defaultValue?: unknown;
    backupServiceUrl?: string | undefined;
}>;
export declare const FallbackResultSchema: z.ZodObject<{
    used: z.ZodBoolean;
    strategy: z.ZodEnum<["cache", "default", "backup-service", "simplified", "reject"]>;
    value: z.ZodOptional<z.ZodUnknown>;
    reason: z.ZodString;
    timestamp: z.ZodDate;
}, "strip", z.ZodTypeAny, {
    reason: string;
    used: boolean;
    strategy: "cache" | "default" | "backup-service" | "simplified" | "reject";
    timestamp: Date;
    value?: unknown;
}, {
    reason: string;
    used: boolean;
    strategy: "cache" | "default" | "backup-service" | "simplified" | "reject";
    timestamp: Date;
    value?: unknown;
}>;
export interface FallbackCondition {
    readonly errorTypes?: ReadonlyArray<string> | undefined;
    readonly timeoutMs?: number | undefined;
    readonly circuitState?: "open" | undefined;
    readonly resourceThreshold?: number | undefined;
}
export interface FallbackConfig {
    readonly strategy: FallbackStrategy;
    readonly condition: FallbackCondition;
    readonly cacheTtlMs?: number | undefined;
    readonly defaultValue?: unknown | undefined;
    readonly backupServiceUrl?: string | undefined;
    readonly simplifiedHandler?: (() => unknown) | undefined;
}
export interface FallbackResult<T> {
    readonly used: boolean;
    readonly strategy: FallbackStrategy;
    readonly value: T | undefined;
    readonly reason: string;
    readonly timestamp: Date;
}
export interface FallbackHistoryEntry {
    readonly id: string;
    readonly timestamp: Date;
    readonly strategy: FallbackStrategy;
    readonly reason: string;
    readonly triggerCondition: FallbackCondition;
    readonly success: boolean;
    readonly durationMs: number;
    readonly metadata?: Readonly<Record<string, unknown>> | undefined;
}
export type FallbackCallback = (result: FallbackResult<unknown>) => void;
export interface ResourceUsage {
    readonly cpuPercent: number;
    readonly memoryPercent: number;
}
export interface CacheProvider<T> {
    get(key: string): T | undefined;
    set(key: string, value: T, ttlMs: number): void;
    has(key: string): boolean;
    delete(key: string): boolean;
}
export interface BackupServiceCaller<T> {
    call(url: string): Promise<T>;
}
export interface ConditionContext {
    readonly error?: Error | undefined;
    readonly elapsedMs?: number | undefined;
    readonly circuitState?: CircuitState | undefined;
    readonly resourceUsage?: ResourceUsage | undefined;
}
export interface StrategyExecutionContext<T> {
    readonly config: FallbackConfig;
    readonly cache?: CacheProvider<T> | undefined;
    readonly cacheKey?: string | undefined;
    readonly backupCaller?: BackupServiceCaller<T> | undefined;
    readonly reason: string;
}
export interface FallbackManagerConfig {
    readonly maxHistorySize: number;
    readonly enableCallbacks: boolean;
    readonly defaultCacheTtlMs: number;
}
//# sourceMappingURL=fallback-types.d.ts.map