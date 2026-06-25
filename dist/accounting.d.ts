/**
 * 记账估价模块 - 五金店AI店员助手
 *
 * 功能：
 * 1. 增强批量报价（多商品组合、折扣）
 * 2. 估价（根据描述估算价格范围）
 * 3. 记账（记录销售、库存变动）
 * 4. 对账（日/周/月销售汇总）
 */
import type { MCPClient, Product } from "./mcp-client";
import type { DatabaseManager } from "./persistence/database";
export interface SalesRecord {
    readonly id: string;
    readonly date: string;
    readonly products: readonly SalesItem[];
    readonly totalAmount: number;
    readonly customerId?: string | undefined;
    readonly notes?: string | undefined;
}
export interface SalesItem {
    readonly barcode: string;
    readonly name: string;
    readonly spec: string;
    readonly qty: number;
    readonly unitPrice: number;
    readonly subtotal: number;
}
export interface StockMovement {
    readonly id: string;
    readonly date: string;
    readonly barcode: string;
    readonly productName: string;
    readonly spec: string;
    readonly qty: number;
    readonly type: "in" | "out" | "adjust";
    readonly reason: string;
}
export interface DailySummary {
    readonly date: string;
    readonly totalSales: number;
    readonly totalAmount: number;
    readonly topProducts: readonly {
        name: string;
        qty: number;
        amount: number;
    }[];
}
export interface WeeklySummary {
    readonly startDate: string;
    readonly endDate: string;
    readonly totalSales: number;
    readonly totalAmount: number;
    readonly dailyBreakdown: readonly DailySummary[];
}
export interface MonthlySummary {
    readonly year: number;
    readonly month: number;
    readonly totalSales: number;
    readonly totalAmount: number;
    readonly weeklyBreakdown: readonly WeeklySummary[];
}
export interface EstimateResult {
    readonly productName: string;
    readonly minPrice: number;
    readonly maxPrice: number;
    readonly avgPrice: number;
    readonly similarProducts: readonly Product[];
    readonly confidence: "high" | "medium" | "low";
}
export interface EnhancedBatchQuote {
    readonly items: readonly BatchQuoteItem[];
    readonly grandTotal: number;
    readonly itemCount: number;
    readonly discountRate: number;
    readonly discountAmount: number;
    readonly finalTotal: number;
}
export interface BatchQuoteItem {
    readonly name: string;
    readonly spec: string;
    readonly qty: number;
    readonly unitPrice: number;
    readonly subtotal: number;
    readonly found: boolean;
    readonly error?: string;
}
export declare class AccountingManager {
    private readonly logger;
    private readonly db;
    private readonly mcpClient;
    constructor(db: DatabaseManager, mcpClient: MCPClient);
    /**
     * 增强批量报价 - 支持多商品组合、数量解析、折扣计算
     *
     * @param items 要报价的商品列表
     * @param discountRate 折扣率（0-1，如0.9表示9折）
     */
    enhancedBatchQuote(items: Array<{
        name: string;
        spec?: string;
        qty?: number;
    }>, discountRate?: number): Promise<EnhancedBatchQuote>;
    /**
     * 解析自然语言批量报价请求
     *
     * 支持格式：
     * - "20个弯头+10米管子多少钱"
     * - "3个水龙头，5米软管，2盒螺丝"
     */
    parseBatchQuoteRequest(message: string): Array<{
        name: string;
        spec?: string;
        qty: number;
    }>;
    /**
     * 根据描述估算价格范围
     *
     * 使用语义搜索找到相似产品，计算价格区间
     */
    estimatePrice(description: string): Promise<EstimateResult>;
    private calculateEstimate;
    /**
     * 记录一笔销售
     */
    recordSale(params: {
        products: Array<{
            name: string;
            spec?: string | undefined;
            qty: number;
            unitPrice?: number | undefined;
        }>;
        customerId?: string | undefined;
        notes?: string | undefined;
    }): Promise<SalesRecord>;
    /**
     * 记录库存变动
     */
    recordStockMovement(params: {
        productName: string;
        spec?: string;
        qty: number;
        type: "in" | "out" | "adjust";
        reason?: string;
        barcode?: string;
    }): Promise<StockMovement>;
    /**
     * 获取日销售汇总
     */
    getDailySummary(date?: string): DailySummary;
    /**
     * 获取周销售汇总
     */
    getWeeklySummary(startDate?: string): WeeklySummary;
    /**
     * 获取月销售汇总
     */
    getMonthlySummary(year?: number, month?: number): MonthlySummary;
    /**
     * 查询指定日期范围的销售记录
     */
    getSalesRecords(startDate: string, endDate: string): SalesRecord[];
    /**
     * 查询库存变动记录
     */
    getStockMovements(startDate: string, endDate: string): StockMovement[];
    private getWeekStartDate;
    private addDays;
}
export declare function createAccountingManager(db: DatabaseManager, mcpClient: MCPClient): AccountingManager;
//# sourceMappingURL=accounting.d.ts.map