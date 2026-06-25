/**
 * 意图场景映射 - Barrel 文件
 *
 * 重新导出 scenario-data.ts（纯数据+类型）和 scenario-matcher.ts（匹配逻辑）。
 * 保持向后兼容：所有原有 import 路径仍有效。
 */

// ── 数据导出 ─────────────────────────────────────────────────
export { INTENT_SCENARIOS } from "./scenario-data"
export type { IntentScenario, ScenarioCategory } from "./scenario-data"

// ── 意图系统（从统一 intent-system.ts 导出）───────────────
export type { Intent } from "./intent-system"

// ── 逻辑导出 ─────────────────────────────────────────────────
export {
  matchScenarios,
  getScenariosByCategory,
  getScenarioById,
  aggregateProducts,
  getAllCategories,
  getScenarioStats,
} from "./scenario-matcher"
