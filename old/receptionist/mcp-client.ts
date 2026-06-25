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
import { getSearchCache } from "./search-cache";
import type { SearchCache } from "./search-cache";
import { buildProductTrie } from "./trie-search";
import type { TrieSearch, ProductSummary } from "./trie-search";
import { retry, exponentialBackoff } from "./retry";
import { TimeoutError, NetworkError } from "./errors";
import path from "node:path";

// ─── Configuration (externalizable via constructor) ──────────────────────────

export interface MCPTimeoutConfig {
  /** Exact lookups: barcode, product_by_name, stock_check (ms) */
  exact: number
  /** Standard search: search_products, semantic_search (ms) */
  search: number
  /** Complex operations: never_say_no, batch_price, format_quote (ms) */
  complex: number
  /** Image search: search_by_image (ms) */
  image: number
  /** Connection timeout (ms) */
  connect: number
  /** Health check (ms) */
  health: number
}

const DEFAULT_TIMEOUT: MCPTimeoutConfig = {
  exact: 2_000,
  search: 5_000,
  complex: 8_000,
  image: 10_000,
  connect: 10_000,
  health: 3_000,
} as const;

/** Map tool names to their timeout tier */
function buildToolTimeoutMap(timeout: MCPTimeoutConfig): Record<string, number> {
  return {
    query_product: timeout.exact,
    check_stock: timeout.exact,
    calculate_price: timeout.exact,
    get_spec_synonyms: timeout.exact,
    explain_spec: timeout.exact,
    health_check: timeout.health,
    search_products: timeout.search,
    semantic_search: timeout.search,
    get_product_by_name: timeout.search,
    get_category_products: timeout.search,
    get_brand_products: timeout.search,
    get_price_range: timeout.search,
    get_product_location: timeout.search,
    nearby_stock: timeout.search,
    get_nearby_products: timeout.search,
    classify_category: timeout.search,
    low_stock_alert: timeout.search,
    search_status: timeout.health,
    never_say_no: timeout.complex,
    batch_price: timeout.complex,
    format_quote: timeout.complex,
    get_cross_sell: timeout.complex,
    get_alternative: timeout.complex,
    get_installation_tips: timeout.complex,
    get_stock_summary: timeout.complex,
    search_by_image: timeout.image,
    store_memory: timeout.exact,
    recall_memory: timeout.exact,
    forget_memory: timeout.exact,
    list_memories: timeout.exact,
    update_location: timeout.exact,
  };
}

/** Get timeout for a tool, defaulting to SEARCH */
function getToolTimeout(name: string, timeouts: Record<string, number>, defaultSearch: number): number {
  return timeouts[name] ?? defaultSearch;
}

/** Create a cancellable timeout that aborts via AbortController */
function withTimeout<T>(promise: Promise<T>, ms: number, operation: string): Promise<T> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => {
    ctrl.abort(new TimeoutError(`MCP '${operation}' timed out after ${ms}ms`, operation, ms))
  }, ms)
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      ctrl.signal.addEventListener('abort', () => {
        reject(ctrl.signal.reason instanceof Error ? ctrl.signal.reason : new TimeoutError(`MCP '${operation}' timed out after ${ms}ms`, operation, ms))
      }, { once: true })
    }),
  ]).finally(() => clearTimeout(timer))
}

// ─── Base Response Shapes ──────────────────────────────────────────────────────

/** Every Python tool returns this envelope via _ok() / _err(). */
interface MCPResponse<T> {
  readonly success: boolean;
  readonly data: T;
  readonly error: string | null;
}

// ─── Product Model ─────────────────────────────────────────────────────────────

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

// ─── Search Results ────────────────────────────────────────────────────────────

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
}> {}

interface ProductListResult extends MCPResponse<readonly Product[]> {
  readonly total: number;
}

// ─── Stock & Inventory ─────────────────────────────────────────────────────────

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

interface StockSummaryResult extends MCPResponse<readonly StockSummaryItem[]> {}

