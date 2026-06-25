/**
 * 意图场景映射 - 五金店AI店员助手
 *
 * 将用户自然语言描述映射到具体五金场景，每个场景关联相关商品。
 * 覆盖装修、维修、安装、紧急情况、购买等5大类50+场景。
 *
 * 用法：
 *   import { matchScenarios, INTENT_SCENARIOS } from './intent-map'
 *   const matched = matchScenarios('装修水电需要什么')
 *   // → 返回匹配的场景列表，含推荐商品
 */
/** 场景类别 */
export type ScenarioCategory = "装修" | "维修" | "安装" | "紧急" | "购买";
/** 单个意图场景 */
export interface IntentScenario {
    /** 唯一标识 */
    id: string;
    /** 场景中文名 */
    name: string;
    /** 触发关键词（任一匹配即命中） */
    keywords: string[];
    /** 推荐商品列表 */
    products: string[];
    /** 场景类别 */
    category: ScenarioCategory;
    /** 优先级（1-10，越高越优先） */
    priority: number;
    /** 可选：场景描述 / 提示语 */
    hint?: string;
}
export declare const INTENT_SCENARIOS: readonly IntentScenario[];
/**
 * 根据用户消息匹配场景（可匹配多个）
 *
 * 匹配逻辑：消息中包含场景 keywords 中的任一关键词即命中。
 * 结果按 priority 降序排列。
 */
export declare function matchScenarios(message: string): IntentScenario[];
/**
 * 按类别获取所有场景
 */
export declare function getScenariosByCategory(category: ScenarioCategory): IntentScenario[];
/**
 * 按 ID 精确获取场景
 */
export declare function getScenarioById(id: string): IntentScenario | undefined;
/**
 * 从匹配的场景中汇总推荐商品（去重，按出现频次排序）
 */
export declare function aggregateProducts(scenarios: IntentScenario[]): string[];
/**
 * 获取所有类别
 */
export declare function getAllCategories(): ScenarioCategory[];
/**
 * 获取场景统计信息
 */
export declare function getScenarioStats(): {
    total: number;
    byCategory: Record<ScenarioCategory, number>;
};
//# sourceMappingURL=intent-map.d.ts.map