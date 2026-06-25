/**
 * 图片描述 → 商品关键词映射规则
 *
 * 处理MiMo多模态模型输出的图片描述，提取可搜索的商品关键词。
 * 设计原则：宽进严出 — 先用规则提取候选词，再由搜索层过滤。
 */
/** 单条映射规则 */
export interface ImageRule {
    /** 匹配模式：正则或字面字符串 */
    pattern: RegExp | string;
    /** 提取的搜索关键词（按优先级排序） */
    keywords: string[];
    /** 商品类别标签 */
    category?: string;
    /** 置信度 0-1（用于排序） */
    confidence: number;
}
/** 提取结果 */
export interface ExtractedSearchTerms {
    /** 提取到的关键词列表 */
    keywords: string[];
    /** 匹配的规则 */
    matchedRules: ImageRule[];
    /** 最终用于搜索的关键词（去重、排序后） */
    searchTerms: string[];
}
export declare const ALL_IMAGE_RULES: ImageRule[];
/**
 * 从MiMo图片描述中提取搜索关键词
 *
 * 策略：
 * 1. 先用所有规则匹配，收集候选关键词
 * 2. 如果规则匹配成功，返回高置信度关键词
 * 3. 如果规则匹配失败，回退到分词提取
 *
 * @param description MiMo输出的图片描述
 * @returns 提取的搜索关键词
 */
export declare function extractSearchKeywords(description: string): ExtractedSearchTerms;
/**
 * 批量提取多个描述的关键词
 *
 * @param descriptions 图片描述数组
 * @returns 每个描述对应的关键词
 */
export declare function batchExtractKeywords(descriptions: string[]): ExtractedSearchTerms[];
/**
 * 获取规则统计信息
 */
export declare function getRuleStats(): {
    totalRules: number;
    byCategory: Record<string, number>;
    byDimension: Record<string, number>;
};
//# sourceMappingURL=image-search-rules.d.ts.map