/**
 * 用户输入预处理模块 - 五金店场景
 *
 * 功能：
 * 1. 输入清理和规范化
 * 2. 语言检测
 * 3. 分词（含五金词汇）
 * 4. 五金店实体提取（产品名、规格、品牌、数量）
 */

import { z } from "zod"
import { createContextLogger } from "./logger"
import { HARDWARE_PRODUCT_NAMES, HARDWARE_SPEC_PATTERNS, HARDWARE_BRANDS, QUANTITY_PATTERN, HARDWARE_VOCABULARY, type HardwareEntities } from "./entities"
export { HARDWARE_PRODUCT_NAMES, HARDWARE_SPEC_PATTERNS, HARDWARE_BRANDS, QUANTITY_PATTERN, type HardwareEntities } from "./entities"

// ─── 配置 ──────────────────────────────────────────────────────────────────────

const InputProcessorConfigSchema = z.object({
  maxInputLength: z.number().positive().default(10000),
  language: z.enum(["zh", "en", "auto"]).default("auto"),
})

type InputProcessorConfig = z.infer<typeof InputProcessorConfigSchema>

export interface ProcessedInput {
  original: string
  cleaned: string
  language: "zh" | "en"
  tokens: string[]
  entities: HardwareEntities
}

// ─── 处理器 ─────────────────────────────────────────────────────────────────────

export class InputProcessor {
  private config: InputProcessorConfig
  private readonly logger

  constructor(config: Partial<InputProcessorConfig> = {}) {
    this.config = InputProcessorConfigSchema.parse(config)
    this.logger = createContextLogger({ agentName: "input-processor" })
  }

  /**
   * 处理用户输入 - 主入口
   */
  processInput(rawInput: string): ProcessedInput {
    const cleaned = this.cleanInput(rawInput)
    const language = this.detectLanguage(cleaned)
    const tokens = this.tokenize(cleaned, language)
    const entities = extractHardwareEntities(cleaned)

    this.logger.debug(
      { inputLength: rawInput.length, language, tokenCount: tokens.length, entityCount: entities.productNames.length },
      "输入处理完成",
    )

    return { original: rawInput, cleaned, language, tokens, entities }
  }

  // ─── 文本预处理 ──────────────────────────────────────────────────────────────

  /**
   * 清理输入文本
   */
  private cleanInput(input: string): string {
    let cleaned = input.trim()
    cleaned = cleaned.replace(/\s+/g, " ")
    if (cleaned.length > this.config.maxInputLength) {
      cleaned = `${cleaned.substring(0, this.config.maxInputLength)}...`
    }
    return cleaned
  }

  /**
   * 检测语言
   */
  private detectLanguage(text: string): "zh" | "en" {
    if (this.config.language !== "auto") {
      return this.config.language
    }
    const chineseChars = text.match(/[\u4e00-\u9fff]/g) || []
    return chineseChars.length / text.length > 0.3 ? "zh" : "en"
  }

  /**
   * 分词
   */
  private tokenize(text: string, language: "zh" | "en"): string[] {
    if (language === "zh") {
      return this.chineseTokenize(text)
    }
    return text.toLowerCase().split(/\s+/).filter((t) => t.length > 0)
  }

  /**
   * 中文分词 - 优先匹配五金词汇
   */
  private chineseTokenize(text: string): string[] {
    const tokens: string[] = []
    let remaining = text

    // 按长度降序匹配五金词汇（长词优先）
    const sortedVocab = [...HARDWARE_VOCABULARY].sort((a, b) => b.length - a.length)

    for (const word of sortedVocab) {
      const index = remaining.indexOf(word)
      if (index !== -1) {
        if (index > 0) {
          tokens.push(...remaining.substring(0, index).split("").filter((c) => c.trim()))
        }
        tokens.push(word)
        remaining = remaining.substring(index + word.length)
      }
    }

    if (remaining.length > 0) {
      tokens.push(...remaining.split("").filter((c) => c.trim()))
    }

    return tokens.filter((t) => t.length > 0)
  }
}

// ─── 实体提取（纯函数，可独立使用）──────────────────────────────────────────────

/**
 * 从文本中提取五金店实体
 */
export function extractHardwareEntities(text: string): HardwareEntities {
  const entities: HardwareEntities = {
    productNames: [],
    specs: [],
    brands: [],
    quantities: [],
  }

  // 提取产品名称
  for (const name of HARDWARE_PRODUCT_NAMES) {
    if (text.includes(name)) {
      entities.productNames.push(name)
    }
  }

  // 提取规格
  for (const pattern of HARDWARE_SPEC_PATTERNS) {
    const matches = text.match(pattern)
    if (matches) {
      entities.specs.push(...matches)
    }
  }

  // 提取品牌
  for (const brand of HARDWARE_BRANDS) {
    if (text.includes(brand)) {
      entities.brands.push(brand)
    }
  }

  // 提取数量
  const qtyMatches = text.matchAll(QUANTITY_PATTERN)
  for (const match of qtyMatches) {
    const value = parseFloat(match[1] ?? "0")
    const unit = match[2] ?? ""
    if (!Number.isNaN(value)) {
      entities.quantities.push({ value, unit })
    }
  }

  return entities
}

// ─── 工厂函数 ──────────────────────────────────────────────────────────────────

export function createInputProcessor(config?: Partial<InputProcessorConfig>): InputProcessor {
  return new InputProcessor(config)
}

export { InputProcessorConfigSchema }
export type { InputProcessorConfig }
