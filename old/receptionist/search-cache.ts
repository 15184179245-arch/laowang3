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

// ─── 缓存条目 ─────────────────────────────────────────────────────────────────

interface CacheEntry<T> {
  readonly value: T
  readonly createdAt: number
  readonly accessCount: number
  readonly lastAccessAt: number
}

// ─── 缓存统计 ─────────────────────────────────────────────────────────────────

export interface CacheStats {
  readonly hits: number
  readonly misses: number
  readonly hitRate: number
  readonly size: number
  readonly maxSize: number
  readonly evictions: number
}

// ─── LRU缓存实现 ─────────────────────────────────────────────────────────────

/**
 * 基于Map的LRU缓存（Map按插入顺序迭代，天然支持LRU）
 *
 * 不引入第三方依赖，利用JS Map的insertion-order特性实现O(1)的LRU。
 */
export class LRUCache<K, V> {
  private readonly map = new Map<K, CacheEntry<V>>()
  private readonly maxSize: number
  private readonly ttlMs: number
  private hits = 0
  private misses = 0
  private evictions = 0

  constructor(maxSize: number = 1000, ttlMs: number = 10 * 60 * 1000) {
    this.maxSize = maxSize
    this.ttlMs = ttlMs
  }

  get(key: K): V | undefined {
    const entry = this.map.get(key)
    if (!entry) {
      this.misses++
      return undefined
    }

    // TTL过期检查
    if (Date.now() - entry.createdAt > this.ttlMs) {
      this.map.delete(key)
      this.misses++
      return undefined
    }

    // LRU：删除后重新插入，移到末尾（最近使用）
    this.map.delete(key)
    this.map.set(key, {
      ...entry,
      accessCount: entry.accessCount + 1,
      lastAccessAt: Date.now(),
    })

    this.hits++
    return entry.value
  }

  set(key: K, value: V): void {
    // 已存在则删除（稍后重新插入到末尾）
    if (this.map.has(key)) {
      this.map.delete(key)
    }

    // 容量满时淘汰最旧的（Map头部）
    while (this.map.size >= this.maxSize) {
      const oldest = this.map.keys().next().value
      if (oldest !== undefined) {
        this.map.delete(oldest)
        this.evictions++
      }
    }

    this.map.set(key, {
      value,
      createdAt: Date.now(),
      accessCount: 0,
      lastAccessAt: Date.now(),
    })
  }

  has(key: K): boolean {
    const entry = this.map.get(key)
    if (!entry) return false
    // TTL过期检查
    if (Date.now() - entry.createdAt > this.ttlMs) {
      this.map.delete(key)
      return false
    }
    return true
  }

  delete(key: K): boolean {
    return this.map.delete(key)
  }

  clear(): void {
    this.map.clear()
    this.hits = 0
    this.misses = 0
    this.evictions = 0
  }

  get size(): number {
    return this.map.size
  }

  getStats(): CacheStats {
    const total = this.hits + this.misses
    return {
      hits: this.hits,
      misses: this.misses,
      hitRate: total > 0 ? this.hits / total : 0,
      size: this.map.size,
      maxSize: this.maxSize,
      evictions: this.evictions,
    }
  }
}

// ─── 搜索缓存专用封装 ────────────────────────────────────────────────────────

/** 搜索缓存键格式 — normalizes keyword to match Python _normalize_keyword */
function searchCacheKey(keyword: string, limit: number): string {
  let kw = keyword.trim().toLowerCase()
  // Full-width → half-width (matching Python _normalize_keyword)
  kw = kw.replace(/[\uff01-\uff5e]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
  kw = kw.replace(/\u3000/g, ' ')
  // Collapse whitespace
  kw = kw.replace(/\s+/g, ' ').trim()
  return `${kw}:${limit}`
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
export class SearchCache {
  private readonly cache: LRUCache<string, unknown>

  constructor(maxSize: number = 1000, ttlMs: number = 10 * 60 * 1000) {
    this.cache = new LRUCache(maxSize, ttlMs)
  }

  /**
   * 获取缓存的搜索结果
   */
  get<T>(keyword: string, limit: number): T | undefined {
    return this.cache.get(searchCacheKey(keyword, limit)) as T | undefined
  }

  /**
   * 缓存搜索结果
   */
  set<T>(keyword: string, limit: number, result: T): void {
    this.cache.set(searchCacheKey(keyword, limit), result)
  }

  /**
   * 检查缓存是否存在
   */
  has(keyword: string, limit: number): boolean {
    return this.cache.has(searchCacheKey(keyword, limit))
  }

  /**
   * 删除特定缓存条目
   */
  delete(keyword: string, limit: number): boolean {
    return this.cache.delete(searchCacheKey(keyword, limit))
  }

  /**
   * 清空所有缓存
   */
  clear(): void {
    this.cache.clear()
  }

  /**
   * 获取缓存统计
   */
  getStats(): CacheStats {
    return this.cache.getStats()
  }

  /**
   * 获取命中率（0-1）
   */
  getHitRate(): number {
    return this.getStats().hitRate
  }
}

// ─── 全局缓存实例 ────────────────────────────────────────────────────────────

let globalSearchCache: SearchCache | null = null

/**
 * 获取全局搜索缓存实例（单例）
 */
export function getSearchCache(): SearchCache {
  if (!globalSearchCache) {
    globalSearchCache = new SearchCache()
  }
  return globalSearchCache
}

/**
 * 重置全局缓存（用于测试）
 */
export function resetSearchCache(): void {
  if (globalSearchCache) {
    globalSearchCache.clear()
  }
  globalSearchCache = null
}