interface SearchStatusResult extends MCPResponse<{
  readonly total_products: number;
  readonly indexed_vectors: number;
  readonly embedding_model: string;
  readonly vector_dim: number;
  readonly hybrid_search_enabled: boolean;
}> {}

// ─── Pricing & Quotes ──────────────────────────────────────────────────────────

interface PriceResult extends MCPResponse<{
  readonly product: string;
  readonly spec: string;
  readonly unit: string;
  readonly unit_price: number;
  readonly qty: number;
  readonly subtotal: number;
  readonly cost_total: number | null;
}> {}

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
}> {}

interface QuoteResult extends MCPResponse<{
  readonly quote_text: string;
  readonly lines: readonly string[];
  readonly total: number;
  readonly item_count: number;
}> {}

// ─── Recommendations ───────────────────────────────────────────────────────────

interface CrossSellResult extends MCPResponse<readonly Product[]> {
  readonly rule: string;
}

interface AlternativeResult extends MCPResponse<readonly Product[]> {
  readonly original: Product;
}

// ─── Knowledge & Specs ─────────────────────────────────────────────────────────

interface SpecSynonymResult extends MCPResponse<{
  readonly standard?: string;
  readonly colloquial?: string;
  readonly original?: string;
  readonly synonyms?: readonly string[];
}> {}

interface SpecExplanationResult extends MCPResponse<{
  readonly spec: string;
  readonly explanations: readonly string[];
}> {}

interface InstallationTipsResult extends MCPResponse<{
  readonly product: string;
  readonly tips: string;
}> {}

interface LocationResult extends MCPResponse<readonly (Product & {
  readonly location_display: string;
})[]> {
  readonly total: number;
}

// ─── Memory System ─────────────────────────────────────────────────────────────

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
}> {}

interface RecallMemoryResult extends MCPResponse<readonly MemoryEntry[]> {
  readonly total: number;
}

interface ForgetMemoryResult extends MCPResponse<{
  readonly deleted: boolean;
  readonly key: string;
}> {}

interface ListMemoriesResult extends MCPResponse<readonly MemoryEntry[]> {
  readonly total: number;
}

// ─── Health Check ──────────────────────────────────────────────────────────────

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
}> {}

// ─── Configuration ─────────────────────────────────────────────────────────────

export interface MCPClientConfig {
  /** Path to python3 executable. Default: "python3" */
  readonly pythonPath?: string;
  /** Path to the MCP server script. */
  readonly serverScriptPath?: string;
  /** Timeout configuration per operation tier */
  readonly timeouts?: Partial<MCPTimeoutConfig>;
  /** AbortSignal for cancellation propagation */
  readonly signal?: AbortSignal;
}

// ─── MCP Client ────────────────────────────────────────────────────────────────

const DEFAULT_SERVER_SCRIPT =
  process.env['MCP_SERVER_SCRIPT'] ?? path.join(process.cwd(), "python-services", "mcp_server.py");

export class MCPClient {
  private readonly pythonPath: string;
  private readonly serverScriptPath: string;
  private readonly timeouts: MCPTimeoutConfig;
  private readonly toolTimeouts: Record<string, number>;
  private readonly baseSignal: AbortSignal | undefined;
  private client: Client | null = null;
  private transport: StdioClientTransport | null = null;
  private started = false;
  private readonly searchCache: SearchCache;
  private trie: TrieSearch | null = null;
  private trieLoadPromise: Promise<void> | null = null;

  constructor(config: MCPClientConfig = {}) {
    this.pythonPath = config.pythonPath ?? "python3";
    this.serverScriptPath = config.serverScriptPath ?? DEFAULT_SERVER_SCRIPT;
    this.timeouts = { ...DEFAULT_TIMEOUT, ...config.timeouts };
    this.toolTimeouts = buildToolTimeoutMap(this.timeouts);
    this.baseSignal = config.signal;
    this.searchCache = getSearchCache();
  }

  // ── Lifecycle ────────────────────────────────────────────────────────────

