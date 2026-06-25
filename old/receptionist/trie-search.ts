/**
 * Trie字典树前缀联想搜索
 *
 * 用于五金店商品的前缀自动补全，支持：
 * - 商品名称前缀（"扳手" → "扳手", "扳手套件"）
 * - 拼音前缀（"bansh" → "扳手"）
 * - 首字母前缀（"bs" → "扳手"）
 * - 规格前缀（"M8" → "M8*60", "M8螺母"）
 * - 混合前缀（"4分" → "4分管", "4分接头"）
 *
 * 性能特性：
 * - 插入：O(m)，m = key长度
 * - 搜索：O(m)，m = prefix长度
 * - 空间：O(n*m)，n = 商品数，m = 平均key长度
 */

// ─── Types ─────────────────────────────────────────────────────────────────────

/** 单个商品摘要（用于搜索结果） */
export interface ProductSummary {
  readonly id: number
  readonly name: string
  readonly spec: string | null
  readonly category: string | null
  readonly brand: string | null
  readonly sell_price: number | null
  readonly stock_qty: number | null
  readonly pinyin: string | null
  readonly initials: string | null
}

/** Trie节点 */
interface TrieNode {
  children: Map<string, TrieNode>
  productIds: Set<number>
  isEnd: boolean
}

/** 前缀搜索结果 */
export interface PrefixSearchResult {
  readonly prefix: string
  readonly productIds: readonly number[]
  readonly matchCount: number
}

// ─── TrieSearch Class ──────────────────────────────────────────────────────────

export class TrieSearch {
  private root: TrieNode
  private productMap: Map<number, ProductSummary>
  private _size: number

  constructor() {
    this.root = this.createNode()
    this.productMap = new Map()
    this._size = 0
  }

  private createNode(): TrieNode {
    return { children: new Map(), productIds: new Set(), isEnd: false }
  }

  /** 商品总数 */
  get size(): number {
    return this._size
  }

  /** 已索引的key数量（一个商品可能有多个key） */
  get keyCount(): number {
    let count = 0
    const walk = (node: TrieNode): void => {
      if (node.isEnd) count++
      for (const child of node.children.values()) {
        walk(child)
      }
    }
    walk(this.root)
    return count
  }

  /**
   * 插入一个key→productId的映射
   * 沿途每个节点都记录productId，支持前缀搜索
   */
  insert(key: string, productId: number): void {
    if (!key) return
    const normalized = key.toLowerCase()
    let node = this.root
    for (const char of normalized) {
      let child = node.children.get(char)
      if (!child) {
        child = this.createNode()
        node.children.set(char, child)
      }
      node = child
      node.productIds.add(productId)
    }
    node.isEnd = true
  }

  /**
   * 前缀搜索：返回所有以prefix开头的key对应的productId
   * 时间复杂度：O(prefix.length)
   */
  search(prefix: string): number[] {
    if (!prefix) return []
    const normalized = prefix.toLowerCase()
    let node = this.root
    for (const char of normalized) {
      const child = node.children.get(char)
      if (!child) return []
      node = child
    }
    return [...node.productIds]
  }

  /**
   * 前缀搜索并返回商品详情
   */
  searchProducts(prefix: string, limit = 20): ProductSummary[] {
    const ids = this.search(prefix)
    const results: ProductSummary[] = []
    for (const id of ids) {
      const product = this.productMap.get(id)
      if (product) {
        results.push(product)
        if (results.length >= limit) break
      }
    }
    return results
  }

  /**
   * 收集以prefix开头的所有完整key
   * 用于自动补全建议
   */
  collectKeys(prefix: string, limit = 20): string[] {
    if (!prefix) return []
    const normalized = prefix.toLowerCase()
    let node = this.root
    for (const char of normalized) {
      const child = node.children.get(char)
      if (!child) return []
      node = child
    }
    const keys: string[] = []
    this.dfsCollectKeys(node, normalized, keys, limit)
    return keys
  }

  private dfsCollectKeys(node: TrieNode, current: string, keys: string[], limit: number): void {
    if (keys.length >= limit) return
    if (node.isEnd) keys.push(current)
    for (const [char, child] of node.children) {
      this.dfsCollectKeys(child, current + char, keys, limit)
      if (keys.length >= limit) return
    }
  }

  /**
   * 注册商品摘要（用于后续返回详情）
   */
  registerProduct(product: ProductSummary): void {
    if (!this.productMap.has(product.id)) {
      this.productMap.set(product.id, product)
      this._size++
    }
  }

  /**
   * 检查是否存在以prefix开头的key
   */
  hasPrefix(prefix: string): boolean {
    if (!prefix) return false
    const normalized = prefix.toLowerCase()
    let node = this.root
    for (const char of normalized) {
      const child = node.children.get(char)
      if (!child) return false
      node = child
    }
    return node.children.size > 0 || node.isEnd
  }

  /**
   * 清空所有数据
   */
  clear(): void {
    this.root = this.createNode()
    this.productMap.clear()
    this._size = 0
  }
}

// ─── Builder Function ──────────────────────────────────────────────────────────

/**
 * 从商品列表构建Trie树
 *
 * 为每个商品建立多维度索引：
 * - 名称（中文）
 * - 拼音全拼
 * - 拼音首字母
 * - 规格
 * - 品牌
 */
export function buildProductTrie(products: readonly ProductSummary[]): TrieSearch {
  const trie = new TrieSearch()

  for (const product of products) {
    trie.registerProduct(product)

    // 按名称索引
    if (product.name) {
      trie.insert(product.name, product.id)
    }

    // 按拼音索引
    if (product.pinyin) {
      trie.insert(product.pinyin, product.id)
    }

    // 按首字母索引
    if (product.initials) {
      trie.insert(product.initials, product.id)
    }

    // 按规格索引（如 "M8*60", "4分", "DN15"）
    if (product.spec) {
      trie.insert(product.spec, product.id)
    }

    // 按品牌索引
    if (product.brand) {
      trie.insert(product.brand, product.id)
    }
  }

  return trie
}

// ─── Singleton Management ──────────────────────────────────────────────────────

let _globalTrie: TrieSearch | null = null

/** 获取全局Trie实例 */
export function getGlobalTrie(): TrieSearch | null {
  return _globalTrie
}

/** 设置全局Trie实例 */
export function setGlobalTrie(trie: TrieSearch): void {
  _globalTrie = trie
}

/** 重置全局Trie（用于测试） */
export function resetGlobalTrie(): void {
  _globalTrie = null
}
