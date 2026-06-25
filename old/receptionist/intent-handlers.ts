/**
 * 意图处理器 - 从 receptionist.ts 抽取的处理器方法
 *
 * 每种意图对应一个处理器，通过工厂函数 createIntentHandlers 创建。
 * 避免上帝对象，方便测试和维护。
 */

import type { HardwareEntities } from "./entities"
import type { MCPClient, StockCheckItem, Product } from "./mcp-client"
import type { AccountingManager } from "./accounting"
import {
  matchCrossSell,
  matchAlternative,
  matchScenario,
} from "./recommendation-rules"
import type { RecommendationResult } from "./rules-data"
import { getCanonical } from "./synonyms"
import { matchScenarios, aggregateProducts } from "./intent-map"
import type { IntentScenario } from "./scenario-data"
import { searchKnowledge, getKnowledgeByKeyword, getInstallGuide } from "./knowledge-base"
import type { KnowledgeEntry } from "./knowledge-data"
import { correctSearchQuery } from "./search-correction"

// ─── 本地响应类型（避免与 receptionist.ts 循环依赖）────────────────────────────

interface HandlerResponse {
  message: string
  intent: string
  entities: HardwareEntities
  success: boolean
  suggestions?: string[]
}

type HandlerBase = Omit<HandlerResponse, "message">

// ─── 处理器接口 ─────────────────────────────────────────────────────────────────

interface IntentHandlers {
  handleStockCheck(entities: HardwareEntities, base: HandlerBase): Promise<HandlerResponse>
  handlePriceQuery(entities: HardwareEntities, base: HandlerBase): Promise<HandlerResponse>
  handleProductSearch(entities: HardwareEntities, originalMessage: string, base: HandlerBase): Promise<HandlerResponse>
  handleLocationQuery(entities: HardwareEntities, base: HandlerBase): Promise<HandlerResponse>
  handleInstallGuide(entities: HardwareEntities, base: HandlerBase): Promise<HandlerResponse>
  handleCrossSell(entities: HardwareEntities, base: HandlerBase): Promise<HandlerResponse>
  handleAlternative(entities: HardwareEntities, base: HandlerBase): Promise<HandlerResponse>
  handleScenarioRecommendation(originalMessage: string, base: HandlerBase): Promise<HandlerResponse>
  handleSpecExplain(entities: HardwareEntities, originalMessage: string, base: HandlerBase): Promise<HandlerResponse>
  handleBatchQuote(entities: HardwareEntities, base: HandlerBase): Promise<HandlerResponse>
  handleEstimatePrice(entities: HardwareEntities, originalMessage: string, base: HandlerBase): Promise<HandlerResponse>
  handleRecordSale(entities: HardwareEntities, originalMessage: string, base: HandlerBase): Promise<HandlerResponse>
  handleStockMovement(entities: HardwareEntities, originalMessage: string, base: HandlerBase): Promise<HandlerResponse>
  handleSalesSummary(entities: HardwareEntities, originalMessage: string, base: HandlerBase): Promise<HandlerResponse>
  handleMemoryStore(entities: HardwareEntities, originalMessage: string, base: HandlerBase): Promise<HandlerResponse>
  handleMemoryRecall(entities: HardwareEntities, originalMessage: string, base: HandlerBase): Promise<HandlerResponse>
  handleUnknownIntent(originalMessage: string, entities: HardwareEntities, base: HandlerBase): Promise<HandlerResponse>
  extractSearchKeyword(message: string, entities: HardwareEntities): string
  extractSpecFromMessage(message: string): string
  getRelatedCategories(keyword: string): string[]
}

// ─── 工厂函数 ───────────────────────────────────────────────────────────────────