  /**
   * Spawn the Python MCP server process and connect via stdio.
   * Idempotent — calling start() twice is a no-op if already connected.
   */
  async start(signal?: AbortSignal): Promise<void> {
    if (this.started && this.client) return;

    if (signal?.aborted || this.baseSignal?.aborted) {
      throw new Error('MCP client start aborted')
    }

    this.transport = new StdioClientTransport({
      command: this.pythonPath,
      args: [this.serverScriptPath],
      env: {
        ...process.env,
        PYTHONUNBUFFERED: "1",
      } as Record<string, string>,
    });

    this.client = new Client(
      { name: "laowang3-client", version: "1.0.0" },
      { capabilities: {} },
    );

    const mergedSignal = signal ?? this.baseSignal
    if (mergedSignal) {
      const connectTimeout = this.timeouts.connect
      await withTimeout(this.client.connect(this.transport), connectTimeout, 'connect')
    } else {
      const connectTimeout = this.timeouts.connect
      await withTimeout(this.client.connect(this.transport), connectTimeout, 'connect')
    }
    this.started = true;
  }

  /**
   * Gracefully shut down the MCP client and its child process.
   */
  async stop(): Promise<void> {
    if (!this.started) return;
    try {
      await this.transport?.close();
    } finally {
      this.client = null;
      this.transport = null;
      this.started = false;
    }
  }

  /**
   * Get search cache statistics.
   */
  getCacheStats(): import("./search-cache").CacheStats {
    return this.searchCache.getStats();
  }

  /**
   * Clear the search cache.
   */
  clearCache(): void {
    this.searchCache.clear();
  }

  /**
   * Returns true when the client is connected and the server is reachable.
   */
  async isHealthy(): Promise<boolean> {
    if (!this.started || !this.client) return false;
    try {
      const result = await this.healthCheck();
      return result.success && result.data.status === "healthy";
    } catch {
      return false;
    }
  }

  /**
   * Ensure the client is started. Auto-reconnects on failure.
   */
  private async ensureConnected(signal?: AbortSignal): Promise<Client> {
    if (!this.client || !this.started) {
      await this.start(signal);
    }
    return this.client as Client;
  }

  // ── Low-level helper ─────────────────────────────────────────────────────

  /**
   * Call a named MCP tool with per-operation timeout, retry, and reconnection.
   */
  private async callTool<T>(name: string, args: Record<string, unknown>, signal?: AbortSignal): Promise<T> {
    const timeoutMs = getToolTimeout(name, this.toolTimeouts, this.timeouts.search);
    const mergedSignal = signal ?? this.baseSignal

    const result = await retry(
      async () => {
        const client = await this.ensureConnected(mergedSignal);
        const callResult = await withTimeout(
          client.callTool({ name, arguments: args }),
          timeoutMs,
          name,
        );
        return this.parseToolResult<T>(callResult, name);
      },
      {
        ...exponentialBackoff({ maxAttempts: 2, baseDelayMs: 100 }),
        signal: mergedSignal,
        isRetryable: (err: Error) => {
          const msg = err.message
          return msg.includes('closed') || msg.includes('EPIPE') || msg.includes('not connected') || msg.includes('timed out')
        },
        onRetry: () => {
          this.started = false;
          this.client = null;
          this.transport = null;
        },
      },
    )

    if (!result.success || result.error) {
      throw result.error ?? new Error(`MCP tool '${name}' failed`)
    }

    return result.value as T
  }

  /**
   * Extract and parse the JSON text from a tool call result.
   * The SDK returns a union: either { content: [...] } or { toolResult: unknown }.
   * Our Python server always sends a single text content block.
   */
  private parseToolResult<T>(result: unknown, toolName: string): T {
    if (result && typeof result === "object" && "content" in result && Array.isArray((result as Record<string, unknown>)['content'])) {
      const content = (result as Record<string, unknown>)['content'] as Array<{ type: string; text: string }>;
      const first = content[0];
      if (first && first.type === "text") {
        return JSON.parse(first.text) as T;
      }
    }
    if (result && typeof result === "object" && "toolResult" in result) {
      return (result as Record<string, unknown>)['toolResult'] as T;
    }
    throw new Error(`Unexpected tool result format from ${toolName}`);
  }

