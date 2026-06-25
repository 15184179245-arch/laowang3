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
declare const InputProcessorConfigSchema: z.ZodObject<{
    maxInputLength: z.ZodDefault<z.ZodNumber>;
    language: z.ZodDefault<z.ZodEnum<["zh", "en", "auto"]>>;
}, "strip", z.ZodTypeAny, {
    maxInputLength: number;
    language: "zh" | "en" | "auto";
}, {
    maxInputLength?: number | undefined;
    language?: "zh" | "en" | "auto" | undefined;
}>;
type InputProcessorConfig = z.infer<typeof InputProcessorConfigSchema>;
/** 常见五金产品名称 */
export declare const HARDWARE_PRODUCT_NAMES: readonly ["螺丝", "螺栓", "螺母", "垫圈", "膨胀螺丝", "自攻螺丝", "弯头", "三通", "管箍", "阀门", "水龙头", "花洒", "PVC管", "PPR管", "镀锌管", "不锈钢管", "角阀", "球阀", "止回阀", "减压阀", "地漏", "下水管", "存水弯", "电线", "电缆", "开关", "插座", "断路器", "漏电保护器", "灯泡", "灯管", "LED灯", "射灯", "筒灯", "扳手", "钳子", "螺丝刀", "电钻", "切割机", "生料带", "玻璃胶", "AB胶", "万能胶", "油漆", "乳胶漆", "腻子粉", "砂纸", "水表", "电表", "气表", "门锁", "合页", "门吸", "拉手"];
/** 常见规格模式 */
export declare const HARDWARE_SPEC_PATTERNS: readonly [RegExp, RegExp, RegExp, RegExp, RegExp, RegExp, RegExp, RegExp];
/** 常见五金品牌 */
export declare const HARDWARE_BRANDS: readonly ["德力西", "公牛", "正泰", "施耐德", "西门子", "ABB", "联塑", "日丰", "伟星", "公元", "九牧", "箭牌", "TOTO", "科勒", "多乐士", "立邦", "三棵树", "博世", "牧田", "东成", "大有"];
/** 数量模式：数字 + 单位 */
export declare const QUANTITY_PATTERN: RegExp;
export interface HardwareEntities {
    productNames: string[];
    specs: string[];
    brands: string[];
    quantities: Array<{
        value: number;
        unit: string;
    }>;
}
export interface ProcessedInput {
    original: string;
    cleaned: string;
    language: "zh" | "en";
    tokens: string[];
    entities: HardwareEntities;
}
export declare class InputProcessor {
    private config;
    private readonly logger;
    constructor(config?: Partial<InputProcessorConfig>);
    /**
     * 处理用户输入 - 主入口
     */
    processInput(rawInput: string): ProcessedInput;
    /**
     * 清理输入文本
     */
    private cleanInput;
    /**
     * 检测语言
     */
    private detectLanguage;
    /**
     * 分词
     */
    private tokenize;
    /**
     * 中文分词 - 优先匹配五金词汇
     */
    private chineseTokenize;
}
/**
 * 从文本中提取五金店实体
 */
export declare function extractHardwareEntities(text: string): HardwareEntities;
export declare function createInputProcessor(config?: Partial<InputProcessorConfig>): InputProcessor;
export { InputProcessorConfigSchema };
export type { InputProcessorConfig };
//# sourceMappingURL=input-processor.d.ts.map