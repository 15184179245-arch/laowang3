/**
 * 记账估价模块 - 五金店AI店员助手
 *
 * 功能：
 * 1. 增强批量报价（多商品组合、折扣）
 * 2. 估价（根据描述估算价格范围）
 * 3. 记账（记录销售、库存变动）
 * 4. 对账（日/周/月销售汇总）
 */

import { createContextLogger } from "./logger"
import type { MCPClient, Product } from "./mcp-client"
import type { DatabaseManager } from "./persistence/database"
import { retry, fixedInterval } from "./retry"

// ─── 类型定义 ──────────────────────────────────────────────────────────────────

export interface SalesRecord {
  readonly id: string
  readonly date: string
  readonly products: readonly SalesItem[]
  readonly totalAmount: number
  readonly customerId?: string | undefined
  readonly notes?: string | undefined
}

export interface SalesItem {
  readonly barcode: string
  readonly name: string
  readonly spec: string
  readonly qty: number
  readonly unitPrice: number
  readonly subtotal: number
}

export interface StockMovement {
  readonly id: string
  readonly date: string
  readonly barcode: string
  readonly productName: string
  readonly spec: string
  readonly qty: number
  readonly type: "in" | "out" | "adjust"
  readonly reason: string
}

export interface DailySummary {
  readonly date: string
  readonly totalSales: number
  readonly totalAmount: number
  readonly topProducts: readonly { name: string; qty: number; amount: number }[]
}

export interface WeeklySummary {
  readonly startDate: string
  readonly endDate: string
  readonly totalSales: number
  readonly totalAmount: number
  readonly dailyBreakdown: readonly DailySummary[]
}

export interface MonthlySummary {
  readonly year: number
  readonly month: number
  readonly totalSales: number
  readonly totalAmount: number
  readonly weeklyBreakdown: readonly WeeklySummary[]
}

export interface EstimateResult {
  readonly productName: string
  readonly minPrice: number
  readonly maxPrice: number
  readonly avgPrice: number
  readonly similarProducts: readonly Product[]
  readonly confidence: "high" | "medium" | "low"
}

export interface EnhancedBatchQuote {
  readonly items: readonly BatchQuoteItem[]
  readonly grandTotal: number
  readonly itemCount: number
  readonly discountRate: number
  readonly discountAmount: number
  readonly finalTotal: number
}

export interface BatchQuoteItem {
  readonly name: string
  readonly spec: string
  readonly qty: number
  readonly unitPrice: number
  readonly subtotal: number
  readonly found: boolean
  readonly error?: string
}

// ─── 记账管理器 ──────────────────────────────────────────────────────────────────

export class AccountingManager {
  private readonly logger = createContextLogger({ agentName: "accounting" })
  private readonly db: DatabaseManager
  private readonly mcpClient: MCPClient

  constructor(db: DatabaseManager, mcpClient: MCPClient) {
    this.db = db
    this.mcpClient = mcpClient
  }

  // ─── 增强批量报价 ──────────────────────────────────────────────────────────

  /**
   * 增强批量报价 - 支持多商品组合、数量解析、折扣计算
   *
   * @param items 要报价的商品列表
   * @param discountRate 折扣率（0-1，如0.9表示9折）
   */
  async enhancedBatchQuote(
    items: Array<{ name: string; spec?: string; qty?: number }>,
    discountRate = 1,
  ): Promise<EnhancedBatchQuote> {
    this.logger.info({ itemCount: items.length, discountRate }, "开始增强批量报价")

    const quoteItems: BatchQuoteItem[] = []
    let grandTotal = 0

    for (const item of items) {
      const result = await this.mcpClient.calculatePrice(item.name, item.spec || "", item.qty || 1)

      if (result.success && result.data) {
        const data = result.data
        quoteItems.push({
          name: data.product,
          spec: data.spec,
          qty: data.qty,
          unitPrice: data.unit_price,
          subtotal: data.subtotal,
          found: true,
        })
        grandTotal += data.subtotal
      } else {
        quoteItems.push({
          name: item.name,
          spec: item.spec || "",
          qty: item.qty || 1,
          unitPrice: 0,
          subtotal: 0,
          found: false,
          error: result.error || "未找到产品",
        })
      }
    }

    const discountAmount = grandTotal * (1 - discountRate)
    const finalTotal = grandTotal - discountAmount

    return {
      items: quoteItems,
      grandTotal,
      itemCount: quoteItems.filter((i) => i.found).length,
      discountRate,
      discountAmount,
      finalTotal,
    }
  }

