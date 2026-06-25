/**
 * 五金行业同义词库
 * 覆盖：阀门类、管件类、电气类、工具类、灯具类、建材类、口语化表达
 * 支持双向映射：canonical ↔ synonym
 */
export interface SynonymGroup {
    /** 标准名称（用于数据库查询） */
    canonical: string;
    /** 同义词列表（用户可能输入的变体） */
    synonyms: string[];
    /** 所属类别 */
    category: SynonymCategory;
}
export type SynonymCategory = "阀门类" | "管件类" | "电气类" | "工具类" | "灯具类" | "建材类" | "卫浴类" | "五金配件类" | "口语化";
export declare const SYNONYM_GROUPS: readonly SynonymGroup[];
/**
 * 同义词双向映射表
 * key: 任意一个同义词 → value: 该组所有相关词（含canonical）
 *
 * 示例：
 * - "阀门" → ["球阀", "角阀", "止回阀", ...]
 * - "球阀" → ["阀门", "角阀", "止回阀", ...]
 */
export declare const SYNONYM_MAP: Map<string, string[]>;
/**
 * 查询一个词的所有同义词
 * @param term 查询词
 * @returns 相关词列表（含canonical和所有synonyms），未找到返回空数组
 */
export declare function getSynonyms(term: string): string[];
/**
 * 查询一个词的canonical（标准名称）
 * @param term 查询词
 * @returns 标准名称，未找到返回原词
 */
export declare function getCanonical(term: string): string;
/**
 * 获取词所属的类别
 * @param term 查询词
 * @returns 类别名称，未找到返回null
 */
export declare function getCategory(term: string): SynonymCategory | null;
/**
 * 检查两个词是否是同义词（属于同一组）
 * @param term1 词1
 * @param term2 词2
 * @returns 是否同义
 */
export declare function areSynonyms(term1: string, term2: string): boolean;
/**
 * 搜索包含关键词的所有同义词组
 * @param keyword 关键词
 * @returns 匹配的同义词组列表
 */
export declare function searchSynonymGroups(keyword: string): SynonymGroup[];
/**
 * 统计同义词库大小
 */
export declare function getSynonymStats(): {
    totalGroups: number;
    totalTerms: number;
    categories: Record<string, number>;
};
//# sourceMappingURL=synonyms.d.ts.map