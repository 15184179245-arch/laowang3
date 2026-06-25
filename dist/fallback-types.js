/**
 * 老王3.0 降级策略模块 — 类型定义与 Zod Schema
 */
import { z } from "zod";
// ── 降级策略常量 ──────────────────────────────────────────────
export const FallbackStrategy = {
    CACHE: "cache",
    DEFAULT: "default",
    BACKUP_SERVICE: "backup-service",
    SIMPLIFIED: "simplified",
    REJECT: "reject",
};
// ── 断路器状态常量 ────────────────────────────────────────────
export const CircuitState = {
    CLOSED: "closed",
    OPEN: "open",
    HALF_OPEN: "half-open",
};
// ── Zod Schema (边界验证) ─────────────────────────────────────
export const FallbackStrategySchema = z.enum([
    "cache",
    "default",
    "backup-service",
    "simplified",
    "reject",
]);
export const CircuitStateSchema = z.enum(["closed", "open", "half-open"]);
export const FallbackConditionSchema = z.object({
    errorTypes: z.array(z.string()).optional(),
    timeoutMs: z.number().positive().optional(),
    circuitState: z.enum(["open"]).optional(),
    resourceThreshold: z.number().min(0).max(100).optional(),
});
export const FallbackConfigSchema = z.object({
    strategy: FallbackStrategySchema,
    condition: FallbackConditionSchema,
    cacheTtlMs: z.number().positive().optional(),
    defaultValue: z.unknown().optional(),
    backupServiceUrl: z.string().url().optional(),
});
export const FallbackResultSchema = z.object({
    used: z.boolean(),
    strategy: FallbackStrategySchema,
    value: z.unknown().optional(),
    reason: z.string(),
    timestamp: z.date(),
});
//# sourceMappingURL=fallback-types.js.map