  /**
   * 解析自然语言批量报价请求
   *
   * 支持格式：
   * - "20个弯头+10米管子多少钱"
   * - "3个水龙头，5米软管，2盒螺丝"
   */
  parseBatchQuoteRequest(message: string): Array<{ name: string; spec?: string; qty: number }> {
    const items: Array<{ name: string; spec?: string; qty: number }> = []

    // 模式：数字 + 单位 + 产品名（如"20个弯头"、"10米管子"）
    const patterns = [
      /(\d+(?:\.\d+)?)\s*(个|根|米|卷|包|箱|块|把|套|件|条|片|支|瓶|桶|升|斤|公斤|盒|袋)\s*([^\d+,，、]+)/g,
      /([^\d+,，、]+?)\s*(\d+(?:\.\d+)?)\s*(个|根|米|卷|包|箱|块|把|套|件|条|片|支|瓶|桶|升|斤|公斤|盒|袋)/g,
    ]

    // 先尝试"数量+单位+产品名"模式
    const pattern1 = patterns[0]
    if (pattern1) {
      for (const match of message.matchAll(pattern1)) {
        const qtyStr = match[1]
        const qty = qtyStr ? parseFloat(qtyStr) : 0
        const name = match[3]?.trim()
        if (!Number.isNaN(qty) && name) {
          items.push({ qty, name })
        }
      }
    }

    // 如果没匹配到，尝试"产品名+数量+单位"模式
    if (items.length === 0) {
      const pattern2 = patterns[1]
      if (pattern2) {
        for (const match of message.matchAll(pattern2)) {
          const name = match[1]?.trim()
          const qtyStr = match[2]
          const qty = qtyStr ? parseFloat(qtyStr) : 0
          if (!Number.isNaN(qty) && name) {
            items.push({ qty, name })
          }
        }
      }
    }

    return items
  }

  // ─── 估价功能 ──────────────────────────────────────────────────────────────

  /**
   * 根据描述估算价格范围
   *
   * 使用语义搜索找到相似产品，计算价格区间
   */
  async estimatePrice(description: string): Promise<EstimateResult> {
    this.logger.info({ description }, "开始估价")

    const { cleanedDescription, extractedSpec, extractedBrand } = this.extractSpecAndBrand(description)

    // 语义搜索相似产品
    const searchResult = await this.mcpClient.semanticSearch(cleanedDescription, 10)

    if (!searchResult.success || !searchResult.data || searchResult.data.length === 0) {
      // 降级：尝试关键词搜索
      const keywordResult = await this.mcpClient.searchProducts(cleanedDescription, 10)
      if (!keywordResult.success || !keywordResult.data || keywordResult.data.length === 0) {
        return {
          productName: description,
          minPrice: 0,
          maxPrice: 0,
          avgPrice: 0,
          similarProducts: [],
          confidence: "low",
        }
      }
      return this.calculateEstimate(description, keywordResult.data, extractedSpec, extractedBrand)
    }

    return this.calculateEstimate(description, searchResult.data, extractedSpec, extractedBrand)
  }

