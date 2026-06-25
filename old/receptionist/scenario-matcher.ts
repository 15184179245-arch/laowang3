/**
 * 意图场景匹配引擎 - 逻辑层
 *
 * 包含场景匹配、商品汇总、统计等逻辑。
 * 场景数据在 scenario-data.ts 中。
 */

import { INTENT_SCENARIOS } from "./scenario-data"
import type { IntentScenario, ScenarioCategory } from "./scenario-data"
export function matchScenarios(message: string): IntentScenario[] {
  const lower = message.toLowerCase()
  const matched: IntentScenario[] = []

  for (const scenario of INTENT_SCENARIOS) {
    for (const kw of scenario.keywords) {
      if (lower.includes(kw.toLowerCase())) {
        matched.push(scenario)
        break // 一个场景只匹配一次
      }
    }
  }

  // 按优先级降序
  return matched.sort((a, b) => b.priority - a.priority)
}

/**
 * 按类别获取所有场景
 */
export function getScenariosByCategory(category: ScenarioCategory): IntentScenario[] {
  return INTENT_SCENARIOS.filter((s) => s.category === category)
}

/**
 * 按 ID 精确获取场景
 */
export function getScenarioById(id: string): IntentScenario | undefined {
  return INTENT_SCENARIOS.find((s) => s.id === id)
}

/**
 * 从匹配的场景中汇总推荐商品（去重，按出现频次排序）
 */
export function aggregateProducts(scenarios: IntentScenario[]): string[] {
  const freq = new Map<string, number>()
  for (const s of scenarios) {
    for (const p of s.products) {
      freq.set(p, (freq.get(p) || 0) + 1)
    }
  }
  return [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name)
}

/**
 * 获取所有类别
 */
export function getAllCategories(): ScenarioCategory[] {
  return [...new Set(INTENT_SCENARIOS.map((s) => s.category))]
}

/**
 * 获取场景统计信息
 */
export function getScenarioStats(): {
  total: number
  byCategory: Record<ScenarioCategory, number>
} {
  const byCategory: Record<ScenarioCategory, number> = {
    "装修": 0,
    "维修": 0,
    "安装": 0,
    "紧急": 0,
    "购买": 0,
  }
  for (const s of INTENT_SCENARIOS) {
    byCategory[s.category]++
  }
  return { total: INTENT_SCENARIOS.length, byCategory }
}
