/**
 * 五金店知识库 - 老王3.0
 *
 * 包含200+条知识，覆盖：
 * - 规格解释（DN/fen/square/M系列）
 * - 安装指导（详细步骤、工具、注意事项）
 * - 使用场景（应用场景、推荐用途）
 * - 常见问题（故障排除、维修方案）
 */
export type KnowledgeCategory = 'spec' | 'install' | 'scenario' | 'faq';
export interface KnowledgeEntry {
    id: string;
    category: KnowledgeCategory;
    keyword: string;
    question: string;
    answer: string;
    relatedProducts: string[];
}
export declare const KNOWLEDGE_BASE: KnowledgeEntry[];
/**
 * 按ID查找知识条目
 */
export declare function getKnowledgeById(id: string): KnowledgeEntry | undefined;
/**
 * 按类别查找知识条目
 */
export declare function getKnowledgeByCategory(category: KnowledgeCategory): KnowledgeEntry[];
/**
 * 按关键词查找知识条目（精确匹配）
 */
export declare function getKnowledgeByKeyword(keyword: string): KnowledgeEntry[];
/**
 * 智能搜索知识条目（支持模糊匹配）
 */
export declare function searchKnowledge(query: string): KnowledgeEntry[];
/**
 * 获取知识库统计信息
 */
export declare function getKnowledgeStats(): {
    total: number;
    byCategory: Record<KnowledgeCategory, number>;
};
/**
 * 根据产品名称查找相关知识
 */
export declare function getKnowledgeByProduct(productName: string): KnowledgeEntry[];
/**
 * 获取规格解释
 */
export declare function explainSpec(spec: string): string | null;
/**
 * 获取安装指导
 */
export declare function getInstallGuide(productName: string): string | null;
/**
 * 获取使用场景
 */
export declare function getUsageScenario(keyword: string): string | null;
/**
 * 获取常见问题解答
 */
export declare function getFAQ(question: string): string | null;
//# sourceMappingURL=knowledge-base.d.ts.map