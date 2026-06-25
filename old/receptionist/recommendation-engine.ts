/**
 * 推荐规则引擎 - 逻辑层
 *
 * 包含推荐匹配函数、客户偏好学习、统计工具等逻辑。
 * 规则数据在 rules-data.ts 中。
 */

import {
  CROSS_SELL_RULES,
  ALTERNATIVE_RULES,
  SCENARIO_RULES,
  ALL_RECOMMENDATION_RULES,
} from "./rules-data"
import type {
  PurchaseRecord,
  CustomerProfile,
  RecommendationResult,
  RecommendationType,
  RecommendationRule,
} from "./rules-data"
// ─── 客户偏好学习 ─────────────────────────────────────────────────────────────

/** 客户偏好存储（内存实现，可替换为持久化） */
const customerProfiles = new Map<string, CustomerProfile>()

/** 购买历史记录 */
const purchaseHistory: PurchaseRecord[] = []

/**
 * 记录购买行为
 */
export function recordPurchase(record: PurchaseRecord): void {
  purchaseHistory.push(record)

  const profile = customerProfiles.get(record.customerId) ?? {
    customerId: record.customerId,
    purchaseFrequency: {},
    frequentProducts: [],
    preferredBrands: {},
    lastPurchaseAt: null,
    totalPurchases: 0,
  }

  // 更新购买频率
  const freq = { ...profile.purchaseFrequency }
  freq[record.productName] = (freq[record.productName] ?? 0) + 1

  // 更新品牌偏好
  const brands = { ...profile.preferredBrands }
  if (record.brand) {
    brands[record.brand] = (brands[record.brand] ?? 0) + 1
  }

  // 按频率排序生成常用商品
  const frequentProducts = Object.entries(freq)
    .sort(([, a], [, b]) => b - a)
    .map(([name]) => name)

  customerProfiles.set(record.customerId, {
    customerId: record.customerId,
    purchaseFrequency: freq,
    frequentProducts,
    preferredBrands: brands,
    lastPurchaseAt: record.purchasedAt,
    totalPurchases: profile.totalPurchases + 1,
  })
}

/**
 * 获取客户偏好画像
 */
export function getCustomerProfile(customerId: string): CustomerProfile | null {
  return customerProfiles.get(customerId) ?? null
}

/**
 * 获取个性化推荐（基于购买历史）
 *
 * @param customerId 客户ID
 * @param currentProduct 当前正在看的商品（可选）
 * @param limit 推荐数量上限
 */
export function getPersonalizedRecommendations(
  customerId: string,
  currentProduct?: string,
  limit = 5,
): readonly string[] {
  const profile = customerProfiles.get(customerId)
  if (!profile || profile.totalPurchases === 0) {
    return []
  }

  // 如果有当前商品，推荐搭配商品
  if (currentProduct) {
    const crossSell = matchCrossSell(currentProduct)
    const crossSellProducts = crossSell.flatMap((r) => r.products)

    // 过滤掉已经经常买的商品
    const frequentSet = new Set(profile.frequentProducts.slice(0, 10))
    const recommendations = crossSellProducts.filter((p) => !frequentSet.has(p))
    if (recommendations.length > 0) {
      return recommendations.slice(0, limit)
    }
  }

  // 否则推荐常用商品（排除最近买的）
  const recentProducts = purchaseHistory
    .filter((r) => r.customerId === customerId)
    .slice(-5)
    .map((r) => r.productName)

  return profile.frequentProducts
    .filter((p) => !recentProducts.includes(p))
    .slice(0, limit)
}

/**
 * 获取客户偏好品牌
 */
export function getPreferredBrands(customerId: string): Readonly<Record<string, number>> {
  return customerProfiles.get(customerId)?.preferredBrands ?? {}
}

/**
 * 清空客户偏好数据（用于测试）
 */
export function clearCustomerProfiles(): void {
  customerProfiles.clear()
  purchaseHistory.length = 0
}

// ─── 匹配函数 ─────────────────────────────────────────────────────────────────

/**
 * 匹配搭配推荐
 *
 * @param productName 商品名称
 * @param spec 规格（可选）
 * @returns 匹配的推荐结果列表（按优先级排序）
 */
export function matchCrossSell(productName: string, spec = ""): readonly RecommendationResult[] {
  const lower = productName.toLowerCase()
  const specLower = spec.toLowerCase()
  const results: RecommendationResult[] = []

  for (const rule of CROSS_SELL_RULES) {
    const triggerLower = rule.triggerProduct.toLowerCase()

    // 名称匹配（精确匹配权重更高）
    const exactMatch = lower === triggerLower
    const nameMatch = exactMatch || lower.includes(triggerLower) || triggerLower.includes(lower)

    // 关键词匹配（如果有）
    const keywordMatch = rule.keywords?.some(
      (kw) => lower.includes(kw.toLowerCase()) || specLower.includes(kw.toLowerCase()),
    ) ?? false

    if (nameMatch || keywordMatch) {
      // 加权置信度：精确匹配 > 包含匹配 > 关键词匹配
      let confidence = 0.5
      if (exactMatch) confidence = 0.95
      else if (nameMatch && lower.includes(triggerLower)) confidence = 0.9
      else if (nameMatch) confidence = 0.8
      else if (keywordMatch) confidence = 0.7

      // 优先级加成（高优先级规则置信度微调）
      confidence = Math.min(1, confidence + (rule.priority - 5) * 0.02)

      results.push({
        products: [...rule.recommendedProducts],
        reason: rule.reason ?? `搭配${rule.triggerProduct}`,
        ruleId: rule.id,
        confidence: Math.round(confidence * 100) / 100,
      })
    }
  }

  // 按置信度+优先级排序
  return results.sort((a, b) => {
    const ruleA = CROSS_SELL_RULES.find((r) => r.id === a.ruleId)
    const ruleB = CROSS_SELL_RULES.find((r) => r.id === b.ruleId)
    const scoreA = a.confidence * 10 + (ruleA?.priority ?? 0)
    const scoreB = b.confidence * 10 + (ruleB?.priority ?? 0)
    return scoreB - scoreA
  })
}

