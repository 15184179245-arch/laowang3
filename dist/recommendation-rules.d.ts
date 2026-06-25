/**
 * 推荐规则引擎 - 五金店AI店员助手
 *
 * 三大推荐能力：
 * 1. 搭配推荐（cross_sell）：买A还需要什么B
 * 2. 替代品推荐（alternative）：换品牌/规格/档次
 * 3. 场景推荐（scenario）：根据使用场景推荐商品组合
 *
 * 附加能力：
 * - 客户偏好学习：记录购买历史，分析频率，推荐常用商品
 *
 * 用法：
 *   import { matchCrossSell, matchAlternative, matchScenario } from './recommendation-rules'
 *   const crossSell = matchCrossSell('水龙头')
 *   // → ['生料带', '角阀', '软管']
 */
/** 推荐规则类型 */
export type RecommendationType = "cross_sell" | "alternative" | "scenario";
/** 替代品类型 */
export type AlternativeType = "brand" | "spec" | "grade";
/** 推荐规则 */
export interface RecommendationRule {
    /** 唯一标识 */
    readonly id: string;
    /** 推荐类型 */
    readonly type: RecommendationType;
    /** 触发商品名称（支持部分匹配） */
    readonly triggerProduct: string;
    /** 推荐商品列表 */
    readonly recommendedProducts: readonly string[];
    /** 优先级（1-10，越高越优先） */
    readonly priority: number;
    /** 可选：触发关键词（额外匹配条件） */
    readonly keywords?: readonly string[];
    /** 可选：推荐理由 */
    readonly reason?: string;
    /** 可选：替代品类型（仅alternative类型使用） */
    readonly alternativeType?: AlternativeType;
    /** 可选：触发品牌（仅alternative类型使用） */
    readonly triggerBrand?: string;
    /** 可选：场景类别（仅scenario类型使用） */
    readonly scenarioCategory?: string;
}
/** 购买记录 */
export interface PurchaseRecord {
    /** 客户ID */
    readonly customerId: string;
    /** 商品名称 */
    readonly productName: string;
    /** 购买时间（ISO字符串） */
    readonly purchasedAt: string;
    /** 购买数量 */
    readonly quantity: number;
    /** 规格 */
    readonly spec?: string;
    /** 品牌 */
    readonly brand?: string;
}
/** 客户偏好画像 */
export interface CustomerProfile {
    /** 客户ID */
    readonly customerId: string;
    /** 购买频率统计（商品名 → 次数） */
    readonly purchaseFrequency: Readonly<Record<string, number>>;
    /** 常买商品（按频率排序） */
    readonly frequentProducts: readonly string[];
    /** 偏好品牌（品牌 → 次数） */
    readonly preferredBrands: Readonly<Record<string, number>>;
    /** 最近购买时间 */
    readonly lastPurchaseAt: string | null;
    /** 总购买次数 */
    readonly totalPurchases: number;
}
/** 推荐结果 */
export interface RecommendationResult {
    /** 推荐商品列表 */
    readonly products: readonly string[];
    /** 推荐理由 */
    readonly reason: string;
    /** 推荐来源规则ID */
    readonly ruleId: string;
    /** 置信度（0-1） */
    readonly confidence: number;
}
export declare const CROSS_SELL_RULES: readonly RecommendationRule[];
export declare const ALTERNATIVE_RULES: readonly RecommendationRule[];
export declare const SCENARIO_RULES: readonly RecommendationRule[];
export declare const ALL_RECOMMENDATION_RULES: readonly RecommendationRule[];
/**
 * 记录购买行为
 */
export declare function recordPurchase(record: PurchaseRecord): void;
/**
 * 获取客户偏好画像
 */
export declare function getCustomerProfile(customerId: string): CustomerProfile | null;
/**
 * 获取个性化推荐（基于购买历史）
 *
 * @param customerId 客户ID
 * @param currentProduct 当前正在看的商品（可选）
 * @param limit 推荐数量上限
 */
export declare function getPersonalizedRecommendations(customerId: string, currentProduct?: string, limit?: number): readonly string[];
/**
 * 获取客户偏好品牌
 */
export declare function getPreferredBrands(customerId: string): Readonly<Record<string, number>>;
/**
 * 清空客户偏好数据（用于测试）
 */
export declare function clearCustomerProfiles(): void;
/**
 * 匹配搭配推荐
 *
 * @param productName 商品名称
 * @param spec 规格（可选）
 * @returns 匹配的推荐结果列表（按优先级排序）
 */
export declare function matchCrossSell(productName: string, spec?: string): readonly RecommendationResult[];
/**
 * 匹配替代品推荐
 *
 * @param productName 商品名称
 * @param spec 规格（可选）
 * @param brand 品牌（可选）
 * @returns 匹配的推荐结果列表（按优先级排序）
 */
export declare function matchAlternative(productName: string, spec?: string, brand?: string): readonly RecommendationResult[];
/**
 * 匹配场景推荐
 *
 * @param message 用户消息（用于关键词匹配）
 * @returns 匹配的推荐结果列表（按优先级排序）
 */
export declare function matchScenario(message: string): readonly RecommendationResult[];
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
export declare function getComprehensiveRecommendations(productName: string, spec?: string, brand?: string, message?: string, customerId?: string): {
    crossSell: readonly RecommendationResult[];
    alternatives: readonly RecommendationResult[];
    scenarios: readonly RecommendationResult[];
    personalized: readonly string[];
};
/**
 * 获取规则统计信息
 */
export declare function getRuleStats(): {
    total: number;
    crossSell: number;
    alternative: number;
    scenario: number;
};
/**
 * 按类型获取规则
 */
export declare function getRulesByType(type: RecommendationType): readonly RecommendationRule[];
/**
 * 按ID获取规则
 */
export declare function getRuleById(id: string): RecommendationRule | undefined;
//# sourceMappingURL=recommendation-rules.d.ts.map