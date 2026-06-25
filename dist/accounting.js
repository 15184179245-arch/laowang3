/**
 * 记账估价模块 - 五金店AI店员助手
 *
 * 功能：
 * 1. 增强批量报价（多商品组合、折扣）
 * 2. 估价（根据描述估算价格范围）
 * 3. 记账（记录销售、库存变动）
 * 4. 对账（日/周/月销售汇总）
 */
import { createContextLogger } from "./logger";
// ─── 记账管理器 ──────────────────────────────────────────────────────────────────
export class AccountingManager {
    logger = createContextLogger({ agentName: "accounting" });
    db;
    mcpClient;
    constructor(db, mcpClient) {
        this.db = db;
        this.mcpClient = mcpClient;
    }
    // ─── 增强批量报价 ──────────────────────────────────────────────────────────
    /**
     * 增强批量报价 - 支持多商品组合、数量解析、折扣计算
     *
     * @param items 要报价的商品列表
     * @param discountRate 折扣率（0-1，如0.9表示9折）
     */
    async enhancedBatchQuote(items, discountRate = 1) {
        this.logger.info({ itemCount: items.length, discountRate }, "开始增强批量报价");
        const quoteItems = [];
        let grandTotal = 0;
        for (const item of items) {
            const result = await this.mcpClient.calculatePrice(item.name, item.spec || "", item.qty || 1);
            if (result.success && result.data) {
                const data = result.data;
                quoteItems.push({
                    name: data.product,
                    spec: data.spec,
                    qty: data.qty,
                    unitPrice: data.unit_price,
                    subtotal: data.subtotal,
                    found: true,
                });
                grandTotal += data.subtotal;
            }
            else {
                quoteItems.push({
                    name: item.name,
                    spec: item.spec || "",
                    qty: item.qty || 1,
                    unitPrice: 0,
                    subtotal: 0,
                    found: false,
                    error: result.error || "未找到产品",
                });
            }
        }
        const discountAmount = grandTotal * (1 - discountRate);
        const finalTotal = grandTotal - discountAmount;
        return {
            items: quoteItems,
            grandTotal,
            itemCount: quoteItems.filter((i) => i.found).length,
            discountRate,
            discountAmount,
            finalTotal,
        };
    }
    /**
     * 解析自然语言批量报价请求
     *
     * 支持格式：
     * - "20个弯头+10米管子多少钱"
     * - "3个水龙头，5米软管，2盒螺丝"
     */
    parseBatchQuoteRequest(message) {
        const items = [];
        // 模式：数字 + 单位 + 产品名（如"20个弯头"、"10米管子"）
        const patterns = [
            /(\d+(?:\.\d+)?)\s*(个|根|米|卷|包|箱|块|把|套|件|条|片|支|瓶|桶|升|斤|公斤|盒|袋)\s*([^\d+,，、]+)/g,
            /([^\d+,，、]+?)\s*(\d+(?:\.\d+)?)\s*(个|根|米|卷|包|箱|块|把|套|件|条|片|支|瓶|桶|升|斤|公斤|盒|袋)/g,
        ];
        // 先尝试"数量+单位+产品名"模式
        const pattern1 = patterns[0];
        if (pattern1) {
            for (const match of message.matchAll(pattern1)) {
                const qtyStr = match[1];
                const qty = qtyStr ? parseFloat(qtyStr) : 0;
                const name = match[3]?.trim();
                if (!Number.isNaN(qty) && name) {
                    items.push({ qty, name });
                }
            }
        }
        // 如果没匹配到，尝试"产品名+数量+单位"模式
        if (items.length === 0) {
            const pattern2 = patterns[1];
            if (pattern2) {
                for (const match of message.matchAll(pattern2)) {
                    const name = match[1]?.trim();
                    const qtyStr = match[2];
                    const qty = qtyStr ? parseFloat(qtyStr) : 0;
                    if (!Number.isNaN(qty) && name) {
                        items.push({ qty, name });
                    }
                }
            }
        }
        return items;
    }
    // ─── 估价功能 ──────────────────────────────────────────────────────────────
    /**
     * 根据描述估算价格范围
     *
     * 使用语义搜索找到相似产品，计算价格区间
     */
    async estimatePrice(description) {
        this.logger.info({ description }, "开始估价");
        // 语义搜索相似产品
        const searchResult = await this.mcpClient.semanticSearch(description, 10);
        if (!searchResult.success || !searchResult.data || searchResult.data.length === 0) {
            // 降级：尝试关键词搜索
            const keywordResult = await this.mcpClient.searchProducts(description, 10);
            if (!keywordResult.success || !keywordResult.data || keywordResult.data.length === 0) {
                return {
                    productName: description,
                    minPrice: 0,
                    maxPrice: 0,
                    avgPrice: 0,
                    similarProducts: [],
                    confidence: "low",
                };
            }
            return this.calculateEstimate(description, keywordResult.data);
        }
        return this.calculateEstimate(description, searchResult.data);
    }
    calculateEstimate(description, products) {
        const prices = products.map((p) => p.sell_price).filter((p) => p > 0);
        if (prices.length === 0) {
            return {
                productName: description,
                minPrice: 0,
                maxPrice: 0,
                avgPrice: 0,
                similarProducts: products,
                confidence: "low",
            };
        }
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);
        const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
        // 置信度：价格区间越窄、产品越多，置信度越高
        const range = maxPrice - minPrice;
        const ratio = range / avgPrice;
        let confidence = "medium";
        if (ratio < 0.3 && products.length >= 3)
            confidence = "high";
        else if (ratio > 1 || products.length < 2)
            confidence = "low";
        return {
            productName: description,
            minPrice: Math.round(minPrice * 100) / 100,
            maxPrice: Math.round(maxPrice * 100) / 100,
            avgPrice: Math.round(avgPrice * 100) / 100,
            similarProducts: products.slice(0, 5),
            confidence,
        };
    }
    // ─── 记账功能 ──────────────────────────────────────────────────────────────
    /**
     * 记录一笔销售
     */
    async recordSale(params) {
        const saleId = `sale_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
        const now = new Date().toISOString();
        this.logger.info({ saleId, productCount: params.products.length }, "记录销售");
        const items = [];
        let totalAmount = 0;
        for (const p of params.products) {
            // 如果没有提供单价，从系统查询
            let unitPrice = p.unitPrice || 0;
            if (!unitPrice) {
                const priceResult = await this.mcpClient.calculatePrice(p.name, p.spec || "", p.qty);
                if (priceResult.success && priceResult.data) {
                    unitPrice = priceResult.data.unit_price;
                }
            }
            const subtotal = unitPrice * p.qty;
            totalAmount += subtotal;
            items.push({
                barcode: "",
                name: p.name,
                spec: p.spec || "",
                qty: p.qty,
                unitPrice,
                subtotal,
            });
        }
        // 写入数据库
        this.db.run(`INSERT INTO sales_records (id, date, total_amount, customer_id, notes) VALUES (?, ?, ?, ?, ?)`, [saleId, now, totalAmount, params.customerId || null, params.notes || null]);
        for (const item of items) {
            this.db.run(`INSERT INTO sales_items (sale_id, barcode, product_name, spec, qty, unit_price, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?)`, [saleId, item.barcode, item.name, item.spec, item.qty, item.unitPrice, item.subtotal]);
        }
        return {
            id: saleId,
            date: now,
            products: items,
            totalAmount,
            customerId: params.customerId ?? undefined,
            notes: params.notes ?? undefined,
        };
    }
    /**
     * 记录库存变动
     */
    async recordStockMovement(params) {
        const movementId = `mov_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
        const now = new Date().toISOString();
        this.logger.info({ movementId, productName: params.productName, type: params.type }, "记录库存变动");
        this.db.run(`INSERT INTO stock_movements (id, date, barcode, product_name, spec, qty, movement_type, reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [
            movementId,
            now,
            params.barcode || "",
            params.productName,
            params.spec || "",
            params.qty,
            params.type,
            params.reason || "",
        ]);
        return {
            id: movementId,
            date: now,
            barcode: params.barcode || "",
            productName: params.productName,
            spec: params.spec || "",
            qty: params.qty,
            type: params.type,
            reason: params.reason || "",
        };
    }
    // ─── 对账功能 ──────────────────────────────────────────────────────────────
    /**
     * 获取日销售汇总
     */
    getDailySummary(date) {
        const targetDate = date || new Date().toISOString().split("T")[0] || "";
        const datePattern = `${targetDate}%`;
        this.logger.info({ date: targetDate }, "查询日销售汇总");
        const salesRows = this.db.query(`SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as total FROM sales_records WHERE date LIKE ?`, [datePattern]);
        const topProductRows = this.db.query(`SELECT si.product_name as name, SUM(si.qty) as qty, SUM(si.subtotal) as amount
       FROM sales_items si
       JOIN sales_records sr ON si.sale_id = sr.id
       WHERE sr.date LIKE ?
       GROUP BY si.product_name
       ORDER BY amount DESC
       LIMIT 10`, [datePattern]);
        return {
            date: targetDate,
            totalSales: salesRows[0]?.count || 0,
            totalAmount: salesRows[0]?.total || 0,
            topProducts: topProductRows,
        };
    }
    /**
     * 获取周销售汇总
     */
    getWeeklySummary(startDate) {
        const start = startDate || this.getWeekStartDate();
        const end = this.addDays(start, 6);
        this.logger.info({ startDate: start, endDate: end }, "查询周销售汇总");
        const dailyBreakdown = [];
        let totalSales = 0;
        let totalAmount = 0;
        for (let i = 0; i < 7; i++) {
            const currentDate = this.addDays(start, i);
            const summary = this.getDailySummary(currentDate);
            dailyBreakdown.push(summary);
            totalSales += summary.totalSales;
            totalAmount += summary.totalAmount;
        }
        return {
            startDate: start,
            endDate: end,
            totalSales,
            totalAmount,
            dailyBreakdown,
        };
    }
    /**
     * 获取月销售汇总
     */
    getMonthlySummary(year, month) {
        const now = new Date();
        const targetYear = year || now.getFullYear();
        const targetMonth = month || now.getMonth() + 1;
        this.logger.info({ year: targetYear, month: targetMonth }, "查询月销售汇总");
        const monthStart = `${targetYear}-${String(targetMonth).padStart(2, "0")}-01`;
        const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();
        const weeklyBreakdown = [];
        let totalSales = 0;
        let totalAmount = 0;
        // 按周汇总
        let weekStart = monthStart;
        while (true) {
            const _weekEnd = this.addDays(weekStart, 6);
            const weekSummary = this.getWeeklySummary(weekStart);
            weeklyBreakdown.push(weekSummary);
            totalSales += weekSummary.totalSales;
            totalAmount += weekSummary.totalAmount;
            const nextWeekStart = this.addDays(weekStart, 7);
            const nextDay = nextWeekStart.split("-")[2] || "0";
            if (parseInt(nextDay) > daysInMonth)
                break;
            weekStart = nextWeekStart;
        }
        return {
            year: targetYear,
            month: targetMonth,
            totalSales,
            totalAmount,
            weeklyBreakdown,
        };
    }
    /**
     * 查询指定日期范围的销售记录
     */
    getSalesRecords(startDate, endDate) {
        const rows = this.db.query(`SELECT * FROM sales_records WHERE date >= ? AND date <= ? ORDER BY date DESC`, [startDate, endDate]);
        return rows.map((row) => {
            const itemRows = this.db.query(`SELECT * FROM sales_items WHERE sale_id = ?`, [
                row.id,
            ]);
            return {
                id: row.id,
                date: row.date,
                totalAmount: row.total_amount,
                customerId: row.customer_id ?? undefined,
                notes: row.notes ?? undefined,
                products: itemRows.map((item) => ({
                    barcode: item.barcode,
                    name: item.product_name,
                    spec: item.spec,
                    qty: item.qty,
                    unitPrice: item.unit_price,
                    subtotal: item.subtotal,
                })),
            };
        });
    }
    /**
     * 查询库存变动记录
     */
    getStockMovements(startDate, endDate) {
        const rows = this.db.query(`SELECT * FROM stock_movements WHERE date >= ? AND date <= ? ORDER BY date DESC`, [startDate, endDate]);
        return rows.map((row) => ({
            id: row.id,
            date: row.date,
            barcode: row.barcode,
            productName: row.product_name,
            spec: row.spec,
            qty: row.qty,
            type: row.movement_type,
            reason: row.reason,
        }));
    }
    // ─── 辅助方法 ──────────────────────────────────────────────────────────────
    getWeekStartDate() {
        const now = new Date();
        const dayOfWeek = now.getDay();
        const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        const monday = new Date(now);
        monday.setDate(now.getDate() - diff);
        return monday.toISOString().split("T")[0] || "";
    }
    addDays(dateStr, days) {
        const date = new Date(dateStr);
        date.setDate(date.getDate() + days);
        return date.toISOString().split("T")[0] || "";
    }
}
// ─── 工厂函数 ──────────────────────────────────────────────────────────────────
export function createAccountingManager(db, mcpClient) {
    return new AccountingManager(db, mcpClient);
}
//# sourceMappingURL=accounting.js.map