/**
 * 匹配替代品推荐
 *
 * @param productName 商品名称
 * @param spec 规格（可选）
 * @param brand 品牌（可选）
 * @returns 匹配的推荐结果列表（按优先级排序）
 */
export function matchAlternative(
  productName: string,
  spec = "",
  brand = "",
): readonly RecommendationResult[] {
  const lower = productName.toLowerCase()
  const specLower = spec.toLowerCase()
  const brandLower = brand.toLowerCase()
  const results: RecommendationResult[] = []

  for (const rule of ALTERNATIVE_RULES) {
    const triggerLower = rule.triggerProduct.toLowerCase()

    // 名称匹配
    const nameMatch =
      lower.includes(triggerLower) ||
      triggerLower.includes(lower)

    // 品牌匹配（如果有指定品牌）
    const brandMatch = !rule.triggerBrand || !brandLower ||
      rule.triggerBrand.toLowerCase().includes(brandLower) ||
      brandLower.includes(rule.triggerBrand.toLowerCase())

    // 关键词匹配（如果有）
    const keywordMatch = rule.keywords?.some(
      (kw) => lower.includes(kw.toLowerCase()) || specLower.includes(kw.toLowerCase()),
    ) ?? false

    if (nameMatch && brandMatch && (keywordMatch || !rule.keywords?.length)) {
      results.push({
        products: [...rule.recommendedProducts],
        reason: rule.reason ?? `替代${rule.triggerProduct}`,
        ruleId: rule.id,
        confidence: nameMatch && brandMatch ? 0.9 : 0.7,
      })
    }
  }

  // 按优先级排序
  return results.sort((a, b) => {
    const ruleA = ALTERNATIVE_RULES.find((r) => r.id === a.ruleId)
    const ruleB = ALTERNATIVE_RULES.find((r) => r.id === b.ruleId)
    return (ruleB?.priority ?? 0) - (ruleA?.priority ?? 0)
  })
}

/**
 * 匹配场景推荐
 *
 * @param message 用户消息（用于关键词匹配）
 * @returns 匹配的推荐结果列表（按优先级排序）
 */
export function matchScenario(message: string): readonly RecommendationResult[] {
  const lower = message.toLowerCase()
  const results: RecommendationResult[] = []

  for (const rule of SCENARIO_RULES) {
    const triggerLower = rule.triggerProduct.toLowerCase()

    // 触发词匹配
    const triggerMatch = lower.includes(triggerLower)

    // 关键词匹配
    const keywordMatch = rule.keywords?.some(
      (kw) => lower.includes(kw.toLowerCase()),
    ) ?? false

    if (triggerMatch || keywordMatch) {
      results.push({
        products: [...rule.recommendedProducts],
        reason: rule.reason ?? `${rule.scenarioCategory}场景推荐`,
        ruleId: rule.id,
        confidence: triggerMatch ? 0.9 : 0.8,
      })
    }
  }

  // 按优先级排序
  return results.sort((a, b) => {
    const ruleA = SCENARIO_RULES.find((r) => r.id === a.ruleId)
    const ruleB = SCENARIO_RULES.find((r) => r.id === b.ruleId)
    return (ruleB?.priority ?? 0) - (ruleA?.priority ?? 0)
  })
}

/**
 * 综合推荐（融合多种推荐类型）
 *
 * @param productName 商品名称
 * @param spec 规格
 * @param brand 品牌
 * @param message 用户消息
 * @param customerId 客户ID（可选）
 * @returns 综合推荐结果
 */
export function getComprehensiveRecommendations(
  productName: string,
  spec = "",
  brand = "",
  message = "",
  customerId?: string,
): {
  crossSell: readonly RecommendationResult[]
  alternatives: readonly RecommendationResult[]
  scenarios: readonly RecommendationResult[]
  personalized: readonly string[]
} {
  const crossSell = matchCrossSell(productName, spec)
  const alternatives = matchAlternative(productName, spec, brand)
  const scenarios = matchScenario(message)
  const personalized = customerId
    ? getPersonalizedRecommendations(customerId, productName)
    : []

  return { crossSell, alternatives, scenarios, personalized }
}

// ─── 统计工具 ─────────────────────────────────────────────────────────────────

/**
 * 获取规则统计信息
 */
export function getRuleStats(): {
  total: number
  crossSell: number
  alternative: number
  scenario: number
} {
  return {
    total: ALL_RECOMMENDATION_RULES.length,
    crossSell: CROSS_SELL_RULES.length,
    alternative: ALTERNATIVE_RULES.length,
    scenario: SCENARIO_RULES.length,
  }
}

/**
 * 按类型获取规则
 */
export function getRulesByType(type: RecommendationType): readonly RecommendationRule[] {
  return ALL_RECOMMENDATION_RULES.filter((r) => r.type === type)
}

/**
 * 按ID获取规则
 */
export function getRuleById(id: string): RecommendationRule | undefined {
  return ALL_RECOMMENDATION_RULES.find((r) => r.id === id)
}
