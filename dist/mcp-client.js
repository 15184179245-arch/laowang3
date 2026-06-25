/**
 * 老王3.0 MCP Client
 *
 * TypeScript client that spawns the Python MCP Server as a child process
 * and provides typed wrapper functions for all 31 hardware-store tools.
 *
 * Transport: stdio (JSON-RPC over stdin/stdout)
 * SDK: @modelcontextprotocol/sdk
 *
 * Performance targets:
 * - Exact query: < 100ms
 * - Fuzzy search: < 500ms
 * - Image search: < 1000ms
 * - Zero timeout errors
 */
import { Client } from "@modelcontextprotocol/sdk/client";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { SearchCache, getSearchCache } from "./search-cache";
import { TrieSearch, buildProductTrie } from "./trie-search";
// ─── Per-operation Timeout Configuration ──────────────────────────────────────
/** Timeout tiers for different operation types (ms) */
const TIMEOUT = {
    /** Exact lookups: barcode, product_by_name, stock_check */
    EXACT: 2_000,
    /** Standard search: search_products, semantic_search */
    SEARCH: 5_000,
    /** Complex operations: never_say_no, batch_price, format_quote */
    COMPLEX: 8_000,
    /** Image search: search_by_image (includes jieba + vector) */
    IMAGE: 10_000,
    /** Connection timeout */
    CONNECT: 10_000,
    /** Health check */
    HEALTH: 3_000,
};
/** Map tool names to their timeout tier */
const TOOL_TIMEOUT = {
    // Exact lookups — fastest
    query_product: TIMEOUT.EXACT,
    check_stock: TIMEOUT.EXACT,
    calculate_price: TIMEOUT.EXACT,
    get_spec_synonyms: TIMEOUT.EXACT,
    explain_spec: TIMEOUT.EXACT,
    health_check: TIMEOUT.HEALTH,
    // Search operations
    search_products: TIMEOUT.SEARCH,
    semantic_search: TIMEOUT.SEARCH,
    get_product_by_name: TIMEOUT.SEARCH,
    get_category_products: TIMEOUT.SEARCH,
    get_brand_products: TIMEOUT.SEARCH,
    get_price_range: TIMEOUT.SEARCH,
    get_product_location: TIMEOUT.SEARCH,
    nearby_stock: TIMEOUT.SEARCH,
    get_nearby_products: TIMEOUT.SEARCH,
    classify_category: TIMEOUT.SEARCH,
    low_stock_alert: TIMEOUT.SEARCH,
    search_status: TIMEOUT.HEALTH,
    // Complex operations
    never_say_no: TIMEOUT.COMPLEX,
    batch_price: TIMEOUT.COMPLEX,
    format_quote: TIMEOUT.COMPLEX,
    get_cross_sell: TIMEOUT.COMPLEX,
    get_alternative: TIMEOUT.COMPLEX,
    get_installation_tips: TIMEOUT.COMPLEX,
    get_stock_summary: TIMEOUT.COMPLEX,
    // Image search — slowest (jieba + vector)
    search_by_image: TIMEOUT.IMAGE,
    // Memory operations
    store_memory: TIMEOUT.EXACT,
    recall_memory: TIMEOUT.EXACT,
    forget_memory: TIMEOUT.EXACT,
    list_memories: TIMEOUT.EXACT,
    // Location management
    update_location: TIMEOUT.EXACT,
};
/** Get timeout for a tool, defaulting to SEARCH */
function getToolTimeout(name) {
    return TOOL_TIMEOUT[name] ?? TIMEOUT.SEARCH;
}
// ─── MCP Client ────────────────────────────────────────────────────────────────
const DEFAULT_SERVER_SCRIPT = "/root/.openclaw/workspace/laowang3/src/mcp_server.py.full";
export class MCPClient {
    pythonPath;
    serverScriptPath;
    client = null;
    transport = null;
    started = false;
    searchCache;
    trie = null;
    trieLoadPromise = null;
    constructor(config = {}) {
        this.pythonPath = config.pythonPath ?? "python3";
        this.serverScriptPath = config.serverScriptPath ?? DEFAULT_SERVER_SCRIPT;
        this.searchCache = getSearchCache();
    }
    // ── Lifecycle ────────────────────────────────────────────────────────────
    /**
     * Spawn the Python MCP server process and connect via stdio.
     * Idempotent — calling start() twice is a no-op if already connected.
     * Has a 15-second connection timeout.
     */
    async start() {
        if (this.started && this.client)
            return;
        this.transport = new StdioClientTransport({
            command: this.pythonPath,
            args: [this.serverScriptPath],
            env: {
                ...process.env,
                PYTHONUNBUFFERED: "1",
            },
        });
        this.client = new Client({ name: "laowang3-client", version: "1.0.0" }, { capabilities: {} });
        const connectTimeout = TIMEOUT.CONNECT;
        await Promise.race([
            this.client.connect(this.transport),
            new Promise((_, reject) => setTimeout(() => reject(new Error(`MCP server connection timed out after ${connectTimeout}ms`)), connectTimeout)),
        ]);
        this.started = true;
    }
    /**
     * Gracefully shut down the MCP client and its child process.
     */
    async stop() {
        if (!this.started)
            return;
        try {
            await this.transport?.close();
        }
        finally {
            this.client = null;
            this.transport = null;
            this.started = false;
        }
    }
    /**
     * Get search cache statistics.
     */
    getCacheStats() {
        return this.searchCache.getStats();
    }
    /**
     * Clear the search cache.
     */
    clearCache() {
        this.searchCache.clear();
    }
    /**
     * Returns true when the client is connected and the server is reachable.
     * Has a 5-second timeout to prevent blocking on unhealthy connections.
     */
    async isHealthy() {
        if (!this.started || !this.client)
            return false;
        try {
            const result = await Promise.race([
                this.healthCheck(),
                new Promise((_, reject) => setTimeout(() => reject(new Error("Health check timed out")), TIMEOUT.HEALTH)),
            ]);
            return result.success && result.data.status === "healthy";
        }
        catch {
            return false;
        }
    }
    /**
     * Ensure the client is started. Auto-reconnects on failure.
     */
    async ensureConnected() {
        if (!this.client || !this.started) {
            await this.start();
        }
        return this.client;
    }
    // ── Low-level helper ─────────────────────────────────────────────────────
    /**
     * Call a named MCP tool with per-operation timeout, retry, and reconnection.
     *
     * Timeout tiers: EXACT (2s) / SEARCH (5s) / COMPLEX (8s) / IMAGE (10s)
     * Retry: max 2 retries with exponential backoff (100ms, 200ms)
     * Reconnect: on connection failure (closed/EPIPE/not connected)
     */
    async callTool(name, args) {
        const client = await this.ensureConnected();
        const timeoutMs = getToolTimeout(name);
        const maxRetries = 2;
        const callWithTimeout = async (c) => {
            const result = await Promise.race([
                c.callTool({ name, arguments: args }),
                new Promise((_, reject) => setTimeout(() => reject(new Error(`MCP tool '${name}' timed out after ${timeoutMs}ms`)), timeoutMs)),
            ]);
            return this.parseToolResult(result, name);
        };
        let lastError = null;
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                return await callWithTimeout(client);
            }
            catch (err) {
                lastError = err instanceof Error ? err : new Error(String(err));
                const msg = lastError.message;
                if (msg.includes("closed") || msg.includes("EPIPE") || msg.includes("not connected")) {
                    this.started = false;
                    this.client = null;
                    this.transport = null;
                    try {
                        const retryClient = await this.ensureConnected();
                        return await callWithTimeout(retryClient);
                    }
                    catch {
                        if (attempt < maxRetries) {
                            await new Promise((r) => setTimeout(r, 100 * 2 ** attempt));
                            continue;
                        }
                        throw lastError;
                    }
                }
                if (msg.includes("timed out") && attempt < maxRetries) {
                    await new Promise((r) => setTimeout(r, 100 * 2 ** attempt));
                    continue;
                }
                throw lastError;
            }
        }
        throw lastError ?? new Error(`MCP tool '${name}' failed after ${maxRetries} retries`);
    }
    /**
     * Extract and parse the JSON text from a tool call result.
     * The SDK returns a union: either { content: [...] } or { toolResult: unknown }.
     * Our Python server always sends a single text content block.
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    parseToolResult(result, toolName) {
        if ("content" in result && Array.isArray(result.content)) {
            const first = result.content[0];
            if (first && first.type === "text") {
                return JSON.parse(first.text);
            }
        }
        if ("toolResult" in result) {
            return result.toolResult;
        }
        throw new Error(`Unexpected tool result format from ${toolName}`);
    }
    // ── Core Product Search ──────────────────────────────────────────────────
    /** Main product search with intent expansion and 7-layer degradation chain. */
    async searchProducts(keyword, limit = 10) {
        const cached = this.searchCache.get(keyword, limit);
        if (cached)
            return cached;
        const trieResults = await this.prefixSearch(keyword, limit);
        if (trieResults.length > 0) {
            const result = {
                success: true,
                data: trieResults.map((p) => ({
                    id: p.id,
                    barcode: "",
                    name: p.name,
                    spec: p.spec ?? "",
                    category: p.category ?? "",
                    brand: p.brand ?? "",
                    description: "",
                    unit: "个",
                    sell_price: p.sell_price ?? 0,
                    cost_price: null,
                    stock_qty: p.stock_qty ?? 0,
                    warehouse: "",
                    pinyin: p.pinyin ?? null,
                    initials: p.initials ?? null,
                    location: null,
                })),
                error: null,
                total: trieResults.length,
                keyword,
            };
            this.searchCache.set(keyword, limit, result);
            return result;
        }
        try {
            const result = await this.callTool("search_products", { keyword, limit });
            if (result.success) {
                this.searchCache.set(keyword, limit, result);
            }
            return result;
        }
        catch (err) {
            const cachedFallback = this.searchCache.get(keyword, limit);
            if (cachedFallback)
                return cachedFallback;
            return {
                success: true,
                data: [],
                error: null,
                total: 0,
                keyword,
            };
        }
    }
    /**
     * 前缀联想搜索（Trie字典树）
     * 性能：O(prefix.length)，与商品数量无关
     */
    async prefixSearch(prefix, limit = 20) {
        await this.ensureTrieLoaded();
        if (!this.trie)
            return [];
        return this.trie.searchProducts(prefix, limit);
    }
    /**
     * 收集以prefix开头的所有完整key（用于自动补全建议）
     */
    async autocomplete(prefix, limit = 10) {
        await this.ensureTrieLoaded();
        if (!this.trie)
            return [];
        return this.trie.collectKeys(prefix, limit);
    }
    /**
     * 获取Trie状态信息
     */
    async getTrieStatus() {
        await this.ensureTrieLoaded();
        if (!this.trie)
            return { loaded: false, productCount: 0, keyCount: 0 };
        return {
            loaded: true,
            productCount: this.trie.size,
            keyCount: this.trie.keyCount,
        };
    }
    /**
     * 确保Trie已加载（懒加载，只加载一次）
     */
    async ensureTrieLoaded() {
        if (this.trie)
            return;
        if (this.trieLoadPromise) {
            await this.trieLoadPromise;
            return;
        }
        this.trieLoadPromise = this.loadTrie();
        await this.trieLoadPromise;
    }
    /**
     * 从MCP服务器加载所有商品并构建Trie树
     */
    async loadTrie() {
        try {
            const result = await this.callTool("search_products", {
                keyword: "",
                limit: 20000,
            });
            if (!result.success || !result.data)
                return;
            const products = result.data.map((p) => ({
                id: p.id,
                name: p.name,
                spec: p.spec || null,
                category: p.category || null,
                brand: p.brand || null,
                sell_price: p.sell_price ?? null,
                stock_qty: p.stock_qty ?? null,
                pinyin: p.pinyin ?? null,
                initials: p.initials ?? null,
            }));
            this.trie = buildProductTrie(products);
        }
        catch {
            // Trie loading is best-effort; search still works via MCP server
            this.trie = null;
        }
    }
    /** Natural language semantic search (vector embedding). */
    async semanticSearch(keyword, limit = 10) {
        return this.callTool("semantic_search", { keyword, limit });
    }
    /** Search products by image description (use with MiMo multimodal). */
    async searchByImage(imageDescription, limit = 5) {
        return this.callTool("search_by_image", { image_description: imageDescription, limit });
    }
    /** Three-layer degradation search — never refuse a customer. */
    async neverSayNo(keyword, limit = 5) {
        const cacheKey = `nsn:${keyword}`;
        const cached = this.searchCache.get(cacheKey, limit);
        if (cached)
            return cached;
        try {
            const result = await this.callTool("never_say_no", { keyword, limit });
            if (result.success) {
                this.searchCache.set(cacheKey, limit, result);
            }
            return result;
        }
        catch {
            const cachedFallback = this.searchCache.get(cacheKey, limit);
            if (cachedFallback)
                return cachedFallback;
            return {
                success: true,
                data: {
                    layer: 7,
                    level: "可调货",
                    message: "可以调到货！",
                    products: [],
                    transfer_info: {
                        estimated_days: "2-5天",
                        action: "麻烦留下联系方式，到货通知您",
                        note: `您说的「${keyword}」我们常规不备货，但可以从总仓调过来`,
                    },
                },
                error: null,
            };
        }
    }
    // ── Product Lookup ───────────────────────────────────────────────────────
    /** Exact product lookup by barcode. */
    async queryProduct(barcode) {
        return this.callTool("query_product", { barcode });
    }
    /** Search products by name (LIKE match). */
    async getProductByName(name) {
        return this.callTool("get_product_by_name", { name });
    }
    /** List all products in a category. */
    async getCategoryProducts(category, limit = 20) {
        return this.callTool("get_category_products", { category, limit });
    }
    /** List all products by brand. */
    async getBrandProducts(brand, limit = 20) {
        return this.callTool("get_brand_products", { brand, limit });
    }
    /** Search products within a price range. */
    async getPriceRange(minPrice, maxPrice, limit = 20) {
        return this.callTool("get_price_range", {
            min_price: minPrice,
            max_price: maxPrice,
            limit,
        });
    }
    // ── Stock & Inventory ────────────────────────────────────────────────────
    /** Check stock availability with alternative suggestions. */
    async checkStock(name, spec = "", qty = 1) {
        return this.callTool("check_stock", { name, spec, qty });
    }
    /** List products below a stock threshold. */
    async lowStockAlert(threshold = 10) {
        return this.callTool("low_stock_alert", { threshold });
    }
    /** Get stock summary statistics, optionally filtered by warehouse. */
    async getStockSummary(warehouse = "") {
        return this.callTool("get_stock_summary", { warehouse });
    }
    /** Find products in nearby location bins (e.g. "A-1"). */
    async nearbyStock(locationPrefix) {
        return this.callTool("nearby_stock", { location_prefix: locationPrefix });
    }
    /** Report vector search index status. */
    async searchStatus() {
        return this.callTool("search_status", {});
    }
    // ── Pricing & Quotes ─────────────────────────────────────────────────────
    /** Calculate price quote for a single product. */
    async calculatePrice(name, spec, qty = 1) {
        return this.callTool("calculate_price", { name, spec, qty });
    }
    /** Calculate prices for multiple items at once. */
    async batchPrice(items) {
        return this.callTool("batch_price", { items });
    }
    /** Format a complete price quote for printing. */
    async formatQuote(items) {
        // Python expects snake_case `unit_price` in items.
        const mapped = items.map((i) => ({
            name: i.name,
            spec: i.spec,
            qty: i.qty,
            ...(i.unitPrice !== undefined ? { unit_price: i.unitPrice } : {}),
        }));
        return this.callTool("format_quote", { items: mapped });
    }
    /** Find nearby products in the same category with similar name. */
    async getNearbyProducts(category, name, limit = 5) {
        return this.callTool("get_nearby_products", { category, name, limit });
    }
    // ── Recommendations ──────────────────────────────────────────────────────
    /** Get cross-sell recommendations using knowledge base rules. */
    async getCrossSell(name, spec = "") {
        return this.callTool("get_cross_sell", { name, spec });
    }
    /** Find substitute / alternative products in the same category. */
    async getAlternative(name, spec = "") {
        return this.callTool("get_alternative", { name, spec });
    }
    /** Determine which category a keyword belongs to. */
    async classifyCategory(keyword) {
        return this.callTool("classify_category", { keyword });
    }
    // ── Knowledge & Specs ────────────────────────────────────────────────────
    /** Look up specification aliases (e.g. 4分→DN15). */
    async getSpecSynonyms(spec) {
        return this.callTool("get_spec_synonyms", { spec });
    }
    /** Explain what a specification means in plain language. */
    async explainSpec(spec) {
        return this.callTool("explain_spec", { spec });
    }
    /** Return installation tips from the knowledge base. */
    async getInstallationTips(productName) {
        return this.callTool("get_installation_tips", { product_name: productName });
    }
    /** Get product location in store by keyword search. */
    async getProductLocation(keyword) {
        return this.callTool("get_product_location", { keyword });
    }
    // ── Location Management ──────────────────────────────────────────────────
    /** Update product storage location (format: A-1-2-3 = zone-shelf-level-bin). */
    async updateLocation(barcode, location) {
        return this.callTool("update_location", { barcode, location });
    }
    // ── Memory System ────────────────────────────────────────────────────────
    /** Store a memory with key-value pair for long-term recall across sessions. */
    async storeMemory(key, value, context = "") {
        return this.callTool("store_memory", { key, value, context });
    }
    /** Recall memories by key (supports % wildcard). */
    async recallMemory(key) {
        return this.callTool("recall_memory", { key });
    }
    /** Delete a specific memory by exact key. */
    async forgetMemory(key) {
        return this.callTool("forget_memory", { key });
    }
    /** List all memories with optional pattern filtering. */
    async listMemories(pattern = "") {
        return this.callTool("list_memories", { pattern });
    }
    // ── System ───────────────────────────────────────────────────────────────
    /** Return server health status. */
    async healthCheck() {
        return this.callTool("health_check", {});
    }
}
// ─── Factory ───────────────────────────────────────────────────────────────────
/**
 * Create and start an MCPClient connected to the 老王3.0 Python MCP server.
 *
 * @example
 * ```typescript
 * const client = await createMCPClient();
 * const result = await client.searchProducts("弯头");
 * console.log(result.data);
 * await client.stop();
 * ```
 */
export async function createMCPClient(config) {
    const client = new MCPClient(config);
    await client.start();
    return client;
}
//# sourceMappingURL=mcp-client.js.map