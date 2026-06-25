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
/** 单个商品摘要（用于搜索结果） */
export interface ProductSummary {
    readonly id: number;
    readonly name: string;
    readonly spec: string | null;
    readonly category: string | null;
    readonly brand: string | null;
    readonly sell_price: number | null;
    readonly stock_qty: number | null;
    readonly pinyin: string | null;
    readonly initials: string | null;
}
/** 前缀搜索结果 */
export interface PrefixSearchResult {
    readonly prefix: string;
    readonly productIds: readonly number[];
    readonly matchCount: number;
}
export declare class TrieSearch {
    private root;
    private productMap;
    private _size;
    constructor();
    private createNode;
    /** 商品总数 */
    get size(): number;
    /** 已索引的key数量（一个商品可能有多个key） */
    get keyCount(): number;
    /**
     * 插入一个key→productId的映射
     * 沿途每个节点都记录productId，支持前缀搜索
     */
    insert(key: string, productId: number): void;
    /**
     * 前缀搜索：返回所有以prefix开头的key对应的productId
     * 时间复杂度：O(prefix.length)
     */
    search(prefix: string): number[];
    /**
     * 前缀搜索并返回商品详情
     */
    searchProducts(prefix: string, limit?: number): ProductSummary[];
    /**
     * 收集以prefix开头的所有完整key
     * 用于自动补全建议
     */
    collectKeys(prefix: string, limit?: number): string[];
    private dfsCollectKeys;
    /**
     * 注册商品摘要（用于后续返回详情）
     */
    registerProduct(product: ProductSummary): void;
    /**
     * 检查是否存在以prefix开头的key
     */
    hasPrefix(prefix: string): boolean;
    /**
     * 清空所有数据
     */
    clear(): void;
}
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
export declare function buildProductTrie(products: readonly ProductSummary[]): TrieSearch;
/** 获取全局Trie实例 */
export declare function getGlobalTrie(): TrieSearch | null;
/** 设置全局Trie实例 */
export declare function setGlobalTrie(trie: TrieSearch): void;
/** 重置全局Trie（用于测试） */
export declare function resetGlobalTrie(): void;
//# sourceMappingURL=trie-search.d.ts.map