/**
 * 老王3.0 搜索缓存层
 *
 * LRU缓存用于热门搜索结果，减少重复的MCP调用和SQL查询。
 * 支持TTL过期、命中率追踪、容量限制。
 *
 * 性能目标：
 * - 热门搜索响应 < 200ms（缓存命中时 < 10ms）
 * - 缓存命中率 > 80%
 */
export interface CacheStats {
    readonly hits: number;
    readonly misses: number;
    readonly hitRate: number;
    readonly size: number;
    readonly maxSize: number;
    readonly evictions: number;
}
/**
 * 基于Map的LRU缓存（Map按插入顺序迭代，天然支持LRU）
 *
 * 不引入第三方依赖，利用JS Map的insertion-order特性实现O(1)的LRU。
 */
export declare class LRUCache<K, V> {
    private readonly map;
    private readonly maxSize;
    private readonly ttlMs;
    private hits;
    private misses;
    private evictions;
    constructor(maxSize?: number, ttlMs?: number);
    get(key: K): V | undefined;
    set(key: K, value: V): void;
    has(key: K): boolean;
    delete(key: K): boolean;
    clear(): void;
    get size(): number;
    getStats(): CacheStats;
}
/**
 * 搜索结果缓存管理器
 *
 * 用法：
 * ```ts
 * const cache = new SearchCache()
 * const cached = cache.get("弯头", 10)
 * if (cached) return cached
 * const result = await mcpClient.searchProducts("弯头", 10)
 * cache.set("弯头", 10, result)
 * ```
 */
export declare class SearchCache {
    private readonly cache;
    constructor(maxSize?: number, ttlMs?: number);
    /**
     * 获取缓存的搜索结果
     */
    get<T>(keyword: string, limit: number): T | undefined;
    /**
     * 缓存搜索结果
     */
    set<T>(keyword: string, limit: number, result: T): void;
    /**
     * 检查缓存是否存在
     */
    has(keyword: string, limit: number): boolean;
    /**
     * 删除特定缓存条目
     */
    delete(keyword: string, limit: number): boolean;
    /**
     * 清空所有缓存
     */
    clear(): void;
    /**
     * 获取缓存统计
     */
    getStats(): CacheStats;
    /**
     * 获取命中率（0-1）
     */
    getHitRate(): number;
}
/**
 * 获取全局搜索缓存实例（单例）
 */
export declare function getSearchCache(): SearchCache;
/**
 * 重置全局缓存（用于测试）
 */
export declare function resetSearchCache(): void;
//# sourceMappingURL=search-cache.d.ts.map