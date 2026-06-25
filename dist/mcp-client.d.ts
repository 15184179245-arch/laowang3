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
import { type ProductSummary } from "./trie-search";
/** Every Python tool returns this envelope via _ok() / _err(). */
interface MCPResponse<T> {
    readonly success: boolean;
    readonly data: T;
    readonly error: string | null;
}
interface Product {
    readonly id: number;
    readonly barcode: string;
    readonly name: string;
    readonly spec: string;
    readonly category: string;
    readonly brand: string;
    readonly description: string;
    readonly unit: string;
    readonly sell_price: number;
    readonly cost_price: number | null;
    readonly stock_qty: number;
    readonly warehouse: string;
    readonly pinyin: string | null;
    readonly initials: string | null;
    readonly location: string | null;
}
interface SearchResult extends MCPResponse<readonly Product[]> {
    readonly total: number;
    readonly keyword: string;
}
interface NeverSayNoResult extends MCPResponse<{
    readonly layer: number;
    readonly level: string;
    readonly message: string;
    readonly products: readonly Product[];
    readonly cross_sell?: readonly Product[];
    readonly location_tip?: string;
    readonly reason?: string;
    readonly note?: string;
    readonly transfer_info?: {
        readonly estimated_days: string;
        readonly action: string;
        readonly note: string;
    };
}> {
}
interface ProductListResult extends MCPResponse<readonly Product[]> {
    readonly total: number;
}
interface StockCheckItem extends Product {
    readonly enough: boolean;
}
interface StockCheckResult extends MCPResponse<readonly StockCheckItem[]> {
    readonly alternatives: readonly Product[];
}
interface StockSummaryItem {
    readonly warehouse: string;
    readonly product_count: number;
    readonly total_stock: number;
    readonly total_value: number;
}
interface StockSummaryResult extends MCPResponse<readonly StockSummaryItem[]> {
}
interface SearchStatusResult extends MCPResponse<{
    readonly total_products: number;
    readonly indexed_vectors: number;
    readonly embedding_model: string;
    readonly vector_dim: number;
    readonly hybrid_search_enabled: boolean;
}> {
}
interface PriceResult extends MCPResponse<{
    readonly product: string;
    readonly spec: string;
    readonly unit: string;
    readonly unit_price: number;
    readonly qty: number;
    readonly subtotal: number;
    readonly cost_total: number | null;
}> {
}
interface BatchPriceItem {
    readonly name: string;
    readonly spec: string;
    readonly unit_price?: number;
    readonly qty: number;
    readonly subtotal?: number;
    readonly found: boolean;
    readonly error?: string;
}
interface BatchPriceResult extends MCPResponse<{
    readonly items: readonly BatchPriceItem[];
    readonly grand_total: number;
    readonly item_count: number;
}> {
}
interface QuoteResult extends MCPResponse<{
    readonly quote_text: string;
    readonly lines: readonly string[];
    readonly total: number;
    readonly item_count: number;
}> {
}
interface CrossSellResult extends MCPResponse<readonly Product[]> {
    readonly rule: string;
}
interface AlternativeResult extends MCPResponse<readonly Product[]> {
    readonly original: Product;
}
interface SpecSynonymResult extends MCPResponse<{
    readonly standard?: string;
    readonly colloquial?: string;
    readonly original?: string;
    readonly synonyms?: readonly string[];
}> {
}
interface SpecExplanationResult extends MCPResponse<{
    readonly spec: string;
    readonly explanations: readonly string[];
}> {
}
interface InstallationTipsResult extends MCPResponse<{
    readonly product: string;
    readonly tips: string;
}> {
}
interface LocationResult extends MCPResponse<readonly (Product & {
    readonly location_display: string;
})[]> {
    readonly total: number;
}
interface MemoryEntry {
    readonly key: string;
    readonly value: string;
    readonly context: string;
    readonly created_at: string;
    readonly updated_at: string;
}
interface StoreMemoryResult extends MCPResponse<{
    readonly key: string;
    readonly stored: boolean;
}> {
}
interface RecallMemoryResult extends MCPResponse<readonly MemoryEntry[]> {
    readonly total: number;
}
interface ForgetMemoryResult extends MCPResponse<{
    readonly deleted: boolean;
    readonly key: string;
}> {
}
interface ListMemoriesResult extends MCPResponse<readonly MemoryEntry[]> {
    readonly total: number;
}
interface HealthCheckResult extends MCPResponse<{
    readonly status: string;
    readonly uptime: string;
    readonly uptime_seconds: number;
    readonly db_size_bytes: number;
    readonly db_size_kb: number;
    readonly record_count: number;
    readonly tools_count: number;
    readonly vector_search: boolean;
    readonly vector_indexed: number;
    readonly embedding_model: string;
    readonly never_say_no: boolean;
}> {
}
interface MCPClientConfig {
    /** Path to python3 executable. Default: "python3" */
    readonly pythonPath?: string;
    /** Path to the MCP server script. */
    readonly serverScriptPath?: string;
}
export declare class MCPClient {
    private readonly pythonPath;
    private readonly serverScriptPath;
    private client;
    private transport;
    private started;
    private readonly searchCache;
    private trie;
    private trieLoadPromise;
    constructor(config?: MCPClientConfig);
    /**
     * Spawn the Python MCP server process and connect via stdio.
     * Idempotent — calling start() twice is a no-op if already connected.
     * Has a 15-second connection timeout.
     */
    start(): Promise<void>;
    /**
     * Gracefully shut down the MCP client and its child process.
     */
    stop(): Promise<void>;
    /**
     * Get search cache statistics.
     */
    getCacheStats(): import("./search-cache").CacheStats;
    /**
     * Clear the search cache.
     */
    clearCache(): void;
    /**
     * Returns true when the client is connected and the server is reachable.
     * Has a 5-second timeout to prevent blocking on unhealthy connections.
     */
    isHealthy(): Promise<boolean>;
    /**
     * Ensure the client is started. Auto-reconnects on failure.
     */
    private ensureConnected;
    /**
     * Call a named MCP tool with per-operation timeout, retry, and reconnection.
     *
     * Timeout tiers: EXACT (2s) / SEARCH (5s) / COMPLEX (8s) / IMAGE (10s)
     * Retry: max 2 retries with exponential backoff (100ms, 200ms)
     * Reconnect: on connection failure (closed/EPIPE/not connected)
     */
    private callTool;
    /**
     * Extract and parse the JSON text from a tool call result.
     * The SDK returns a union: either { content: [...] } or { toolResult: unknown }.
     * Our Python server always sends a single text content block.
     */
    private parseToolResult;
    /** Main product search with intent expansion and 7-layer degradation chain. */
    searchProducts(keyword: string, limit?: number): Promise<SearchResult>;
    /**
     * 前缀联想搜索（Trie字典树）
     * 性能：O(prefix.length)，与商品数量无关
     */
    prefixSearch(prefix: string, limit?: number): Promise<readonly ProductSummary[]>;
    /**
     * 收集以prefix开头的所有完整key（用于自动补全建议）
     */
    autocomplete(prefix: string, limit?: number): Promise<readonly string[]>;
    /**
     * 获取Trie状态信息
     */
    getTrieStatus(): Promise<{
        loaded: boolean;
        productCount: number;
        keyCount: number;
    }>;
    /**
     * 确保Trie已加载（懒加载，只加载一次）
     */
    private ensureTrieLoaded;
    /**
     * 从MCP服务器加载所有商品并构建Trie树
     */
    private loadTrie;
    /** Natural language semantic search (vector embedding). */
    semanticSearch(keyword: string, limit?: number): Promise<SearchResult>;
    /** Search products by image description (use with MiMo multimodal). */
    searchByImage(imageDescription: string, limit?: number): Promise<SearchResult>;
    /** Three-layer degradation search — never refuse a customer. */
    neverSayNo(keyword: string, limit?: number): Promise<NeverSayNoResult>;
    /** Exact product lookup by barcode. */
    queryProduct(barcode: string): Promise<MCPResponse<Product>>;
    /** Search products by name (LIKE match). */
    getProductByName(name: string): Promise<ProductListResult>;
    /** List all products in a category. */
    getCategoryProducts(category: string, limit?: number): Promise<ProductListResult>;
    /** List all products by brand. */
    getBrandProducts(brand: string, limit?: number): Promise<ProductListResult>;
    /** Search products within a price range. */
    getPriceRange(minPrice: number, maxPrice: number, limit?: number): Promise<ProductListResult>;
    /** Check stock availability with alternative suggestions. */
    checkStock(name: string, spec?: string, qty?: number): Promise<StockCheckResult>;
    /** List products below a stock threshold. */
    lowStockAlert(threshold?: number): Promise<ProductListResult>;
    /** Get stock summary statistics, optionally filtered by warehouse. */
    getStockSummary(warehouse?: string): Promise<StockSummaryResult>;
    /** Find products in nearby location bins (e.g. "A-1"). */
    nearbyStock(locationPrefix: string): Promise<ProductListResult>;
    /** Report vector search index status. */
    searchStatus(): Promise<SearchStatusResult>;
    /** Calculate price quote for a single product. */
    calculatePrice(name: string, spec: string, qty?: number): Promise<PriceResult>;
    /** Calculate prices for multiple items at once. */
    batchPrice(items: Array<{
        name: string;
        spec: string;
        qty: number;
    }>): Promise<BatchPriceResult>;
    /** Format a complete price quote for printing. */
    formatQuote(items: Array<{
        name: string;
        spec: string;
        qty: number;
        unitPrice?: number;
    }>): Promise<QuoteResult>;
    /** Find nearby products in the same category with similar name. */
    getNearbyProducts(category: string, name: string, limit?: number): Promise<ProductListResult>;
    /** Get cross-sell recommendations using knowledge base rules. */
    getCrossSell(name: string, spec?: string): Promise<CrossSellResult>;
    /** Find substitute / alternative products in the same category. */
    getAlternative(name: string, spec?: string): Promise<AlternativeResult>;
    /** Determine which category a keyword belongs to. */
    classifyCategory(keyword: string): Promise<MCPResponse<string[]>>;
    /** Look up specification aliases (e.g. 4分→DN15). */
    getSpecSynonyms(spec: string): Promise<SpecSynonymResult>;
    /** Explain what a specification means in plain language. */
    explainSpec(spec: string): Promise<SpecExplanationResult>;
    /** Return installation tips from the knowledge base. */
    getInstallationTips(productName: string): Promise<InstallationTipsResult>;
    /** Get product location in store by keyword search. */
    getProductLocation(keyword: string): Promise<LocationResult>;
    /** Update product storage location (format: A-1-2-3 = zone-shelf-level-bin). */
    updateLocation(barcode: string, location: string): Promise<MCPResponse<Product>>;
    /** Store a memory with key-value pair for long-term recall across sessions. */
    storeMemory(key: string, value: string, context?: string): Promise<StoreMemoryResult>;
    /** Recall memories by key (supports % wildcard). */
    recallMemory(key: string): Promise<RecallMemoryResult>;
    /** Delete a specific memory by exact key. */
    forgetMemory(key: string): Promise<ForgetMemoryResult>;
    /** List all memories with optional pattern filtering. */
    listMemories(pattern?: string): Promise<ListMemoriesResult>;
    /** Return server health status. */
    healthCheck(): Promise<HealthCheckResult>;
}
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
export declare function createMCPClient(config?: MCPClientConfig): Promise<MCPClient>;
export type { MCPClientConfig, MCPResponse, Product, SearchResult, NeverSayNoResult, ProductListResult, StockCheckItem, StockCheckResult, StockSummaryItem, StockSummaryResult, SearchStatusResult, PriceResult, BatchPriceItem, BatchPriceResult, QuoteResult, CrossSellResult, AlternativeResult, SpecSynonymResult, SpecExplanationResult, InstallationTipsResult, LocationResult, MemoryEntry, StoreMemoryResult, RecallMemoryResult, ForgetMemoryResult, ListMemoriesResult, HealthCheckResult, };
//# sourceMappingURL=mcp-client.d.ts.map