  // ── Core Product Search ──────────────────────────────────────────────────

  /** Main product search with intent expansion and 7-layer degradation chain. */
  async searchProducts(keyword: string, limit = 10, signal?: AbortSignal): Promise<SearchResult> {
    if (signal?.aborted || this.baseSignal?.aborted) {
      return { success: true, data: [], error: null, total: 0, keyword }
    }

    const cached = this.searchCache.get<SearchResult>(keyword, limit);
    if (cached) return cached;

    const trieResults = await this.prefixSearch(keyword, limit);
    if (trieResults.length > 0) {
      const result: SearchResult = {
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
      const result = await this.callTool<SearchResult>("search_products", { keyword, limit }, signal);
      if (result.success) {
        this.searchCache.set(keyword, limit, result);
      }
      return result;
    } catch (_) {
      const cachedFallback = this.searchCache.get<SearchResult>(keyword, limit);
      if (cachedFallback) return cachedFallback;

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
  async prefixSearch(prefix: string, limit = 20): Promise<readonly ProductSummary[]> {
    await this.ensureTrieLoaded();
    if (!this.trie) return [];
    return this.trie.searchProducts(prefix, limit);
  }

  /**
   * 收集以prefix开头的所有完整key（用于自动补全建议）
   */
  async autocomplete(prefix: string, limit = 10): Promise<readonly string[]> {
    await this.ensureTrieLoaded();
    if (!this.trie) return [];
    return this.trie.collectKeys(prefix, limit);
  }

  /**
   * 获取Trie状态信息
   */
  async getTrieStatus(): Promise<{ loaded: boolean; productCount: number; keyCount: number }> {
    await this.ensureTrieLoaded();
    if (!this.trie) return { loaded: false, productCount: 0, keyCount: 0 };
    return {
      loaded: true,
      productCount: this.trie.size,
      keyCount: this.trie.keyCount,
    };
  }

  /**
   * 确保Trie已加载（懒加载，只加载一次）
   */
  private async ensureTrieLoaded(): Promise<void> {
    if (this.trie) return;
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
  private async loadTrie(): Promise<void> {
    try {
      const result = await this.callTool<SearchResult>("search_products", {
        keyword: "",
        limit: 20000,
      });
      if (!result.success || !result.data) return;

      const products: ProductSummary[] = result.data.map((p) => ({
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
    } catch {
      this.trie = null;
    }
  }

  /** Natural language semantic search (vector embedding). */
  async semanticSearch(keyword: string, limit = 10, signal?: AbortSignal): Promise<SearchResult> {
    return this.callTool<SearchResult>("semantic_search", { keyword, limit }, signal);
  }

  /** Search products by image description (use with MiMo multimodal). */
  async searchByImage(imageDescription: string, limit = 5, signal?: AbortSignal): Promise<SearchResult> {
    return this.callTool<SearchResult>("search_by_image", { image_description: imageDescription, limit }, signal);
  }

  /** Three-layer degradation search — never refuse a customer. */
  async neverSayNo(keyword: string, limit = 5, signal?: AbortSignal): Promise<NeverSayNoResult> {
    const cacheKey = `nsn:${keyword}`;
    const cached = this.searchCache.get<NeverSayNoResult>(cacheKey, limit);
    if (cached) return cached;

    try {
      const result = await this.callTool<NeverSayNoResult>("never_say_no", { keyword, limit }, signal);
      if (result.success) {
        this.searchCache.set(cacheKey, limit, result);
      }
      return result;
    } catch {
      const cachedFallback = this.searchCache.get<NeverSayNoResult>(cacheKey, limit);
      if (cachedFallback) return cachedFallback;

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
  async queryProduct(barcode: string, signal?: AbortSignal): Promise<MCPResponse<Product>> {
    return this.callTool<MCPResponse<Product>>("query_product", { barcode }, signal);
  }

  /** Search products by name (LIKE match). */
  async getProductByName(name: string, signal?: AbortSignal): Promise<ProductListResult> {
    return this.callTool<ProductListResult>("get_product_by_name", { name }, signal);
  }

  /** List all products in a category. */
  async getCategoryProducts(category: string, limit = 20, signal?: AbortSignal): Promise<ProductListResult> {
    return this.callTool<ProductListResult>("get_category_products", { category, limit }, signal);
  }

  /** List all products by brand. */
  async getBrandProducts(brand: string, limit = 20, signal?: AbortSignal): Promise<ProductListResult> {
    return this.callTool<ProductListResult>("get_brand_products", { brand, limit }, signal);
  }

  /** Search products within a price range. */
  async getPriceRange(minPrice: number, maxPrice: number, limit = 20, signal?: AbortSignal): Promise<ProductListResult> {
    return this.callTool<ProductListResult>("get_price_range", {
      min_price: minPrice,
      max_price: maxPrice,
      limit,
    }, signal);
  }

  // ── Stock & Inventory ────────────────────────────────────────────────────

  /** Check stock availability with alternative suggestions. */
  async checkStock(name: string, spec = "", qty = 1, signal?: AbortSignal): Promise<StockCheckResult> {
    return this.callTool<StockCheckResult>("check_stock", { name, spec, qty }, signal);
  }

  /** List products below a stock threshold. */
  async lowStockAlert(threshold = 10, signal?: AbortSignal): Promise<ProductListResult> {
    return this.callTool<ProductListResult>("low_stock_alert", { threshold }, signal);
  }

  /** Get stock summary statistics, optionally filtered by warehouse. */
  async getStockSummary(warehouse = "", signal?: AbortSignal): Promise<StockSummaryResult> {
    return this.callTool<StockSummaryResult>("get_stock_summary", { warehouse }, signal);
  }

  /** Find products in nearby location bins (e.g. "A-1"). */
  async nearbyStock(locationPrefix: string, signal?: AbortSignal): Promise<ProductListResult> {
    return this.callTool<ProductListResult>("nearby_stock", { location_prefix: locationPrefix }, signal);
  }

  /** Report vector search index status. */
  async searchStatus(signal?: AbortSignal): Promise<SearchStatusResult> {
    return this.callTool<SearchStatusResult>("search_status", {}, signal);
  }

  // ── Pricing & Quotes ─────────────────────────────────────────────────────

  /** Calculate price quote for a single product. */
  async calculatePrice(name: string, spec: string, qty = 1, signal?: AbortSignal): Promise<PriceResult> {
    return this.callTool<PriceResult>("calculate_price", { name, spec, qty }, signal);
  }

  /** Calculate prices for multiple items at once. */
  async batchPrice(items: Array<{ name: string; spec: string; qty: number }>, signal?: AbortSignal): Promise<BatchPriceResult> {
    return this.callTool<BatchPriceResult>("batch_price", { items }, signal);
  }

  /** Format a complete price quote for printing. */
  async formatQuote(
    items: Array<{ name: string; spec: string; qty: number; unitPrice?: number }>,
    signal?: AbortSignal,
  ): Promise<QuoteResult> {
    const mapped = items.map((i) => ({
      name: i.name,
      spec: i.spec,
      qty: i.qty,
      ...(i.unitPrice !== undefined ? { unit_price: i.unitPrice } : {}),
    }));
    return this.callTool<QuoteResult>("format_quote", { items: mapped }, signal);
  }

  /** Find nearby products in the same category with similar name. */
  async getNearbyProducts(category: string, name: string, limit = 5, signal?: AbortSignal): Promise<ProductListResult> {
    return this.callTool<ProductListResult>("get_nearby_products", { category, name, limit }, signal);
  }

  // ── Recommendations ──────────────────────────────────────────────────────

  /** Get cross-sell recommendations using knowledge base rules. */
  async getCrossSell(name: string, spec = "", signal?: AbortSignal): Promise<CrossSellResult> {
    return this.callTool<CrossSellResult>("get_cross_sell", { name, spec }, signal);
  }

  /** Find substitute / alternative products in the same category. */
  async getAlternative(name: string, spec = "", signal?: AbortSignal): Promise<AlternativeResult> {
    return this.callTool<AlternativeResult>("get_alternative", { name, spec }, signal);
  }

  /** Determine which category a keyword belongs to. */
  async classifyCategory(keyword: string, signal?: AbortSignal): Promise<MCPResponse<string[]>> {
    return this.callTool<MCPResponse<string[]>>("classify_category", { keyword }, signal);
  }

  // ── Knowledge & Specs ────────────────────────────────────────────────────

  /** Look up specification aliases (e.g. 4分→DN15). */
  async getSpecSynonyms(spec: string, signal?: AbortSignal): Promise<SpecSynonymResult> {
    return this.callTool<SpecSynonymResult>("get_spec_synonyms", { spec }, signal);
  }

  /** Explain what a specification means in plain language. */
  async explainSpec(spec: string, signal?: AbortSignal): Promise<SpecExplanationResult> {
    return this.callTool<SpecExplanationResult>("explain_spec", { spec }, signal);
  }

  /** Return installation tips from the knowledge base. */
  async getInstallationTips(productName: string, signal?: AbortSignal): Promise<InstallationTipsResult> {
    return this.callTool<InstallationTipsResult>("get_installation_tips", { product_name: productName }, signal);
  }

  /** Get product location in store by keyword search. */
  async getProductLocation(keyword: string, signal?: AbortSignal): Promise<LocationResult> {
    return this.callTool<LocationResult>("get_product_location", { keyword }, signal);
  }

  // ── Location Management ──────────────────────────────────────────────────

  /** Update product storage location (format: A-1-2-3 = zone-shelf-level-bin). */
  async updateLocation(barcode: string, location: string, signal?: AbortSignal): Promise<MCPResponse<Product>> {
    return this.callTool<MCPResponse<Product>>("update_location", { barcode, location }, signal);
  }

  // ── Memory System ────────────────────────────────────────────────────────

  /** Store a memory with key-value pair for long-term recall across sessions. */
  async storeMemory(key: string, value: string, context = "", signal?: AbortSignal): Promise<StoreMemoryResult> {
    return this.callTool<StoreMemoryResult>("store_memory", { key, value, context }, signal);
  }

  /** Recall memories by key (supports % wildcard). */
  async recallMemory(key: string, signal?: AbortSignal): Promise<RecallMemoryResult> {
    return this.callTool<RecallMemoryResult>("recall_memory", { key }, signal);
  }

  /** Delete a specific memory by exact key. */
  async forgetMemory(key: string, signal?: AbortSignal): Promise<ForgetMemoryResult> {
    return this.callTool<ForgetMemoryResult>("forget_memory", { key }, signal);
  }

  /** List all memories with optional pattern filtering. */
  async listMemories(pattern = "", signal?: AbortSignal): Promise<ListMemoriesResult> {
    return this.callTool<ListMemoriesResult>("list_memories", { pattern }, signal);
  }

  // ── System ───────────────────────────────────────────────────────────────

  /** Return server health status. */
  async healthCheck(signal?: AbortSignal): Promise<HealthCheckResult> {
    return this.callTool<HealthCheckResult>("health_check", {}, signal);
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
export async function createMCPClient(config?: MCPClientConfig): Promise<MCPClient> {
  const client = new MCPClient(config);
  await client.start();
  return client;
}

// ─── Re-exports for consumers ──────────────────────────────────────────────────

export type {
  MCPResponse,
  Product,
  SearchResult,
  NeverSayNoResult,
  ProductListResult,
  StockCheckItem,
  StockCheckResult,
  StockSummaryItem,
  StockSummaryResult,
  SearchStatusResult,
  PriceResult,
  BatchPriceItem,
  BatchPriceResult,
  QuoteResult,
  CrossSellResult,
  AlternativeResult,
  SpecSynonymResult,
  SpecExplanationResult,
  InstallationTipsResult,
  LocationResult,
  MemoryEntry,
  StoreMemoryResult,
  RecallMemoryResult,
  ForgetMemoryResult,
  ListMemoriesResult,
  HealthCheckResult,
};
