/**
 * 搜索纠错模块 - 五金店场景
 *
 * 功能：
 * 1. 常见错别字纠正（100+组）：水笼头→水龙头、伐门→阀门
 * 2. 同音字替换（50+组）：代/带→料带、伐/阀→阀门
 * 3. 拼音错误纠正（30+组）：shuilongtou→水龙头
 * 4. 编辑距离（Levenshtein）模糊匹配
 *
 * 集成方式：在搜索前执行纠错，返回纠正后的关键词供搜索使用
 */
/** 纠错结果 */
export interface CorrectionResult {
    /** 原始输入 */
    readonly original: string;
    /** 纠正后的关键词（可能与原始相同） */
    readonly corrected: string;
    /** 是否发生了纠正 */
    readonly wasCorrected: boolean;
    /** 纠错来源 */
    readonly source: "typo" | "homophone" | "pinyin" | "levenshtein" | "none";
    /** 置信度 0-1 */
    readonly confidence: number;
    /** 纠错提示信息（用于告知用户） */
    readonly hint: string | null;
}
/**
 * 计算两个字符串的Levenshtein编辑距离
 * 时间复杂度：O(m*n)，空间复杂度：O(min(m,n))
 */
export declare function levenshteinDistance(a: string, b: string): number;
/**
 * 计算相似度（0-1，1表示完全相同）
 */
export declare function similarity(a: string, b: string): number;
/**
 * 对用户输入执行多级纠错
 *
 * 纠错优先级：
 * 1. 错别字纠正（精确匹配，最快）
 * 2. 同音字替换（上下文感知）
 * 3. 拼音纠错（纯拼音输入）
 * 4. Levenshtein模糊匹配（最慢，兜底）
 *
 * @param input 用户输入的搜索关键词
 * @param knownNames 已知商品名称列表（用于模糊匹配）
 * @returns 纠错结果
 */
export declare function correctSearchQuery(input: string, knownNames?: readonly string[]): CorrectionResult;
/**
 * 批量纠错（用于多个关键词）
 */
export declare function correctSearchQueries(inputs: readonly string[], knownNames?: readonly string[]): readonly CorrectionResult[];
/**
 * 快速检查：是否为已知错别字
 */
export declare function isKnownTypo(text: string): boolean;
/**
 * 快速检查：是否为已知拼音
 */
export declare function isKnownPinyin(text: string): boolean;
/**
 * 获取错别字的正确写法（如已知）
 */
export declare function getTypoCorrection(text: string): string | null;
/**
 * 获取拼音对应的中文（如已知）
 */
export declare function getPinyinMapping(pinyin: string): string | null;
/**
 * 统计纠错库大小
 */
export declare function getCorrectionStats(): {
    readonly typoCount: number;
    readonly homophoneCount: number;
    readonly pinyinCount: number;
    readonly total: number;
};
//# sourceMappingURL=search-correction.d.ts.map