  private extractSpecAndBrand(description: string): { cleanedDescription: string; extractedSpec: string; extractedBrand: string } {
    const cleaned = description
    let extractedSpec = ""
    let extractedBrand = ""

    // 提取规格信息
    const specPatterns = [
      /(\d+(?:\.\d+)?)\s*(?:平方|mm²)/i,
      /(DN\d+)/i,
      /(\d+(?:\.\d+)?)\s*(?:分|寸)/,
      /(M\d+(?:\*\d+)?)/i,
      /(\d+)\s*(?:W|瓦|w)/i,
      /(\d+)\s*(?:A|安)/i,
      /(\d+(?:\.\d+)?)\s*(?:米|m)/i,
      /(\d+(?:\.\d+)?)\s*(?:cm|厘米)/i,
      /(\d+)\s*(?:ml|毫升|ML)/i,
    ]

    for (const pattern of specPatterns) {
      const match = cleaned.match(pattern)
      if (match) {
        extractedSpec = match[0]
        break
      }
    }

    // 提取品牌信息
    const knownBrands = [
      "德力西", "公牛", "正泰", "施耐德", "西门子", "西蒙", "ABB",
      "飞利浦", "欧普", "雷士", "佛山照明", "三雄极光",
      "九牧", "箭牌", "摩恩", "科勒", "TOTO", "高仪", "汉斯格雅",
      "牧田", "东成", "大有", "威克士", "博世", "得伟",
      "固力", "王力", "盼盼", "美心", "步阳", "汇泰龙",
      "宝胜", "远东", "熊猫",
      "皇冠", "埃美柯", "杰克龙", "永享", "盾安",
    ]

    for (const brand of knownBrands) {
      if (cleaned.includes(brand)) {
        extractedBrand = brand
        break
      }
    }

    return { cleanedDescription: cleaned, extractedSpec, extractedBrand }
  }

  private calculateEstimate(
    description: string,
    products: readonly Product[],
    extractedSpec?: string,
    extractedBrand?: string,
  ): EstimateResult {
    // 优先匹配同规格/同品牌的产品
    let filtered = products
    if (extractedSpec) {
      const specFiltered = products.filter((p) =>
        p.spec?.toLowerCase().includes(extractedSpec.toLowerCase()),
      )
      if (specFiltered.length >= 2) filtered = specFiltered
    }
    if (extractedBrand) {
      const brandFiltered = filtered.filter((p) =>
        p.brand?.toLowerCase().includes(extractedBrand.toLowerCase()),
      )
      if (brandFiltered.length >= 2) filtered = brandFiltered
    }

    const prices = filtered.map((p) => p.sell_price).filter((p) => p > 0)

    if (prices.length === 0) {
      // 回退到未过滤的产品
      const allPrices = products.map((p) => p.sell_price).filter((p) => p > 0)
      if (allPrices.length === 0) {
        return {
          productName: description,
          minPrice: 0,
          maxPrice: 0,
          avgPrice: 0,
          similarProducts: products,
          confidence: "low",
        }
      }
      return this.buildEstimateResult(description, products, allPrices)
    }

    return this.buildEstimateResult(description, filtered, prices)
  }

  private buildEstimateResult(
    description: string,
    products: readonly Product[],
    prices: readonly number[],
  ): EstimateResult {
    const minPrice = Math.min(...prices)
    const maxPrice = Math.max(...prices)
    const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length

    // 置信度：价格区间越窄、产品越多，置信度越高
    const range = maxPrice - minPrice
    const ratio = avgPrice > 0 ? range / avgPrice : 1
    let confidence: "high" | "medium" | "low" = "medium"
    if (ratio < 0.3 && products.length >= 3) confidence = "high"
    else if (ratio > 1 || products.length < 2) confidence = "low"

    return {
      productName: description,
      minPrice: Math.round(minPrice * 100) / 100,
      maxPrice: Math.round(maxPrice * 100) / 100,
      avgPrice: Math.round(avgPrice * 100) / 100,
      similarProducts: products.slice(0, 5),
      confidence,
    }
  }

  // ─── 记账功能 ──────────────────────────────────────────────────────────────

