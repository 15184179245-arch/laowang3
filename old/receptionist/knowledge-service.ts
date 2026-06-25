/**
 * 知识库查询服务 - 逻辑层
 *
 * 包含知识搜索、规格解释、安装指导等查询逻辑。
 * 知识数据在 knowledge-data.ts 中。
 */

import { KNOWLEDGE_BASE } from "./knowledge-data"
import type { KnowledgeEntry, KnowledgeCategory } from "./knowledge-data"
// ─── 辅助索引 ────────────────────────────────────────────────────────────────────

/** 按ID索引，O(1)查找 */
const KNOWLEDGE_BY_ID = new Map<string, KnowledgeEntry>()
for (const entry of KNOWLEDGE_BASE) {
  KNOWLEDGE_BY_ID.set(entry.id, entry)
}

/** 按类别索引 */
const KNOWLEDGE_BY_CATEGORY = new Map<KnowledgeCategory, KnowledgeEntry[]>()
for (const entry of KNOWLEDGE_BASE) {
  const list = KNOWLEDGE_BY_CATEGORY.get(entry.category)
  if (list) {
    list.push(entry)
  } else {
    KNOWLEDGE_BY_CATEGORY.set(entry.category, [entry])
  }
}

/** 按关键词索引（支持模糊匹配） */
const KNOWLEDGE_BY_KEYWORD = new Map<string, KnowledgeEntry[]>()
for (const entry of KNOWLEDGE_BASE) {
  // 精确关键词
  const exactList = KNOWLEDGE_BY_KEYWORD.get(entry.keyword)
  if (exactList) {
    exactList.push(entry)
  } else {
    KNOWLEDGE_BY_KEYWORD.set(entry.keyword, [entry])
  }
}

// ─── 查询函数 ──────────────────────────────────────────────────────────────────

/**
 * 按ID查找知识条目
 */
export function getKnowledgeById(id: string): KnowledgeEntry | undefined {
  return KNOWLEDGE_BY_ID.get(id)
}

/**
 * 按类别查找知识条目
 */
export function getKnowledgeByCategory(category: KnowledgeCategory): KnowledgeEntry[] {
  return KNOWLEDGE_BY_CATEGORY.get(category) ?? []
}

/**
 * 按关键词查找知识条目（精确匹配）
 */
export function getKnowledgeByKeyword(keyword: string): KnowledgeEntry[] {
  return KNOWLEDGE_BY_KEYWORD.get(keyword) ?? []
}

/**
 * 智能搜索知识条目（支持模糊匹配）
 */
export function searchKnowledge(query: string): KnowledgeEntry[] {
  const results: KnowledgeEntry[] = []
  const lowerQuery = query.toLowerCase()

  for (const entry of KNOWLEDGE_BASE) {
    // 匹配关键词、问题、答案
    if (
      entry.keyword.toLowerCase().includes(lowerQuery) ||
      entry.question.includes(query) ||
      entry.answer.includes(query)
    ) {
      results.push(entry)
    }
  }

  return results
}

/**
 * 获取知识库统计信息
 */
export function getKnowledgeStats(): {
  total: number
  byCategory: Record<KnowledgeCategory, number>
} {
  const byCategory: Record<KnowledgeCategory, number> = {
    spec: 0,
    install: 0,
    scenario: 0,
    faq: 0,
  }

  for (const entry of KNOWLEDGE_BASE) {
    byCategory[entry.category]++
  }

  return {
    total: KNOWLEDGE_BASE.length,
    byCategory,
  }
}

/**
 * 根据产品名称查找相关知识
 */
export function getKnowledgeByProduct(productName: string): KnowledgeEntry[] {
  const results: KnowledgeEntry[] = []

  for (const entry of KNOWLEDGE_BASE) {
    if (entry.relatedProducts.includes(productName)) {
      results.push(entry)
    }
  }

  return results
}

/**
 * 获取规格解释
 */
export function explainSpec(spec: string): string | null {
  // 尝试精确匹配
  const exact = KNOWLEDGE_BY_KEYWORD.get(spec)
  if (exact && exact.length > 0) {
    const specEntry = exact.find(e => e.category === 'spec')
    if (specEntry) return specEntry.answer
  }

  // 模糊匹配
  for (const entry of KNOWLEDGE_BASE) {
    if (entry.category === 'spec' && entry.keyword.includes(spec)) {
      return entry.answer
    }
  }

  return null
}

/**
 * 获取安装指导
 */
export function getInstallGuide(productName: string): string | null {
  // 精确匹配
  const exact = KNOWLEDGE_BY_KEYWORD.get(productName)
  if (exact && exact.length > 0) {
    const installEntry = exact.find(e => e.category === 'install')
    if (installEntry) return installEntry.answer
  }

  // 模糊匹配
  for (const entry of KNOWLEDGE_BASE) {
    if (entry.category === 'install' && entry.keyword.includes(productName)) {
      return entry.answer
    }
  }

  return null
}

/**
 * 获取使用场景
 */
export function getUsageScenario(keyword: string): string | null {
  // 精确匹配
  const exact = KNOWLEDGE_BY_KEYWORD.get(keyword)
  if (exact && exact.length > 0) {
    const scenarioEntry = exact.find(e => e.category === 'scenario')
    if (scenarioEntry) return scenarioEntry.answer
  }

  // 模糊匹配
  for (const entry of KNOWLEDGE_BASE) {
    if (entry.category === 'scenario' && entry.keyword.includes(keyword)) {
      return entry.answer
    }
  }

  return null
}

/**
 * 获取常见问题解答
 */
export function getFAQ(question: string): string | null {
  // 从问题中提取关键词
  const keywords = ['漏水', '堵', '漏电', '跳闸', '没电', '不亮', '闪烁', '臭', '裂缝', '起皮', '发霉']

  for (const keyword of keywords) {
    if (question.includes(keyword)) {
      for (const entry of KNOWLEDGE_BASE) {
        if (entry.category === 'faq' && entry.keyword.includes(keyword)) {
          return entry.answer
        }
      }
    }
  }

  return null
}
