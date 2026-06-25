/**
 * 老王3.0 降级策略模块 — 内存缓存提供者
 */
import type { CacheProvider } from "./fallback-types";
export declare class MemoryCacheProvider<T> implements CacheProvider<T> {
    private readonly store;
    get(key: string): T | undefined;
    set(key: string, value: T, ttlMs: number): void;
    has(key: string): boolean;
    delete(key: string): boolean;
    cleanup(): number;
    get size(): number;
}
//# sourceMappingURL=fallback-cache.d.ts.map