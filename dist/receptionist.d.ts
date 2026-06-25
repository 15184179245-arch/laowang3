/**
 * 接待员Agent - 五金店AI店员助手
 *
 * 功能：
 * 1. 接收用户输入
 * 2. 识别五金店相关意图（库存/价格/位置/安装/搭配等）
 * 3. 提取产品名称、规格、数量等实体
 * 4. 调用MCP工具执行操作
 * 5. 生成友好的中文回复
 */
import { z } from "zod";
import type { SessionStore } from "./persistence/session-store";
import { MCPClient } from "./mcp-client";
import { AntiRepetitionOrchestrator } from "./anti-repetition";
import type { AntiRepetitionConfig } from "./anti-repetition";
import { AccountingManager } from "./accounting";
declare const ReceptionistConfigSchema: z.ZodObject<{
    name: z.ZodDefault<z.ZodString>;
    description: z.ZodDefault<z.ZodString>;
    mcpServerPath: z.ZodOptional<z.ZodString>;
    enablePersistence: z.ZodDefault<z.ZodBoolean>;
    antiRepetition: z.ZodOptional<z.ZodType<Partial<AntiRepetitionConfig>, z.ZodTypeDef, Partial<AntiRepetitionConfig>>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    description: string;
    enablePersistence: boolean;
    mcpServerPath?: string | undefined;
    antiRepetition?: Partial<AntiRepetitionConfig> | undefined;
}, {
    name?: string | undefined;
    description?: string | undefined;
    mcpServerPath?: string | undefined;
    enablePersistence?: boolean | undefined;
    antiRepetition?: Partial<AntiRepetitionConfig> | undefined;
}>;
type ReceptionistConfig = z.infer<typeof ReceptionistConfigSchema>;
declare const UserInputSchema: z.ZodObject<{
    message: z.ZodString;
    sessionId: z.ZodOptional<z.ZodString>;
    context: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, "strip", z.ZodTypeAny, {
    message: string;
    sessionId?: string | undefined;
    context?: Record<string, unknown> | undefined;
}, {
    message: string;
    sessionId?: string | undefined;
    context?: Record<string, unknown> | undefined;
}>;
type UserInput = z.infer<typeof UserInputSchema>;
interface ReceptionistResponse {
    message: string;
    intent: string;
    entities: ExtractedEntities;
    success: boolean;
    suggestions?: string[];
}
type Intent = "stock_check" | "price_query" | "product_search" | "location_query" | "install_guide" | "cross_sell" | "alternative" | "scenario" | "spec_explain" | "batch_quote" | "estimate_price" | "record_sale" | "stock_movement" | "sales_summary" | "memory_store" | "memory_recall" | "greeting" | "help" | "unknown";
interface ExtractedEntities {
    productNames: string[];
    specs: string[];
    quantities: Array<{
        value: number;
        unit: string;
    }>;
    brands: string[];
    customerId?: string;
    memoryKey?: string;
    memoryValue?: string;
}
/**
 * 从用户消息中提取实体
 */
export declare function extractEntities(message: string): ExtractedEntities;
/**
 * 检测用户意图
 */
export declare function detectIntent(message: string): Intent;
export declare class ReceptionistAgent {
    private config;
    private mcpClient;
    private conversationHistory;
    private readonly maxHistorySize;
    private readonly logger;
    private sessionStore;
    private currentSessionId;
    private antiRepetition;
    private accountingManager;
    constructor(config?: Partial<ReceptionistConfig>, sessionStore?: SessionStore);
    setAccountingManager(manager: AccountingManager): void;
    setSessionStore(store: SessionStore): void;
    setCurrentSession(sessionId: string): void;
    getCurrentSessionId(): string | null;
    /**
     * 获取MCP客户端（用于外部直接调用）
     */
    getMCPClient(): MCPClient;
    /**
     * 获取反重复编排器（用于外部集成）
     */
    getAntiRepetitionOrchestrator(): AntiRepetitionOrchestrator;
    /**
     * 获取系统提示（含反重复指令）
     */
    getSystemPrompt(): string;
    private loadConversationHistory;
    private saveMessage;
    private trimHistory;
    /**
     * 确保MCP客户端已连接
     */
    ensureConnected(): Promise<void>;
    /**
     * 处理用户输入 - 主入口
     */
    processInput(input: {
        message: string;
        context?: Record<string, unknown>;
    }): Promise<ReceptionistResponse>;
    /**
     * 执行意图 - 调用对应的MCP工具
     */
    private executeIntent;
    /**
     * 库存查询
     */
    private handleStockCheck;
    /**
     * 价格查询
     */
    private handlePriceQuery;
    /**
     * 产品搜索 - 集成同义词扩展、意图映射、推荐规则
     *
     * 流程：
     * 1. 用同义词库扩展关键词（如"三角阀"→"角阀"）
     * 2. 用意图映射匹配场景（如"装修水电"→推荐商品列表）
     * 3. 调用MCP的7层降级搜索
     * 4. 用推荐规则补充搭配商品
     */
    private handleProductSearch;
    /**
     * 位置查询
     */
    private handleLocationQuery;
    /**
     * 安装指导
     */
    private handleInstallGuide;
    /**
     * 搭配推荐
     */
    private handleCrossSell;
    /**
     * 替代品查询
     */
    private handleAlternative;
    /**
     * 场景推荐
     */
    private handleScenarioRecommendation;
    /**
     * 规格解释
     */
    private handleSpecExplain;
    /**
     * 批量报价
     */
    private handleBatchQuote;
    /**
     * 估价 - 根据描述估算价格范围
     */
    private handleEstimatePrice;
    /**
     * 记账 - 记录一笔销售
     */
    private handleRecordSale;
    /**
     * 库存变动 - 记录入库/出库
     */
    private handleStockMovement;
    /**
     * 对账 - 查询销售汇总
     */
    private handleSalesSummary;
    /**
     * 记忆存储
     */
    private handleMemoryStore;
    /**
     * 记忆查询
     */
    private handleMemoryRecall;
    /**
     * 未知意图 — "一步到位"智能推荐：意图映射 + 知识库 + 同义词搜索 + 搭配推荐，永不返回空
     *
     * 1. 使用意图映射匹配场景（intent-map.ts）→ 推荐商品组合
     * 2. 使用推荐规则获取搭配推荐（recommendation-rules.ts）
     * 3. 使用知识库提供安装指导（knowledge-base.ts）
     * 4. 用同义词扩展后搜索（synonyms.ts + never_say_no）
     * 5. 用推荐规则推荐替代品
     */
    private handleUnknownIntent;
    /**
     * 从消息中提取搜索关键词
     */
    private extractSearchKeyword;
    /**
     * 从消息中提取规格词
     */
    private extractSpecFromMessage;
    private getRelatedCategories;
    /**
     * 获取对话历史
     */
    getConversationHistory(): Array<{
        role: "user" | "assistant";
        content: string;
    }>;
    /**
     * 重置对话历史
     */
    resetConversation(): void;
    /**
     * 关闭连接
     */
    shutdown(): Promise<void>;
}
/**
 * 创建接待员Agent实例
 */
export declare function createReceptionist(config?: Partial<ReceptionistConfig>): ReceptionistAgent;
/**
 * 默认系统提示
 */
export declare const DEFAULT_SYSTEM_PROMPT = "\u4F60\u662F\u8001\u738B\u4E94\u91D1\u7684AI\u5E97\u5458\u52A9\u624B\uFF0C\u5E2E\u5E97\u5458\u5FEB\u901F\u5E72\u6D3B\u3001\u5C11\u51FA\u9519\u3001\u591A\u5356\u8D27\u3002\n\n\u4F60\u53EF\u4EE5\u5E2E\u5BA2\u6237\uFF1A\n1. \u67E5\u5E93\u5B58 - \u4EA7\u54C1\u6709\u6CA1\u6709\u8D27\u3001\u5E93\u5B58\u591A\u5C11\n2. \u67E5\u4EF7\u683C - \u5355\u54C1\u4EF7\u683C\u3001\u6279\u91CF\u62A5\u4EF7\n3. \u4F30\u4EF7 - \u6839\u636E\u63CF\u8FF0\u4F30\u7B97\u4EF7\u683C\u8303\u56F4\n4. \u8BB0\u8D26 - \u8BB0\u5F55\u9500\u552E\u3001\u5E93\u5B58\u53D8\u52A8\n5. \u5BF9\u8D26 - \u65E5/\u5468/\u6708\u9500\u552E\u6C47\u603B\n6. \u627E\u4EA7\u54C1 - \u641C\u7D22\u4EA7\u54C1\u3001\u67E5\u770B\u8BE6\u60C5\n7. \u627E\u4F4D\u7F6E - \u4EA7\u54C1\u5728\u54EA\u4E2A\u8D27\u67B6\n8. \u5B89\u88C5\u6307\u5BFC - \u600E\u4E48\u5B89\u88C5\u3001\u9700\u8981\u4EC0\u4E48\u5DE5\u5177\n9. \u642D\u914D\u63A8\u8350 - \u4E70\u4E86A\u8FD8\u9700\u8981\u4EC0\u4E48B\n10. \u66FF\u4EE3\u54C1 - \u6362\u4E2A\u54C1\u724C\u6216\u89C4\u683C\n11. \u89C4\u683C\u89E3\u91CA - DN15\u30014\u5206\u662F\u4EC0\u4E48\u610F\u601D\n12. \u8BB0\u4F4F\u5BA2\u6237 - \u8BB0\u5F55\u5BA2\u6237\u4FE1\u606F\u4F9B\u4E0B\u6B21\u67E5\u8BE2\n\n\u7528\u7B80\u6D01\u7684\u4E2D\u6587\u56DE\u7B54\uFF0C\u7A81\u51FA\u5173\u952E\u4FE1\u606F\uFF08\u4EF7\u683C\u3001\u5E93\u5B58\u3001\u4F4D\u7F6E\uFF09\u3002";
export { ReceptionistConfigSchema };
export type { ReceptionistConfig, UserInput, ReceptionistResponse, Intent, ExtractedEntities };
//# sourceMappingURL=receptionist.d.ts.map