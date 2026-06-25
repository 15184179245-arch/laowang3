/**
 * 推荐规则引擎 - Barrel 文件
 *
 * 重新导出 rules-data.ts（纯数据+类型）和 recommendation-engine.ts（逻辑函数）。
 * 保持向后兼容：所有原有 import 路径仍有效。
 */

// ── 数据导出 ─────────────────────────────────────────────────
export {
  CROSS_SELL_RULES,
  ALTERNATIVE_RULES,
  SCENARIO_RULES,
  ALL_RECOMMENDATION_RULES,
} from "./rules-data"
export type {
  RecommendationType,
  AlternativeType,
  RecommendationRule,
  PurchaseRecord,
  CustomerProfile,
  RecommendationResult,
} from "./rules-data"

// ── 逻辑导出 ─────────────────────────────────────────────────
export {
  recordPurchase,
  getCustomerProfile,
  getPersonalizedRecommendations,
  getPreferredBrands,
  clearCustomerProfiles,
  matchCrossSell,
  matchAlternative,
  matchScenario,
  getComprehensiveRecommendations,
  getRuleStats,
  getRulesByType,
  getRuleById,
} from "./recommendation-engine"