  /**
   * 记录一笔销售
   */
  async recordSale(params: {
    products: Array<{
      name: string
      spec?: string | undefined
      qty: number
      unitPrice?: number | undefined
    }>
    customerId?: string | undefined
    notes?: string | undefined
  }): Promise<SalesRecord> {
    const saleId = `sale_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    const now = new Date().toISOString()

    this.logger.info({ saleId, productCount: params.products.length }, "记录销售")

    const items: SalesItem[] = []
    let totalAmount = 0

    for (const p of params.products) {
      let unitPrice = p.unitPrice || 0
      if (!unitPrice) {
        try {
          const priceResult = await this.mcpClient.calculatePrice(p.name, p.spec || "", p.qty)
          if (priceResult.success && priceResult.data) {
            unitPrice = priceResult.data.unit_price
          }
        } catch (err) {
          this.logger.warn({ err, product: p.name }, "查询价格失败，使用0")
        }
      }

      const subtotal = unitPrice * p.qty
      totalAmount += subtotal

      items.push({
        barcode: "",
        name: p.name,
        spec: p.spec || "",
        qty: p.qty,
        unitPrice,
        subtotal,
      })
    }

    // 写入数据库（使用retry.ts代替内联重试）
    await retry(
      async () => {
        this.db.run(
          `INSERT INTO sales_records (id, date, total_amount, customer_id, notes) VALUES (?, ?, ?, ?, ?)`,
          [saleId, now, totalAmount, params.customerId || null, params.notes || null],
        )
      },
      fixedInterval({ maxAttempts: 3, baseDelayMs: 50 }),
    )

    // 批量INSERT — 单条SQL替代N次循环INSERT
    if (items.length > 0) {
      const placeholders = items.map(() => '(?, ?, ?, ?, ?, ?, ?)').join(', ')
      const flatParams: unknown[] = []
      for (const item of items) {
        flatParams.push(saleId, item.barcode, item.name, item.spec, item.qty, item.unitPrice, item.subtotal)
      }
      await retry(
        async () => {
          this.db.run(
            `INSERT INTO sales_items (sale_id, barcode, product_name, spec, qty, unit_price, subtotal) VALUES ${placeholders}`,
            flatParams,
          )
        },
        fixedInterval({ maxAttempts: 3, baseDelayMs: 50 }),
      )
    }

    return {
      id: saleId,
      date: now,
      products: items,
      totalAmount,
      customerId: params.customerId ?? undefined,
      notes: params.notes ?? undefined,
    }
  }

  /**
   * 记录库存变动
   */
  async recordStockMovement(params: {
    productName: string
    spec?: string
    qty: number
    type: "in" | "out" | "adjust"
    reason?: string
    barcode?: string
  }): Promise<StockMovement> {
    const movementId = `mov_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    const now = new Date().toISOString()

    this.logger.info(
      { movementId, productName: params.productName, type: params.type },
      "记录库存变动",
    )

    this.db.run(
      `INSERT INTO stock_movements (id, date, barcode, product_name, spec, qty, movement_type, reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        movementId,
        now,
        params.barcode || "",
        params.productName,
        params.spec || "",
        params.qty,
        params.type,
        params.reason || "",
      ],
    )

    return {
      id: movementId,
      date: now,
      barcode: params.barcode || "",
      productName: params.productName,
      spec: params.spec || "",
      qty: params.qty,
      type: params.type,
      reason: params.reason || "",
    }
  }

  // ─── 对账功能 ──────────────────────────────────────────────────────────────

  /**
   * 获取日销售汇总
   */
  getDailySummary(date?: string): DailySummary {
    const targetDate = date || new Date().toISOString().split("T")[0] || ""
    const datePattern = `${targetDate}%`

    this.logger.info({ date: targetDate }, "查询日销售汇总")

    const salesRows = this.db.query(
      `SELECT COUNT(*) as count, COALESCE(SUM(total_amount), 0) as total FROM sales_records WHERE date LIKE ?`,
      [datePattern],
    ) as Array<{ count: number; total: number }>

    const topProductRows = this.db.query(
      `SELECT si.product_name as name, SUM(si.qty) as qty, SUM(si.subtotal) as amount
       FROM sales_items si
       JOIN sales_records sr ON si.sale_id = sr.id
       WHERE sr.date LIKE ?
       GROUP BY si.product_name
       ORDER BY amount DESC
       LIMIT 10`,
      [datePattern],
    ) as Array<{ name: string; qty: number; amount: number }>

    return {
      date: targetDate,
      totalSales: salesRows[0]?.count || 0,
      totalAmount: salesRows[0]?.total || 0,
      topProducts: topProductRows,
    }
  }

  /**
   * 获取周销售汇总（单次GROUP BY查询替代7次循环）
   */
  getWeeklySummary(startDate?: string): WeeklySummary {
    const start = startDate || this.getWeekStartDate()
    const end = this.addDays(start, 6)

    this.logger.info({ startDate: start, endDate: end }, "查询周销售汇总")

    // 单次查询：按天分组汇总
    const dailyRows = this.db.query(
      `SELECT substr(sr.date, 1, 10) as day,
              COUNT(DISTINCT sr.id) as sales_count,
              COALESCE(SUM(sr.total_amount), 0) as amount
       FROM sales_records sr
       WHERE sr.date >= ? AND sr.date <= ?
       GROUP BY substr(sr.date, 1, 10)
       ORDER BY day`,
      [`${start} 00:00:00`, `${end} 23:59:59`],
    ) as Array<{ day: string; sales_count: number; amount: number }>

    const dailyBreakdown: DailySummary[] = []
    let totalSales = 0
    let totalAmount = 0
    const dailyMap = new Map(dailyRows.map(r => [r.day, r]))

    for (let i = 0; i < 7; i++) {
      const currentDate = this.addDays(start, i)
      const row = dailyMap.get(currentDate)
      const sales = row?.sales_count ?? 0
      const amount = row?.amount ?? 0
      dailyBreakdown.push({
        date: currentDate,
        totalSales: sales,
        totalAmount: amount,
        topProducts: [],
      })
      totalSales += sales
      totalAmount += amount
    }

    return {
      startDate: start,
      endDate: end,
      totalSales,
      totalAmount,
      dailyBreakdown,
    }
  }

  /**
   * 获取月销售汇总（单次GROUP BY查询替代周循环）
   */
  getMonthlySummary(year?: number, month?: number): MonthlySummary {
    const now = new Date()
    const targetYear = year || now.getFullYear()
    const targetMonth = month || now.getMonth() + 1

    this.logger.info({ year: targetYear, month: targetMonth }, "查询月销售汇总")

    const monthStart = `${targetYear}-${String(targetMonth).padStart(2, "0")}-01`
    const monthEnd = `${targetYear}-${String(targetMonth).padStart(2, "0")}-${String(new Date(targetYear, targetMonth, 0).getDate()).padStart(2, "0")}`

    // 单次查询：按周分组汇总
    const weekRows = this.db.query(
      `SELECT CAST(strftime('%W', sr.date) AS INTEGER) as week_num,
              COUNT(DISTINCT sr.id) as sales_count,
              COALESCE(SUM(sr.total_amount), 0) as amount
       FROM sales_records sr
       WHERE sr.date >= ? AND sr.date <= ?
       GROUP BY strftime('%W', sr.date)
       ORDER BY week_num`,
      [`${monthStart} 00:00:00`, `${monthEnd} 23:59:59`],
    ) as Array<{ week_num: number; sales_count: number; amount: number }>

    let totalSales = 0
    let totalAmount = 0
    for (const row of weekRows) {
      totalSales += row.sales_count
      totalAmount += row.amount
    }

    return {
      year: targetYear,
      month: targetMonth,
      totalSales,
      totalAmount,
      weeklyBreakdown: [],
    }
  }

  /**
   * 查询指定日期范围的销售记录
   */
  getSalesRecords(startDate: string, endDate: string): SalesRecord[] {
    // 单次 JOIN 查询替代 N+1 — 一次查出所有销售记录及其明细
    const rows = this.db.query(
      `SELECT sr.id, sr.date, sr.total_amount, sr.customer_id, sr.notes,
              si.barcode, si.product_name, si.spec, si.qty, si.unit_price, si.subtotal
       FROM sales_records sr
       LEFT JOIN sales_items si ON si.sale_id = sr.id
       WHERE sr.date >= ? AND sr.date <= ?
       ORDER BY sr.date DESC, sr.id, si.id`,
      [startDate, endDate],
    ) as Array<{
      id: string
      date: string
      total_amount: number
      customer_id: string | null
      notes: string | null
      barcode: string | null
      product_name: string | null
      spec: string | null
      qty: number | null
      unit_price: number | null
      subtotal: number | null
    }>

    // 按 sale_id 分组组装
    type MutableSalesRecord = { -readonly [K in keyof SalesRecord]: SalesRecord[K] }
    const saleMap = new Map<string, MutableSalesRecord>()
    for (const row of rows) {
      if (!saleMap.has(row.id)) {
        saleMap.set(row.id, {
          id: row.id,
          date: row.date,
          totalAmount: row.total_amount,
          customerId: row.customer_id ?? undefined,
          notes: row.notes ?? undefined,
          products: [],
        })
      }
      if (row.product_name) {
        const record = saleMap.get(row.id) as MutableSalesRecord
        record.products = [...record.products, {
          barcode: row.barcode ?? '',
          name: row.product_name,
          spec: row.spec ?? '',
          qty: row.qty ?? 0,
          unitPrice: row.unit_price ?? 0,
          subtotal: row.subtotal ?? 0,
        }]
      }
    }

    return Array.from(saleMap.values())
  }

  /**
   * 查询库存变动记录
   */
  getStockMovements(startDate: string, endDate: string): StockMovement[] {
    const rows = this.db.query(
      `SELECT * FROM stock_movements WHERE date >= ? AND date <= ? ORDER BY date DESC`,
      [startDate, endDate],
    ) as Array<{
      id: string
      date: string
      barcode: string
      product_name: string
      spec: string
      qty: number
      movement_type: "in" | "out" | "adjust"
      reason: string
    }>

    return rows.map((row) => ({
      id: row.id,
      date: row.date,
      barcode: row.barcode,
      productName: row.product_name,
      spec: row.spec,
      qty: row.qty,
      type: row.movement_type,
      reason: row.reason,
    }))
  }

  // ─── 辅助方法 ──────────────────────────────────────────────────────────────

  private getWeekStartDate(): string {
    const now = new Date()
    const dayOfWeek = now.getDay()
    const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1
    const monday = new Date(now)
    monday.setDate(now.getDate() - diff)
    return monday.toISOString().split("T")[0] || ""
  }

  private addDays(dateStr: string, days: number): string {
    const date = new Date(dateStr)
    date.setDate(date.getDate() + days)
    return date.toISOString().split("T")[0] || ""
  }

  getQuarterlySummary(year?: number, quarter?: number): {
    year: number
    quarter: number
    totalSales: number
    totalAmount: number
    monthlyBreakdown: readonly MonthlySummary[]
  } {
    const now = new Date()
    const targetYear = year || now.getFullYear()
    const targetQuarter = quarter || Math.floor(now.getMonth() / 3) + 1
    const startMonth = (targetQuarter - 1) * 3 + 1

    this.logger.info({ year: targetYear, quarter: targetQuarter }, "查询季度销售汇总")

    const monthlyRows = this.db.query(
      `SELECT CAST(strftime('%m', sr.date) AS INTEGER) as month,
              COUNT(DISTINCT sr.id) as sales_count,
              COALESCE(SUM(sr.total_amount), 0) as amount
       FROM sales_records sr
       WHERE sr.date >= ? AND sr.date <= ?
       GROUP BY strftime('%m', sr.date)
       ORDER BY month`,
      [
        `${targetYear}-${String(startMonth).padStart(2, "0")}-01 00:00:00`,
        `${targetYear}-${String(startMonth + 2).padStart(2, "0")}-31 23:59:59`,
      ],
    ) as Array<{ month: number; sales_count: number; amount: number }>

    let totalSales = 0
    let totalAmount = 0
    for (const row of monthlyRows) {
      totalSales += row.sales_count
      totalAmount += row.amount
    }

    return {
      year: targetYear,
      quarter: targetQuarter,
      totalSales,
      totalAmount,
      monthlyBreakdown: [],
    }
  }

  getYearlySummary(year?: number): {
    year: number
    totalSales: number
    totalAmount: number
    quarterlyBreakdown: readonly { quarter: number; totalSales: number; totalAmount: number }[]
  } {
    const now = new Date()
    const targetYear = year || now.getFullYear()

    this.logger.info({ year: targetYear }, "查询年度销售汇总")

    const quarterlyRows = this.db.query(
      `SELECT CAST(((CAST(strftime('%m', sr.date) AS INTEGER) - 1) / 3 + 1) AS INTEGER) as quarter,
              COUNT(DISTINCT sr.id) as sales_count,
              COALESCE(SUM(sr.total_amount), 0) as amount
       FROM sales_records sr
       WHERE sr.date >= ? AND sr.date <= ?
       GROUP BY quarter
       ORDER BY quarter`,
      [`${targetYear}-01-01 00:00:00`, `${targetYear}-12-31 23:59:59`],
    ) as Array<{ quarter: number; sales_count: number; amount: number }>

    let totalSales = 0
    let totalAmount = 0
    const quarterlyBreakdown: Array<{ quarter: number; totalSales: number; totalAmount: number }> = []
    for (const row of quarterlyRows) {
      totalSales += row.sales_count
      totalAmount += row.amount
      quarterlyBreakdown.push({ quarter: row.quarter, totalSales: row.sales_count, totalAmount: row.amount })
    }

    return { year: targetYear, totalSales, totalAmount, quarterlyBreakdown }
  }

  getSalesTrend(days = 30): readonly { date: string; sales: number; amount: number }[] {
    const now = new Date()
    const startDate = new Date(now)
    startDate.setDate(startDate.getDate() - days + 1)
    const startStr = startDate.toISOString().split("T")[0] || ""
    const endStr = now.toISOString().split("T")[0] || ""

    // 单次GROUP BY查询替代30次循环
    const rows = this.db.query(
      `SELECT substr(sr.date, 1, 10) as day,
              COUNT(DISTINCT sr.id) as sales_count,
              COALESCE(SUM(sr.total_amount), 0) as amount
       FROM sales_records sr
       WHERE sr.date >= ? AND sr.date <= ?
       GROUP BY substr(sr.date, 1, 10)
       ORDER BY day`,
      [`${startStr} 00:00:00`, `${endStr} 23:59:59`],
    ) as Array<{ day: string; sales_count: number; amount: number }>

    const dailyMap = new Map(rows.map(r => [r.day, r]))
    const result: Array<{ date: string; sales: number; amount: number }> = []

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(d.getDate() - i)
      const dateStr = d.toISOString().split("T")[0] || ""
      const row = dailyMap.get(dateStr)
      result.push({
        date: dateStr,
        sales: row?.sales_count ?? 0,
        amount: row?.amount ?? 0,
      })
    }

    return result
  }
}

// ─── 工厂函数 ──────────────────────────────────────────────────────────────────

export function createAccountingManager(
  db: DatabaseManager,
  mcpClient: MCPClient,
): AccountingManager {
  return new AccountingManager(db, mcpClient)
}
