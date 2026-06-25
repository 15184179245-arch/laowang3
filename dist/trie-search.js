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
// ─── TrieSearch Class ──────────────────────────────────────────────────────────
export class TrieSearch {
    root;
    productMap;
    _size;
    constructor() {
        this.root = this.createNode();
        this.productMap = new Map();
        this._size = 0;
    }
    createNode() {
        return { children: new Map(), productIds: new Set(), isEnd: false };
    }
    /** 商品总数 */
    get size() {
        return this._size;
    }
    /** 已索引的key数量（一个商品可能有多个key） */
    get keyCount() {
        let count = 0;
        const walk = (node) => {
            if (node.isEnd)
                count++;
            for (const child of node.children.values()) {
                walk(child);
            }
        };
        walk(this.root);
        return count;
    }
    /**
     * 插入一个key→productId的映射
     * 沿途每个节点都记录productId，支持前缀搜索
     */
    insert(key, productId) {
        if (!key)
            return;
        const normalized = key.toLowerCase();
        let node = this.root;
        for (const char of normalized) {
            let child = node.children.get(char);
            if (!child) {
                child = this.createNode();
                node.children.set(char, child);
            }
            node = child;
            node.productIds.add(productId);
        }
        node.isEnd = true;
    }
    /**
     * 前缀搜索：返回所有以prefix开头的key对应的productId
     * 时间复杂度：O(prefix.length)
     */
    search(prefix) {
        if (!prefix)
            return [];
        const normalized = prefix.toLowerCase();
        let node = this.root;
        for (const char of normalized) {
            const child = node.children.get(char);
            if (!child)
                return [];
            node = child;
        }
        return [...node.productIds];
    }
    /**
     * 前缀搜索并返回商品详情
     */
    searchProducts(prefix, limit = 20) {
        const ids = this.search(prefix);
        const results = [];
        for (const id of ids) {
            const product = this.productMap.get(id);
            if (product) {
                results.push(product);
                if (results.length >= limit)
                    break;
            }
        }
        return results;
    }
    /**
     * 收集以prefix开头的所有完整key
     * 用于自动补全建议
     */
    collectKeys(prefix, limit = 20) {
        if (!prefix)
            return [];
        const normalized = prefix.toLowerCase();
        let node = this.root;
        for (const char of normalized) {
            const child = node.children.get(char);
            if (!child)
                return [];
            node = child;
        }
        const keys = [];
        this.dfsCollectKeys(node, normalized, keys, limit);
        return keys;
    }
    dfsCollectKeys(node, current, keys, limit) {
        if (keys.length >= limit)
            return;
        if (node.isEnd)
            keys.push(current);
        for (const [char, child] of node.children) {
            this.dfsCollectKeys(child, current + char, keys, limit);
            if (keys.length >= limit)
                return;
        }
    }
    /**
     * 注册商品摘要（用于后续返回详情）
     */
    registerProduct(product) {
        if (!this.productMap.has(product.id)) {
            this.productMap.set(product.id, product);
            this._size++;
        }
    }
    /**
     * 检查是否存在以prefix开头的key
     */
    hasPrefix(prefix) {
        if (!prefix)
            return false;
        const normalized = prefix.toLowerCase();
        let node = this.root;
        for (const char of normalized) {
            const child = node.children.get(char);
            if (!child)
                return false;
            node = child;
        }
        return node.children.size > 0 || node.isEnd;
    }
    /**
     * 清空所有数据
     */
    clear() {
        this.root = this.createNode();
        this.productMap.clear();
        this._size = 0;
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
export function buildProductTrie(products) {
    const trie = new TrieSearch();
    for (const product of products) {
        trie.registerProduct(product);
        // 按名称索引
        if (product.name) {
            trie.insert(product.name, product.id);
        }
        // 按拼音索引
        if (product.pinyin) {
            trie.insert(product.pinyin, product.id);
        }
        // 按首字母索引
        if (product.initials) {
            trie.insert(product.initials, product.id);
        }
        // 按规格索引（如 "M8*60", "4分", "DN15"）
        if (product.spec) {
            trie.insert(product.spec, product.id);
        }
        // 按品牌索引
        if (product.brand) {
            trie.insert(product.brand, product.id);
        }
    }
    return trie;
}
// ─── Singleton Management ──────────────────────────────────────────────────────
let _globalTrie = null;
/** 获取全局Trie实例 */
export function getGlobalTrie() {
    return _globalTrie;
}
/** 设置全局Trie实例 */
export function setGlobalTrie(trie) {
    _globalTrie = trie;
}
/** 重置全局Trie（用于测试） */
export function resetGlobalTrie() {
    _globalTrie = null;
}
//# sourceMappingURL=trie-search.js.map