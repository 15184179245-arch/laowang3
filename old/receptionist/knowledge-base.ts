/**
 * 知识库 - Barrel 文件
 *
 * 重新导出 knowledge-data.ts（纯数据+类型）和 knowledge-service.ts（查询逻辑）。
 * 保持向后兼容：所有原有 import 路径仍有效。
 */

// ── 数据导出 ─────────────────────────────────────────────────
export { KNOWLEDGE_BASE } from "./knowledge-data"
export type { KnowledgeCategory, KnowledgeEntry } from "./knowledge-data"

// ── 逻辑导出 ─────────────────────────────────────────────────
export {
  getKnowledgeById,
  getKnowledgeByCategory,
  getKnowledgeByKeyword,
  searchKnowledge,
  getKnowledgeStats,
  getKnowledgeByProduct,
  explainSpec,
  getInstallGuide,
  getUsageScenario,
  getFAQ,
} from "./knowledge-service"
