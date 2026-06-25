/**
 * 用户输入预处理模块 - 五金店场景
 *
 * 功能：
 * 1. 输入清理和规范化
 * 2. 语言检测
 * 3. 分词（含五金词汇）
 * 4. 五金店实体提取（产品名、规格、品牌、数量）
 */
import { z } from "zod";
import { createContextLogger } from "./logger";
// ─── 配置 ──────────────────────────────────────────────────────────────────────
const InputProcessorConfigSchema = z.object({
    maxInputLength: z.number().positive().default(10000),
    language: z.enum(["zh", "en", "auto"]).default("auto"),
});
// ─── 五金店实体模式 ─────────────────────────────────────────────────────────────
/** 常见五金产品名称 */
export const HARDWARE_PRODUCT_NAMES = [
    // 管件
    "螺丝", "螺栓", "螺母", "垫圈", "膨胀螺丝", "自攻螺丝",
    "弯头", "三通", "管箍", "阀门", "水龙头", "花洒",
    "PVC管", "PPR管", "镀锌管", "不锈钢管",
    "角阀", "球阀", "止回阀", "减压阀",
    "地漏", "下水管", "存水弯",
    // 电气
    "电线", "电缆", "开关", "插座", "断路器", "漏电保护器",
    "灯泡", "灯管", "LED灯", "射灯", "筒灯",
    // 工具
    "扳手", "钳子", "螺丝刀", "电钻", "切割机",
    // 辅料
    "生料带", "玻璃胶", "AB胶", "万能胶",
    "油漆", "乳胶漆", "腻子粉", "砂纸",
    // 仪表
    "水表", "电表", "气表",
    // 门窗
    "门锁", "合页", "门吸", "拉手",
];
/** 常见规格模式 */
export const HARDWARE_SPEC_PATTERNS = [
    /DN\d+/gi, // DN15, DN20, DN25
    /\d+分/g, // 4分, 6分
    /\d+寸/g, // 1寸, 2寸
    /M\d+(?:x\d+)?/gi, // M8, M10, M8x30
    /\d+(?:\.\d+)?平方/g, // 2.5平方, 4平方
    /\d+(?:\.\d+)?mm/gi, // 20mm, 25mm
    /\d+(?:\.\d+)?米/g, // 3米, 5米
    /\d+(?:\.\d+)?升/g, // 5升, 18升
];
/** 常见五金品牌 */
export const HARDWARE_BRANDS = [
    "德力西", "公牛", "正泰", "施耐德", "西门子", "ABB",
    "联塑", "日丰", "伟星", "公元",
    "九牧", "箭牌", "TOTO", "科勒",
    "多乐士", "立邦", "三棵树",
    "博世", "牧田", "东成", "大有",
];
/** 数量模式：数字 + 单位 */
export const QUANTITY_PATTERN = /(\d+(?:\.\d+)?)\s*(个|根|米|卷|包|箱|块|把|套|件|条|片|支|瓶|桶|升|斤|公斤)/g;
/** 五金店常见词汇（用于分词） */
const HARDWARE_VOCABULARY = [
    ...HARDWARE_PRODUCT_NAMES,
    "库存", "价格", "多少钱", "位置", "货架",
    "安装", "怎么装", "搭配", "配套", "替代",
    "报价", "批量", "便宜", "优惠",
];
// ─── 处理器 ─────────────────────────────────────────────────────────────────────
export class InputProcessor {
    config;
    logger;
    constructor(config = {}) {
        this.config = InputProcessorConfigSchema.parse(config);
        this.logger = createContextLogger({ agentName: "input-processor" });
    }
    /**
     * 处理用户输入 - 主入口
     */
    processInput(rawInput) {
        const cleaned = this.cleanInput(rawInput);
        const language = this.detectLanguage(cleaned);
        const tokens = this.tokenize(cleaned, language);
        const entities = extractHardwareEntities(cleaned);
        this.logger.debug({ inputLength: rawInput.length, language, tokenCount: tokens.length, entityCount: entities.productNames.length }, "输入处理完成");
        return { original: rawInput, cleaned, language, tokens, entities };
    }
    // ─── 文本预处理 ──────────────────────────────────────────────────────────────
    /**
     * 清理输入文本
     */
    cleanInput(input) {
        let cleaned = input.trim();
        cleaned = cleaned.replace(/\s+/g, " ");
        if (cleaned.length > this.config.maxInputLength) {
            cleaned = cleaned.substring(0, this.config.maxInputLength) + "...";
        }
        return cleaned;
    }
    /**
     * 检测语言
     */
    detectLanguage(text) {
        if (this.config.language !== "auto") {
            return this.config.language;
        }
        const chineseChars = text.match(/[\u4e00-\u9fff]/g) || [];
        return chineseChars.length / text.length > 0.3 ? "zh" : "en";
    }
    /**
     * 分词
     */
    tokenize(text, language) {
        if (language === "zh") {
            return this.chineseTokenize(text);
        }
        return text.toLowerCase().split(/\s+/).filter((t) => t.length > 0);
    }
    /**
     * 中文分词 - 优先匹配五金词汇
     */
    chineseTokenize(text) {
        const tokens = [];
        let remaining = text;
        // 按长度降序匹配五金词汇（长词优先）
        const sortedVocab = [...HARDWARE_VOCABULARY].sort((a, b) => b.length - a.length);
        for (const word of sortedVocab) {
            const index = remaining.indexOf(word);
            if (index !== -1) {
                if (index > 0) {
                    tokens.push(...remaining.substring(0, index).split("").filter((c) => c.trim()));
                }
                tokens.push(word);
                remaining = remaining.substring(index + word.length);
            }
        }
        if (remaining.length > 0) {
            tokens.push(...remaining.split("").filter((c) => c.trim()));
        }
        return tokens.filter((t) => t.length > 0);
    }
}
// ─── 实体提取（纯函数，可独立使用）──────────────────────────────────────────────
/**
 * 从文本中提取五金店实体
 */
export function extractHardwareEntities(text) {
    const entities = {
        productNames: [],
        specs: [],
        brands: [],
        quantities: [],
    };
    // 提取产品名称
    for (const name of HARDWARE_PRODUCT_NAMES) {
        if (text.includes(name)) {
            entities.productNames.push(name);
        }
    }
    // 提取规格
    for (const pattern of HARDWARE_SPEC_PATTERNS) {
        const matches = text.match(pattern);
        if (matches) {
            entities.specs.push(...matches);
        }
    }
    // 提取品牌
    for (const brand of HARDWARE_BRANDS) {
        if (text.includes(brand)) {
            entities.brands.push(brand);
        }
    }
    // 提取数量
    const qtyMatches = text.matchAll(QUANTITY_PATTERN);
    for (const match of qtyMatches) {
        const value = parseFloat(match[1]);
        const unit = match[2];
        if (!isNaN(value)) {
            entities.quantities.push({ value, unit });
        }
    }
    return entities;
}
// ─── 工厂函数 ──────────────────────────────────────────────────────────────────
export function createInputProcessor(config) {
    return new InputProcessor(config);
}
export { InputProcessorConfigSchema };
//# sourceMappingURL=input-processor.js.map