function createIntentHandlers(
  mcpClient: MCPClient,
  accountingManager?: AccountingManager,
): IntentHandlers {
  // ─── 辅助方法 ──────────────────────────────────────────────────────────────

  function extractSearchKeyword(message: string, entities: HardwareEntities): string {
    if (entities.productNames.length > 0) {
      return entities.productNames[0] as string
    }
    const cleaned = message
      .replace(/找|需要|买|要|想要|有没有|帮我|请问|多少钱|价格|在哪|怎么|什么|有没有|吗|呢|吧|啊|哦/g, "")
      .trim()
    return cleaned
  }

  function extractSpecFromMessage(message: string): string {
    const dnMatch = message.match(/DN\d+/i)
    if (dnMatch) return dnMatch[0]
    const fenMatch = message.match(/\d+分/)
    if (fenMatch) return fenMatch[0]
    const mMatch = message.match(/M\d+/i)
    if (mMatch) return mMatch[0]
    const sqMatch = message.match(/\d+(?:\.\d+)?平方/)
    if (sqMatch) return sqMatch[0]
    return ""
  }

  function getRelatedCategories(keyword: string): string[] {
    const categoryMap: Record<string, string[]> = {
      "管件": ["阀门", "水龙头", "生料带"],
      "阀门": ["管件", "水龙头", "角阀"],
      "电线": ["开关", "插座", "断路器"],
      "开关": ["插座", "电线", "底盒"],
      "灯泡": ["灯管", "灯头", "吸顶灯"],
      "油漆": ["腻子粉", "砂纸", "滚筒刷"],
      "螺丝": ["螺母", "垫圈", "膨胀螺丝"],
    }
    for (const [key, related] of Object.entries(categoryMap)) {
      if (keyword.includes(key) || key.includes(keyword)) {
        return related
      }
    }
    return []
  }

  // ─── 库存查询 ──────────────────────────────────────────────────────────────

  async function handleStockCheck(
    entities: HardwareEntities,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    const productName = entities.productNames[0]
    const spec = entities.specs[0] || ""
    const qty = entities.quantities[0]?.value || 1

    if (!productName) {
      return {
        ...base,
        message: "请问您想查什么产品的库存？比如：有没有DN20的弯头？",
        suggestions: ["试试说：有没有4分弯头？"],
      }
    }

    const result = await mcpClient.checkStock(productName, spec, qty)

    if (!result.success || !result.data) {
      return { ...base, success: false, message: `查询库存失败：${result.error || "未知错误"}` }
    }

    const items = result.data
    const alternatives = result.alternatives ?? []
    const found = items.filter((p: StockCheckItem) => p.stock_qty > 0)

    if (found.length === 0) {
      const altText = alternatives.length > 0
        ? `\n\n为您推荐替代品：\n${alternatives.map((p: Product) => `• ${p.name} ${p.spec}（${p.brand}）库存${p.stock_qty}${p.unit}，¥${p.sell_price}/${p.unit}`).join("\n")}`
        : ""
      return {
        ...base,
        message: `抱歉，目前没有${productName}${spec ? `（${spec}）` : ""}的库存。${altText}`,
        suggestions: alternatives.length > 0 ? ["要不要看看替代品？"] : ["可以帮您查查其他品牌或规格"],
      }
    }

    const displayProducts = found.slice(0, 3)
    const productLines = displayProducts.map((p) => {
      const status = p.enough
        ? `库存充足，有${p.stock_qty}${p.unit}`
        : `库存紧张，仅剩${p.stock_qty}${p.unit}，您需要${qty}${p.unit}`
      const loc = p.location || p.warehouse || "请咨询店员"
      return `• ${p.name} ${p.spec}（${p.brand}）${status}，单价¥${p.sell_price}/${p.unit}，位置：${loc}`
    }).join("\n")

    const moreText = found.length > 3 ? `\n...还有${found.length - 3}个产品` : ""

    return {
      ...base,
      message: `${productLines}${moreText}${alternatives.length > 0 ? "\n还有其他品牌可选" : ""}`,
      suggestions: [
        "需要报价吗？",
        found[0]?.location ? "要找具体位置吗？" : "",
      ].filter(Boolean),
    }
  }

  // ─── 价格查询 ──────────────────────────────────────────────────────────────

  async function handlePriceQuery(
    entities: HardwareEntities,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    const productName = entities.productNames[0]
    const spec = entities.specs[0] || ""
    const qty = entities.quantities[0]?.value || 1

    if (!productName) {
      return {
        ...base,
        message: "请问您想查什么产品的价格？比如：4分弯头多少钱？",
      }
    }

    const result = await mcpClient.calculatePrice(productName, spec, qty)

    if (!result.success || !result.data) {
      return { ...base, success: false, message: `查询价格失败：${result.error || "未知错误"}` }
    }

    const data = result.data
    return {
      ...base,
      message: `${data.product} ${data.spec}，${qty}${data.unit}，单价¥${data.unit_price}，合计¥${data.subtotal}`,
      suggestions: qty > 10 ? ["批量购买可以议价哦"] : ["还需要其他产品吗？"],
    }
  }

  // ─── 产品搜索 ──────────────────────────────────────────────────────────────

  async function handleProductSearch(
    entities: HardwareEntities,
    originalMessage: string,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    let keyword = extractSearchKeyword(originalMessage, entities)

    if (!keyword) {
      return {
        ...base,
        message: "请问您想找什么产品？比如：找弯头、需要PVC管",
      }
    }

    const correction = correctSearchQuery(keyword)
    let correctionHint: string | null = null
    if (correction.wasCorrected) {
      correctionHint = correction.hint
      keyword = correction.corrected
    }

    const scenarios = matchScenarios(originalMessage)
    if (scenarios.length > 0) {
      const products = aggregateProducts(scenarios)
      const topScenario = scenarios[0] as { name: string; hint?: string }
      return {
        ...base,
        intent: "scenario",
        message: `「${topScenario.name}」需要这些材料：\n${products.slice(0, 8).map((p) => `• ${p}`).join("\n")}${topScenario.hint ? `\n\n💡 ${topScenario.hint}` : ""}\n\n需要查哪些有库存吗？`,
        suggestions: ["查库存", "批量报价", "看看还有哪些场景"],
      }
    }

    const result = await mcpClient.searchProducts(keyword, 5)

    if (!result.success || !result.data) {
      return { ...base, success: false, message: `搜索失败：${result.error || "未知错误"}` }
    }

    const products = result.data

    if (products.length > 0) {
      const crossSellResults = matchCrossSell(keyword)
      const crossSellText = crossSellResults.length > 0
        ? `\n\n💡 买${keyword}通常还需要：${(crossSellResults[0] as RecommendationResult).products.slice(0, 3).join("、")}`
        : ""

      const searchSuggestions: string[] = []
      if (products.length > 5) {
        const categories = [...new Set(products.map((p) => p.category).filter(Boolean))]
        if (categories.length > 1) {
          searchSuggestions.push(`您是否在找${categories.slice(0, 3).join("、")}类产品？`)
        }
      }

      const productList = products.map((p) => {
        const stockStatus = p.stock_qty > 0 ? `库存${p.stock_qty}${p.unit}` : "暂无库存"
        return `• ${p.name} ${p.spec}（${p.brand}）¥${p.sell_price}/${p.unit}，${stockStatus}`
      }).join("\n")

      return {
        ...base,
        message: `${correctionHint ? `${correctionHint}\n\n` : ""}为您找到${result.total}个产品：\n${productList}${crossSellText}`,
        suggestions: [
          ...searchSuggestions,
          products.length > 0 ? "想查具体库存或价格吗？" : "",
          crossSellResults.length > 0 ? "看看搭配推荐" : "",
        ].filter(Boolean),
      }
    }

    const nsn = await mcpClient.neverSayNo(keyword)
    if (nsn.success && nsn.data && nsn.data.products.length > 0) {
      return {
        ...base,
        message: `${correctionHint ? `${correctionHint}\n\n` : ""}没有完全匹配"${keyword}"的产品，但为您找到：\n${nsn.data.products.slice(0, 3).map((p) => `• ${p.name} ${p.spec} - ¥${p.sell_price}/${p.unit}，库存${p.stock_qty}${p.unit}`).join("\n")}`,
        suggestions: nsn.data.cross_sell ? ["要不要看看配套产品？"] : [],
      }
    }

    const altResults = matchAlternative(keyword)
    if (altResults.length > 0) {
      const topAlt = altResults[0] as RecommendationResult
      return {
        ...base,
        message: `没有找到"${keyword}"的精确匹配，为您推荐类似产品：\n${topAlt.products.map((p) => `• ${p}`).join("\n")}\n\n${topAlt.reason}`,
        suggestions: ["查库存", "批量报价"],
      }
    }

    const knowledge = getKnowledgeByKeyword(keyword)
    if (knowledge.length > 0) {
      const entry = knowledge[0] as KnowledgeEntry
      return {
        ...base,
        message: `关于"${keyword}"：${entry.answer}${entry.relatedProducts.length > 0 ? `\n\n相关产品：${entry.relatedProducts.join("、")}` : ""}`,
        suggestions: entry.relatedProducts.length > 0 ? ["查库存", "查价格"] : [],
      }
    }

    return {
      ...base,
      message: `暂时没有找到"${keyword}"相关产品。您可以试试：\n• 换个更通用的名称（如"管件"、"阀门"）\n• 描述使用场景（如"装修厨房"、"修水管"）\n• 发张图片给我看看`,
      suggestions: ["装修水电", "卫生间装修", "水管漏水维修"],
    }
  }

  // ─── 位置查询 ──────────────────────────────────────────────────────────────

  async function handleLocationQuery(
    entities: HardwareEntities,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    const productName = entities.productNames[0]

    if (!productName) {
      return { ...base, message: "请问您想找什么产品的位置？" }
    }

    const result = await mcpClient.getProductLocation(productName)

    if (!result.success || !result.data) {
      return { ...base, success: false, message: `查询位置失败：${result.error || "未知错误"}` }
    }

    const locations = result.data

    if (locations.length === 0) {
      return { ...base, message: `没有找到"${productName}"的位置信息，可能还未录入。` }
    }

    return {
      ...base,
      message: `${productName}的位置：\n${locations.map((p) => `• ${p.name} ${p.spec} - ${p.location_display || p.location || "未设置"}`).join("\n")}`,
    }
  }

  // ─── 安装指导 ──────────────────────────────────────────────────────────────

  async function handleInstallGuide(
    entities: HardwareEntities,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    const productName = entities.productNames[0]

    if (!productName) {
      return { ...base, message: "请问您想了解什么产品的安装方法？" }
    }

    const result = await mcpClient.getInstallationTips(productName)

    if (!result.success || !result.data) {
      return { ...base, success: false, message: `获取安装指导失败：${result.error || "未知错误"}` }
    }

    return {
      ...base,
      message: `${productName}安装指导：\n${result.data.tips}`,
    }
  }

  // ─── 搭配推荐 ──────────────────────────────────────────────────────────────

  async function handleCrossSell(
    entities: HardwareEntities,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    const productName = entities.productNames[0]
    const spec = entities.specs[0] || ""

    if (!productName) {
      return { ...base, message: "请问您已经选了什么产品？我帮您推荐配套的。" }
    }

    const result = await mcpClient.getCrossSell(productName, spec)

    if (result.success && result.data && result.data.length > 0) {
      const products = result.data
      return {
        ...base,
        message: `买${productName}通常还需要：\n${products.map((p) => `• ${p.name} ${p.spec} - ¥${p.sell_price}/${p.unit}`).join("\n")}\n\n推荐规则：${result.rule}`,
        suggestions: ["要一起报价吗？"],
      }
    }

    const localResults = matchCrossSell(productName, spec)

    if (localResults.length > 0) {
      const topResult = localResults[0] as RecommendationResult
      return {
        ...base,
        message: `买${productName}通常还需要：\n${topResult.products.map((p) => `• ${p}`).join("\n")}\n\n${topResult.reason}`,
        suggestions: ["要一起报价吗？", "需要查库存吗？"],
      }
    }

    return { ...base, message: `暂时没有${productName}的搭配推荐。` }
  }

  // ─── 替代品查询 ────────────────────────────────────────────────────────────

  async function handleAlternative(
    entities: HardwareEntities,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    const productName = entities.productNames[0]
    const spec = entities.specs[0] || ""
    const brand = entities.brands[0] || ""

    if (!productName) {
      return { ...base, message: "请问您想找什么产品的替代品？" }
    }

    const result = await mcpClient.getAlternative(productName, spec)

    if (result.success && result.data && result.data.length > 0) {
      const alternatives = result.data
      const original = result.original
      return {
        ...base,
        message: `${original.name} ${original.spec}的替代品：\n${alternatives.map((p) => `• ${p.name} ${p.spec}（${p.brand}）- ¥${p.sell_price}/${p.unit}，库存${p.stock_qty}${p.unit}`).join("\n")}`,
      }
    }

    const localResults = matchAlternative(productName, spec, brand)

    if (localResults.length > 0) {
      const topResult = localResults[0] as RecommendationResult
      return {
        ...base,
        message: `${productName}的替代品推荐：\n${topResult.products.map((p) => `• ${p}`).join("\n")}\n\n${topResult.reason}`,
        suggestions: ["要查库存吗？", "需要报价吗？"],
      }
    }

    return { ...base, message: `没有找到${productName}的替代品。` }
  }

  // ─── 场景推荐 ──────────────────────────────────────────────────────────────

  async function handleScenarioRecommendation(
    originalMessage: string,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    const localResults = matchScenario(originalMessage)

    if (localResults.length > 0) {
      const topResult = localResults[0] as RecommendationResult
      return {
        ...base,
        message: `根据您的需求，推荐以下商品组合：\n${topResult.products.map((p) => `• ${p}`).join("\n")}\n\n需要查哪些有库存吗？`,
        suggestions: ["查库存", "批量报价", "还有其他场景吗？"],
      }
    }

    return {
      ...base,
      message: "请问您是什么使用场景？比如：装修水电、卫生间装修、水管漏水维修等。",
      suggestions: ["装修水电", "卫生间装修", "水管漏水", "电路故障"],
    }
  }

  // ─── 规格解释 ──────────────────────────────────────────────────────────────

  async function handleSpecExplain(
    entities: HardwareEntities,
    originalMessage: string,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    const spec = entities.specs[0] || extractSpecFromMessage(originalMessage)

    if (!spec) {
      return { ...base, message: "请问您想了解什么规格？比如：DN15是什么意思？" }
    }

    const result = await mcpClient.explainSpec(spec)

    if (!result.success || !result.data) {
      return { ...base, success: false, message: `解释规格失败：${result.error || "未知错误"}` }
    }

    return {
      ...base,
      message: `${spec}：${result.data.explanations.join("；")}`,
    }
  }

  // ─── 批量报价 ──────────────────────────────────────────────────────────────

  async function handleBatchQuote(
    entities: HardwareEntities,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    if (entities.productNames.length === 0) {
      return { ...base, message: "请告诉我您需要哪些产品，我帮您一起算。比如：20个4分弯头，10米PVC管" }
    }

    const items = entities.productNames.map((name, i) => ({
      name,
      spec: entities.specs[i] || entities.specs[0] || "",
      qty: entities.quantities[i]?.value || entities.quantities[0]?.value || 1,
    }))

    const result = await mcpClient.batchPrice(items)

    if (!result.success || !result.data) {
      return { ...base, success: false, message: `批量报价失败：${result.error || "未知错误"}` }
    }

    const data = result.data
    const lines = data.items.map((item) => {
      if (item.found) {
        return `• ${item.name} ${item.spec} x${item.qty} = ¥${item.subtotal}`
      }
      return `• ${item.name} ${item.spec} - 未找到（${item.error || "无此产品"}）`
    })

    return {
      ...base,
      message: `报价单：\n${lines.join("\n")}\n\n共计${data.item_count}项，合计 ¥${data.grand_total}`,
      suggestions: ["需要打印报价单吗？", "要看看搭配推荐吗？"],
    }
  }

  // ─── 估价 ──────────────────────────────────────────────────────────────────

  async function handleEstimatePrice(
    entities: HardwareEntities,
    originalMessage: string,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    const description = entities.productNames[0] || originalMessage.replace(/大概|估算|预估|估计|大约|行情|市场价|多少钱/g, "").trim()

    if (!description) {
      return { ...base, message: "请描述一下您想估价的产品，我帮您估算价格范围。比如：装修用的弯头大概多少钱？" }
    }

    if (!accountingManager) {
      return { ...base, success: false, message: "估价功能未启用，请联系管理员。" }
    }

    const estimate = await accountingManager.estimatePrice(description)

    if (estimate.similarProducts.length === 0) {
      return { ...base, message: `抱歉，没有找到"${description}"相关的产品信息，无法估价。` }
    }

    const confidenceText = { high: "参考价值较高", medium: "仅供参考", low: "仅作参考" }
    const similarList = estimate.similarProducts
      .slice(0, 3)
      .map((p) => `  • ${p.name} ${p.spec} - ¥${p.sell_price}/${p.unit}`)
      .join("\n")

    return {
      ...base,
      message: `"${description}"估价结果：\n价格范围：¥${estimate.minPrice} ~ ¥${estimate.maxPrice}\n参考均价：¥${estimate.avgPrice}\n置信度：${confidenceText[estimate.confidence]}\n\n相似产品：\n${similarList}`,
      suggestions: ["需要更精确的报价吗？"],
    }
  }

  // ─── 记账 ──────────────────────────────────────────────────────────────────

  async function handleRecordSale(
    entities: HardwareEntities,
    originalMessage: string,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    if (!accountingManager) {
      return { ...base, success: false, message: "记账功能未启用，请联系管理员。" }
    }

    if (entities.productNames.length === 0) {
      return {
        ...base,
        message: "请告诉我卖了什么产品，我帮您记账。比如：卖了20个弯头，10米PVC管，共150元",
      }
    }

    const products = entities.productNames.map((name, i) => ({
      name,
      spec: entities.specs[i] || entities.specs[0] || "",
      qty: entities.quantities[i]?.value || entities.quantities[0]?.value || 1,
    }))

    const record = await accountingManager.recordSale({
      products,
      customerId: entities.customerId ?? undefined,
      notes: originalMessage,
    })

    const itemLines = record.products
      .map((p) => `  • ${p.name} ${p.spec} x${p.qty} @ ¥${p.unitPrice} = ¥${p.subtotal}`)
      .join("\n")

    return {
      ...base,
      message: `已记账：\n${itemLines}\n\n合计：¥${record.totalAmount}\n单号：${record.id}${entities.customerId ? `\n客户：${entities.customerId}` : ""}`,
      suggestions: ["需要查今天的销售汇总吗？"],
    }
  }

  // ─── 库存变动 ──────────────────────────────────────────────────────────────

  async function handleStockMovement(
    entities: HardwareEntities,
    originalMessage: string,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    if (!accountingManager) {
      return { ...base, success: false, message: "库存变动功能未启用，请联系管理员。" }
    }

    const productName = entities.productNames[0]
    if (!productName) {
      return { ...base, message: "请告诉我什么产品入库或出库了。比如：弯头入库50个" }
    }

    const qty = entities.quantities[0]?.value || 1
    const isInbound = /入库|进货|补货/.test(originalMessage)
    const type = isInbound ? "in" : "out"

    const movement = await accountingManager.recordStockMovement({
      productName,
      spec: entities.specs[0] || "",
      qty,
      type,
      reason: originalMessage,
    })

    return {
      ...base,
      message: `已记录库存变动：\n产品：${movement.productName} ${movement.spec}\n类型：${type === "in" ? "入库" : "出库"}\n数量：${qty}\n单号：${movement.id}`,
      suggestions: ["需要查库存汇总吗？"],
    }
  }

  // ─── 对账 ──────────────────────────────────────────────────────────────────

  async function handleSalesSummary(
    _entities: HardwareEntities,
    originalMessage: string,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    if (!accountingManager) {
      return { ...base, success: false, message: "对账功能未启用，请联系管理员。" }
    }

    let summaryType: "daily" | "weekly" | "monthly" = "daily"
    if (/本周|周报|这周/.test(originalMessage)) summaryType = "weekly"
    else if (/本月|月报|这个月/.test(originalMessage)) summaryType = "monthly"

    if (summaryType === "daily") {
      const summary = accountingManager.getDailySummary()
      const topText = summary.topProducts.length > 0
        ? `\n\n热销产品：\n${summary.topProducts.slice(0, 5).map((p) => `  • ${p.name} - ${p.qty}件，¥${p.amount}`).join("\n")}`
        : ""

      return {
        ...base,
        message: `今日销售汇总：\n成交笔数：${summary.totalSales}\n销售总额：¥${summary.totalAmount}${topText}`,
        suggestions: ["查看本周汇总？", "查看本月汇总？"],
      }
    }

    if (summaryType === "weekly") {
      const summary = accountingManager.getWeeklySummary()
      return {
        ...base,
        message: `本周销售汇总（${summary.startDate} ~ ${summary.endDate}）：\n成交笔数：${summary.totalSales}\n销售总额：¥${summary.totalAmount}\n\n日明细：\n${summary.dailyBreakdown.map((d) => `  ${d.date}：${d.totalSales}笔，¥${d.totalAmount}`).join("\n")}`,
        suggestions: ["查看本月汇总？"],
      }
    }

    const summary = accountingManager.getMonthlySummary()
    return {
      ...base,
      message: `${summary.year}年${summary.month}月销售汇总：\n成交笔数：${summary.totalSales}\n销售总额：¥${summary.totalAmount}`,
      suggestions: ["查看详细周报？"],
    }
  }

  // ─── 记忆存储 ──────────────────────────────────────────────────────────────

  async function handleMemoryStore(
    entities: HardwareEntities,
    originalMessage: string,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    const key = entities.customerId || entities.productNames[0] || "备注"
    const value = originalMessage.replace(/记住|记一下|备注|记录下来|保存一下/g, "").trim()

    if (!value) {
      return { ...base, message: "请问您想让我记住什么？比如：记住张先生要100个M8螺丝" }
    }

    const result = await mcpClient.storeMemory(key, value, "用户备注")

    if (!result.success || !result.data) {
      return { ...base, success: false, message: `保存失败：${result.error || "未知错误"}` }
    }

    return {
      ...base,
      message: `已记住：${key} - ${value}。下次您可以问我"上次那个${key}"来找回。`,
    }
  }

  // ─── 记忆查询 ──────────────────────────────────────────────────────────────

  async function handleMemoryRecall(
    entities: HardwareEntities,
    _originalMessage: string,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    const key = entities.customerId || entities.productNames[0] || "%"

    const result = await mcpClient.recallMemory(key)

    if (!result.success || !result.data) {
      return { ...base, success: false, message: `查询记忆失败：${result.error || "未知错误"}` }
    }

    const memories = result.data
    if (memories.length === 0) {
      return { ...base, message: `没有找到关于"${key}"的记忆。` }
    }

    return {
      ...base,
      message: `找到${memories.length}条记录：\n${memories.map((m) => `• [${m.key}] ${m.value}（${m.created_at}）`).join("\n")}`,
    }
  }

  // ─── 未知意图 ──────────────────────────────────────────────────────────────

  async function handleUnknownIntent(
    originalMessage: string,
    entities: HardwareEntities,
    base: HandlerBase,
  ): Promise<HandlerResponse> {
    const scenarios = matchScenarios(originalMessage)
    if (scenarios.length > 0) {
      const topScenario = scenarios[0] as IntentScenario
      const products = aggregateProducts(scenarios)

      const crossSellProducts: string[] = []
      for (const product of products.slice(0, 3)) {
        const crossSell = matchCrossSell(product)
        if (crossSell.length > 0) {
          crossSellProducts.push(...(crossSell[0] as RecommendationResult).products)
        }
      }
      const uniqueCrossSell = [...new Set(crossSellProducts)].filter((p) => !products.includes(p)).slice(0, 5)

      const installTips: string[] = []
      for (const product of products.slice(0, 3)) {
        const tip = getInstallGuide(product)
        if (tip) {
          installTips.push(`${product}：${tip}`)
        }
      }

      const productList = products.slice(0, 8).map((p) => `• ${p}`).join("\n")
      const crossSellText = uniqueCrossSell.length > 0
        ? `\n\n💡 搭配推荐：\n${uniqueCrossSell.map((p) => `• ${p}`).join("\n")}`
        : ""
      const installText = installTips.length > 0
        ? `\n\n🔧 安装提示：\n${installTips.slice(0, 2).map((t) => `• ${t}`).join("\n")}`
        : ""
      const hintText = topScenario.hint ? `\n\n💡 ${topScenario.hint}` : ""

      return {
        ...base,
        intent: "scenario",
        message: `「${topScenario.name}」需要这些材料：\n${productList}${crossSellText}${installText}${hintText}\n\n需要查哪些有库存吗？`,
        suggestions: ["查库存", "批量报价", "还有其他场景吗？"],
      }
    }

    const knowledge = searchKnowledge(originalMessage)
    if (knowledge.length > 0) {
      const entry = knowledge[0] as KnowledgeEntry
      return {
        ...base,
        intent: "spec_explain",
        message: entry.answer,
        suggestions: entry.relatedProducts.length > 0
          ? [`看看${entry.relatedProducts[0]}的库存`]
          : [],
      }
    }

    const keyword = entities.productNames[0] || extractSearchKeyword(originalMessage, entities)

    if (keyword) {
      const canonical = getCanonical(keyword)
      const searchTerm = canonical || keyword

      const result = await mcpClient.neverSayNo(searchTerm)
      if (result.success && result.data && result.data.products.length > 0) {
        const crossSellResults = matchCrossSell(searchTerm)
        const crossSellText = crossSellResults.length > 0
          ? `\n\n💡 通常还需要：${(crossSellResults[0] as RecommendationResult).products.slice(0, 3).join("、")}`
          : ""

        return {
          ...base,
          intent: "product_search",
          message: `${result.data.message}\n${result.data.products.slice(0, 3).map((p) => `• ${p.name} ${p.spec} - ¥${p.sell_price}/${p.unit}`).join("\n")}${crossSellText}`,
          suggestions: result.data.note ? [result.data.note] : ["查库存", "查价格"],
        }
      }

      const altResults = matchAlternative(searchTerm)
      if (altResults.length > 0) {
        const topAlt = altResults[0] as RecommendationResult
        return {
          ...base,
          intent: "alternative",
          message: `没有找到"${keyword}"，为您推荐类似产品：\n${topAlt.products.map((p) => `• ${p}`).join("\n")}\n\n${topAlt.reason}`,
          suggestions: ["查库存", "批量报价"],
        }
      }
    }

    return {
      ...base,
      message: '抱歉，我没太明白您的意思。您可以问我：\n• 产品库存和价格\n• 批量报价和估价\n• 记账和对账\n• 产品位置\n• 安装指导\n• 搭配推荐\n• 规格解释\n• 使用场景推荐（如"装修水电"、"卫生间漏水"、"装灯"）',
      suggestions: ["试试：有没有4分弯头？", "装修水电需要什么？", "卫生间漏水怎么办？"],
    }
  }

  // ─── 返回处理器对象 ────────────────────────────────────────────────────────

  return {
    handleStockCheck,
    handlePriceQuery,
    handleProductSearch,
    handleLocationQuery,
    handleInstallGuide,
    handleCrossSell,
    handleAlternative,
    handleScenarioRecommendation,
    handleSpecExplain,
    handleBatchQuote,
    handleEstimatePrice,
    handleRecordSale,
    handleStockMovement,
    handleSalesSummary,
    handleMemoryStore,
    handleMemoryRecall,
    handleUnknownIntent,
    extractSearchKeyword,
    extractSpecFromMessage,
    getRelatedCategories,
  }
}

export { createIntentHandlers }
export type { IntentHandlers, HandlerResponse, HandlerBase }
