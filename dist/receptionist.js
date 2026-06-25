/**
 * 接待员Agent - 五金店AI店员助手
 *
 * 功能：
 * 1. 接收用户输入
 * 2. 识别五金店相关意图（库存/价格/位置/安装/搭配等）
 * 3. 提取产品名称、规格、数量等实体
 * 4. 调用MCP工具执行操作
 * 5. 生成友好的中文回复
 */
import { z } from "zod";
import { createContextLogger, createTimer, logPerformance } from "./logger";
import { MCPClient } from "./mcp-client";
import { AntiRepetitionOrchestrator, createAntiRepetitionOrchestrator } from "./anti-repetition";
import { AccountingManager, createAccountingManager } from "./accounting";
import { matchCrossSell, matchAlternative, matchScenario, getPersonalizedRecommendations, recordPurchase, } from "./recommendation-rules";
import { getSynonyms, getCanonical } from "./synonyms";
import { matchScenarios, aggregateProducts } from "./intent-map";
import { searchKnowledge, getKnowledgeByKeyword, getInstallGuide, explainSpec as kbExplainSpec, getUsageScenario } from "./knowledge-base";
import { correctSearchQuery } from "./search-correction";
// ─── 配置 ──────────────────────────────────────────────────────────────────────
const ReceptionistConfigSchema = z.object({
    name: z.string().default("laowang"),
    description: z.string().default("老王3.0 五金店AI店员助手"),
    mcpServerPath: z.string().optional(),
    enablePersistence: z.boolean().default(false),
    antiRepetition: z.custom().optional(),
});
// ─── 输入/输出 ─────────────────────────────────────────────────────────────────
const UserInputSchema = z.object({
    message: z.string(),
    sessionId: z.string().optional(),
    context: z.record(z.unknown()).optional(),
});
// ─── 意图检测规则 ───────────────────────────────────────────────────────────────
const INTENT_RULES = [
    {
        intent: "memory_store",
        patterns: [/记住|记一下|备注|记录下来|保存一下/],
    },
    {
        intent: "memory_recall",
        patterns: [/上次|之前|那个客户|老客户|回头客|查一下.*记录/],
    },
    {
        intent: "stock_check",
        patterns: [/有没有|库存|还有吗|现货|有货|缺货|断货|备货|进货|补货|库存.*多少/],
    },
    {
        intent: "price_query",
        patterns: [/多少钱|价格|报价|便宜|优惠|打折|折扣|最低.*多少|能不能便宜|啥价/],
    },
    {
        intent: "batch_quote",
        patterns: [/一共|全部|算一下|总共|合计|批量|一起.*多少钱|这些.*多少/],
    },
    {
        intent: "estimate_price",
        patterns: [/大概.*多少|估算|预估|估计|大约.*钱|差不多.*多少|行情|市场价/],
    },
    {
        intent: "record_sale",
        patterns: [/记一笔|记录.*销售|卖了|卖出|收款|成交|开单|发货/],
    },
    {
        intent: "stock_movement",
        patterns: [/入库|出库|补货|调货|进货|退库|盘库|库存.*变动/],
    },
    {
        intent: "sales_summary",
        patterns: [/今天.*卖|今日.*销售|本月.*销售|本周.*销售|销售.*汇总|卖了多少|营业额|对账|日结|月报|周报/],
    },
    {
        intent: "location_query",
        patterns: [/在哪|位置|货架|哪个区|哪个.*架|怎么找|放.*哪里|在.*什么.*地方/],
    },
    {
        intent: "install_guide",
        patterns: [/怎么装|安装|教程|步骤|如何.*装|怎么.*接|怎么.*用|使用方法|操作方法/],
    },
    {
        intent: "cross_sell",
        patterns: [/还要什么|搭配|一起买|配套|还需要|顺带|连带|一起.*用/],
    },
    {
        intent: "alternative",
        patterns: [/替代|换一个|别的|类似的|其他.*品牌|有没有.*代替|换.*牌子|有没有.*便宜|有没有.*贵|便宜点|贵点|档次|级别/],
    },
    {
        intent: "scenario",
        patterns: [/装修|维修|安装|改造|翻新|水电|卫生间|厨房|客厅|卧室|阳台|墙面|地面|门窗|防水|吊顶|管道/],
    },
    {
        intent: "spec_explain",
        patterns: [/什么意思|怎么理解|啥意思|代表什么|解释一下|DN\d+|4分|6分|1寸|M\d+|平方/],
    },
    {
        intent: "product_search",
        patterns: [/找|需要|买|要|想要|有没有.*卖|给我.*拿|来.*个/],
    },
    {
        intent: "greeting",
        patterns: [/你好|嗨|hi|hello|早上好|下午好|老板|师傅/],
    },
    {
        intent: "help",
        patterns: [/帮助|help|怎么用|你能做什么|功能|服务/],
    },
];
// ─── 实体提取规则 ───────────────────────────────────────────────────────────────
/** 常见五金产品名称 */
const PRODUCT_NAMES = [
    "螺丝", "螺栓", "螺母", "垫圈", "膨胀螺丝", "自攻螺丝",
    "弯头", "三通", "管箍", "阀门", "水龙头", "花洒",
    "电线", "电缆", "开关", "插座", "断路器", "漏电保护器",
    "PVC管", "PPR管", "镀锌管", "不锈钢管",
    "角阀", "球阀", "止回阀", "减压阀",
    "生料带", "玻璃胶", "AB胶", "万能胶",
    "扳手", "钳子", "螺丝刀", "电钻", "切割机",
    "水表", "电表", "气表",
    "灯泡", "灯管", "LED灯", "射灯", "筒灯",
    "门锁", "合页", "门吸", "拉手",
    "地漏", "下水管", "存水弯",
    "油漆", "乳胶漆", "腻子粉", "砂纸",
];
/** 常见规格模式 */
const SPEC_PATTERNS = [
    /DN\d+/gi, // DN15, DN20, DN25
    /\d+分/g, // 4分, 6分, 1寸
    /M\d+(?:x\d+)?/gi, // M8, M10, M8x30
    /\d+(?:\.\d+)?平方/g, // 2.5平方, 4平方
    /\d+(?:\.\d+)?mm/gi, // 20mm, 25mm
    /\d+(?:\.\d+)?米/g, // 3米, 5米
    /\d+(?:\.\d+)?升/g, // 5升, 18升
];
/** 常见品牌 */
const BRANDS = [
    "德力西", "公牛", "正泰", "施耐德", "西门子", "ABB",
    "联塑", "日丰", "伟星", "公元",
    "九牧", "箭牌", "TOTO", "科勒",
    "多乐士", "立邦", "三棵树",
    "博世", "牧田", "东成", "大有",
];
/** 数量模式：数字 + 单位 */
const QUANTITY_PATTERN = /(\d+(?:\.\d+)?)\s*(个|根|米|卷|包|箱|块|把|套|件|条|片|支|瓶|桶|升|斤|公斤)/g;
/**
 * 从用户消息中提取实体
 */
export function extractEntities(message) {
    const entities = {
        productNames: [],
        specs: [],
        quantities: [],
        brands: [],
    };
    // 提取产品名称
    for (const name of PRODUCT_NAMES) {
        if (message.includes(name)) {
            entities.productNames.push(name);
        }
    }
    // 提取规格
    for (const pattern of SPEC_PATTERNS) {
        const matches = message.match(pattern);
        if (matches) {
            entities.specs.push(...matches);
        }
    }
    // 提取品牌
    for (const brand of BRANDS) {
        if (message.includes(brand)) {
            entities.brands.push(brand);
        }
    }
    // 提取数量
    const qtyMatches = message.matchAll(QUANTITY_PATTERN);
    for (const match of qtyMatches) {
        const value = parseFloat(match[1]);
        const unit = match[2];
        if (!isNaN(value)) {
            entities.quantities.push({ value, unit });
        }
    }
    // 提取客户ID（如"客户A123"、"张先生"）
    const customerMatch = message.match(/客户\s*([A-Za-z0-9]+)|([张李王刘陈杨赵黄周吴徐孙马胡朱郭何罗高林])\s*(先生|女士|老板)/);
    if (customerMatch) {
        entities.customerId = customerMatch[1] || customerMatch[2] + (customerMatch[3] || "");
    }
    return entities;
}
/**
 * 检测用户意图
 */
export function detectIntent(message) {
    for (const rule of INTENT_RULES) {
        for (const pattern of rule.patterns) {
            if (pattern.test(message)) {
                return rule.intent;
            }
        }
    }
    return "unknown";
}
// ─── 接待员Agent ────────────────────────────────────────────────────────────────
export class ReceptionistAgent {
    config;
    mcpClient;
    conversationHistory = [];
    maxHistorySize = 100;
    logger;
    sessionStore = null;
    currentSessionId = null;
    antiRepetition;
    accountingManager = null;
    constructor(config = {}, sessionStore) {
        this.config = ReceptionistConfigSchema.parse(config);
        this.logger = createContextLogger({ agentName: this.config.name });
        this.mcpClient = new MCPClient(this.config.mcpServerPath ? { serverScriptPath: this.config.mcpServerPath } : {});
        this.sessionStore = sessionStore || null;
        this.antiRepetition = createAntiRepetitionOrchestrator(this.config.antiRepetition);
    }
    setAccountingManager(manager) {
        this.accountingManager = manager;
    }
    setSessionStore(store) {
        this.sessionStore = store;
    }
    setCurrentSession(sessionId) {
        this.currentSessionId = sessionId;
        this.loadConversationHistory(sessionId);
    }
    getCurrentSessionId() {
        return this.currentSessionId;
    }
    /**
     * 获取MCP客户端（用于外部直接调用）
     */
    getMCPClient() {
        return this.mcpClient;
    }
    /**
     * 获取反重复编排器（用于外部集成）
     */
    getAntiRepetitionOrchestrator() {
        return this.antiRepetition;
    }
    /**
     * 获取系统提示（含反重复指令）
     */
    getSystemPrompt() {
        return this.antiRepetition.getSystemPrompt(DEFAULT_SYSTEM_PROMPT);
    }
    loadConversationHistory(sessionId) {
        if (!this.sessionStore)
            return;
        try {
            const history = this.sessionStore.getConversationHistory(sessionId, this.maxHistorySize);
            this.conversationHistory = history.map((msg) => ({
                role: msg.role,
                content: msg.content,
            }));
        }
        catch (error) {
            this.logger.error({ sessionId, error }, "加载对话历史失败");
        }
    }
    saveMessage(role, content) {
        if (!this.sessionStore || !this.currentSessionId)
            return;
        // Fire-and-forget: non-blocking persistence for response speed
        Promise.resolve().then(() => {
            try {
                this.sessionStore.saveMessage({
                    sessionId: this.currentSessionId,
                    role,
                    content,
                    createdAt: new Date().toISOString(),
                });
            }
            catch (error) {
                this.logger.error({ error }, "保存消息失败");
            }
        });
    }
    trimHistory() {
        if (this.conversationHistory.length > this.maxHistorySize) {
            this.conversationHistory = this.conversationHistory.slice(-this.maxHistorySize);
        }
    }
    /**
     * 确保MCP客户端已连接
     */
    async ensureConnected() {
        if (!await this.mcpClient.isHealthy()) {
            await this.mcpClient.start();
        }
    }
    /**
     * 处理用户输入 - 主入口
     */
    async processInput(input) {
        const timer = createTimer("receptionist.processInput");
        const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
        const contextLogger = this.logger.child({ requestId });
        contextLogger.info({ message: input.message }, "开始处理用户输入");
        this.antiRepetition.onUserInput();
        this.conversationHistory.push({ role: "user", content: input.message });
        this.saveMessage("user", input.message);
        this.trimHistory();
        const intent = detectIntent(input.message);
        const entities = extractEntities(input.message);
        contextLogger.info({ intent, entityCount: entities.productNames.length }, "意图识别完成");
        const response = await this.executeIntent(intent, entities, input.message, contextLogger);
        const outputDecision = this.antiRepetition.shouldAllowOutput(response.message);
        if (!outputDecision.allowed) {
            contextLogger.info({ reason: outputDecision.reason, state: outputDecision.state }, "Output suppressed by anti-repetition mechanism");
            response.message = "";
        }
        this.antiRepetition.recordOutput();
        this.conversationHistory.push({ role: "assistant", content: response.message });
        this.saveMessage("assistant", response.message);
        this.trimHistory();
        const duration = timer.stop("用户输入处理完成");
        logPerformance(contextLogger, { operation: "receptionist.processInput", duration });
        return response;
    }
    /**
     * 执行意图 - 调用对应的MCP工具
     */
    async executeIntent(intent, entities, originalMessage, logger) {
        const baseResponse = {
            intent,
            entities,
            success: true,
        };
        try {
            switch (intent) {
                case "stock_check":
                    return await this.handleStockCheck(entities, baseResponse);
                case "price_query":
                    return await this.handlePriceQuery(entities, baseResponse);
                case "product_search":
                    return await this.handleProductSearch(entities, originalMessage, baseResponse);
                case "location_query":
                    return await this.handleLocationQuery(entities, baseResponse);
                case "install_guide":
                    return await this.handleInstallGuide(entities, baseResponse);
                case "cross_sell":
                    return await this.handleCrossSell(entities, baseResponse);
                case "alternative":
                    return await this.handleAlternative(entities, baseResponse);
                case "scenario":
                    return await this.handleScenarioRecommendation(originalMessage, baseResponse);
                case "spec_explain":
                    return await this.handleSpecExplain(entities, originalMessage, baseResponse);
                case "batch_quote":
                    return await this.handleBatchQuote(entities, baseResponse);
                case "estimate_price":
                    return await this.handleEstimatePrice(entities, originalMessage, baseResponse);
                case "record_sale":
                    return await this.handleRecordSale(entities, originalMessage, baseResponse);
                case "stock_movement":
                    return await this.handleStockMovement(entities, originalMessage, baseResponse);
                case "sales_summary":
                    return await this.handleSalesSummary(entities, originalMessage, baseResponse);
                case "memory_store":
                    return await this.handleMemoryStore(entities, originalMessage, baseResponse);
                case "memory_recall":
                    return await this.handleMemoryRecall(entities, originalMessage, baseResponse);
                case "greeting":
                    return {
                        ...baseResponse,
                        message: "您好！欢迎光临！我是老王五金的AI助手，请问有什么可以帮您的？您可以问我产品库存、价格、位置，或者需要安装指导。",
                    };
                case "help":
                    return {
                        ...baseResponse,
                        message: [
                            "我可以帮您：",
                            "• 查库存 - \"有没有DN20的弯头？\"",
                            "• 查价格 - \"2.5平方电线多少钱？\"",
                            "• 批量报价 - \"20个弯头+10米管子多少钱\"",
                            "• 估价 - \"装修用的弯头大概多少钱？\"",
                            "• 记账 - \"卖了20个弯头，共150元\"",
                            "• 对账 - \"今天卖了多少？\"",
                            "• 库存变动 - \"弯头入库50个\"",
                            "• 找位置 - \"PVC管在哪个货架？\"",
                            "• 装指导 - \"角阀怎么装？\"",
                            "• 搭配推荐 - \"买水龙头还要什么？\"",
                            "• 替代品 - \"有没有别的牌子？\"",
                            "• 场景推荐 - \"装修水电需要什么？\"",
                            "• 规格解释 - \"DN15什么意思？\"",
                            "• 记住客户 - \"记住张先生要100个螺丝\"",
                        ].join("\n"),
                        suggestions: ["试试问我：有没有4分的弯头？"],
                    };
                case "unknown":
                default:
                    // unknown意图：尝试never_say_no搜索
                    return await this.handleUnknownIntent(originalMessage, entities, baseResponse);
            }
        }
        catch (error) {
            logger.error({ intent, error }, "执行意图失败");
            return {
                ...baseResponse,
                success: false,
                message: `抱歉，处理您的请求时出现了问题：${error instanceof Error ? error.message : "未知错误"}。请稍后再试或换个方式描述。`,
            };
        }
    }
    // ─── 意图处理器 ────────────────────────────────────────────────────────────────
    /**
     * 库存查询
     */
    async handleStockCheck(entities, base) {
        const productName = entities.productNames[0];
        const spec = entities.specs[0] || "";
        const qty = entities.quantities[0]?.value || 1;
        if (!productName) {
            return {
                ...base,
                message: "请问您想查什么产品的库存？比如：有没有DN20的弯头？",
                suggestions: ["试试说：有没有4分弯头？"],
            };
        }
        const result = await this.mcpClient.checkStock(productName, spec, qty);
        if (!result.success || !result.data) {
            return { ...base, success: false, message: `查询库存失败：${result.error || "未知错误"}` };
        }
        // result.data is readonly StockCheckItem[], result.alternatives is readonly Product[]
        const items = result.data;
        const alternatives = result.alternatives ?? [];
        const found = items.filter((p) => p.stock_qty > 0);
        const enough = items.filter((p) => p.enough);
        if (found.length === 0) {
            // 没有库存 - 展示替代品
            const altText = alternatives.length > 0
                ? `\n\n为您推荐替代品：\n${alternatives.map((p) => `• ${p.name} ${p.spec}（${p.brand}）库存${p.stock_qty}${p.unit}，¥${p.sell_price}/${p.unit}`).join("\n")}`
                : "";
            return {
                ...base,
                message: `抱歉，目前没有${productName}${spec ? `（${spec}）` : ""}的库存。${altText}`,
                suggestions: alternatives.length > 0 ? ["要不要看看替代品？"] : ["可以帮您查查其他品牌或规格"],
            };
        }
        // 有库存 - 格式："{商品名} {规格}（{品牌}）库存充足，有{数量}{单位}，单价¥{价格}/{单位}。位置：{位置}"
        const product = found[0];
        const stockStatus = enough.length > 0
            ? `库存充足，有${product.stock_qty}${product.unit}`
            : `库存紧张，仅剩${product.stock_qty}${product.unit}，您需要${qty}${product.unit}`;
        const locationText = product.location || product.warehouse || "请咨询店员";
        return {
            ...base,
            message: `${product.name} ${product.spec}（${product.brand}）${stockStatus}，单价¥${product.sell_price}/${product.unit}。位置：${locationText}${alternatives.length > 0 ? "。还有其他品牌可选" : ""}`,
            suggestions: [
                `需要报价吗？`,
                product.location ? `要找具体位置吗？` : "",
            ].filter(Boolean),
        };
    }
    /**
     * 价格查询
     */
    async handlePriceQuery(entities, base) {
        const productName = entities.productNames[0];
        const spec = entities.specs[0] || "";
        const qty = entities.quantities[0]?.value || 1;
        if (!productName) {
            return {
                ...base,
                message: "请问您想查什么产品的价格？比如：4分弯头多少钱？",
            };
        }
        const result = await this.mcpClient.calculatePrice(productName, spec, qty);
        if (!result.success || !result.data) {
            return { ...base, success: false, message: `查询价格失败：${result.error || "未知错误"}` };
        }
        const data = result.data;
        return {
            ...base,
            message: `${data.product} ${data.spec}，${qty}${data.unit}，单价¥${data.unit_price}，合计¥${data.subtotal}${data.cost_total ? "" : ""}`,
            suggestions: qty > 10 ? ["批量购买可以议价哦"] : ["还需要其他产品吗？"],
        };
    }
    /**
     * 产品搜索 - 集成同义词扩展、意图映射、推荐规则
     *
     * 流程：
     * 1. 用同义词库扩展关键词（如"三角阀"→"角阀"）
     * 2. 用意图映射匹配场景（如"装修水电"→推荐商品列表）
     * 3. 调用MCP的7层降级搜索
     * 4. 用推荐规则补充搭配商品
     */
    async handleProductSearch(entities, originalMessage, base) {
        // 从消息中提取关键词（去掉意图词）
        let keyword = this.extractSearchKeyword(originalMessage, entities);
        if (!keyword) {
            return {
                ...base,
                message: "请问您想找什么产品？比如：找弯头、需要PVC管",
            };
        }
        // Step 0: 搜索纠错（错别字→同音字→拼音→模糊匹配）
        const correction = correctSearchQuery(keyword);
        let correctionHint = null;
        if (correction.wasCorrected) {
            correctionHint = correction.hint;
            keyword = correction.corrected;
        }
        // Step 1: 用同义词库扩展关键词
        const canonical = getCanonical(keyword);
        const synonyms = getSynonyms(keyword);
        const searchTerms = [canonical, ...synonyms.filter(s => s !== canonical)].slice(0, 5);
        // Step 2: 用意图映射匹配场景
        const scenarios = matchScenarios(originalMessage);
        if (scenarios.length > 0) {
            const products = aggregateProducts(scenarios);
            const topScenario = scenarios[0];
            return {
                ...base,
                intent: "scenario",
                message: `「${topScenario.name}」需要这些材料：\n${products.slice(0, 8).map((p) => `• ${p}`).join("\n")}${topScenario.hint ? `\n\n💡 ${topScenario.hint}` : ""}\n\n需要查哪些有库存吗？`,
                suggestions: ["查库存", "批量报价", "看看还有哪些场景"],
            };
        }
        // Step 3: 调用MCP搜索（服务端已集成同义词扩展）
        const result = await this.mcpClient.searchProducts(keyword, 5);
        if (!result.success || !result.data) {
            return { ...base, success: false, message: `搜索失败：${result.error || "未知错误"}` };
        }
        const products = result.data;
        if (products.length > 0) {
            // 有结果：展示产品 + 搭配推荐
            const crossSellResults = matchCrossSell(keyword);
            const crossSellText = crossSellResults.length > 0
                ? `\n\n💡 买${keyword}通常还需要：${crossSellResults[0].products.slice(0, 3).join("、")}`
                : "";
            // 搜索结果 > 5 时，生成"您是否在找..."建议
            const searchSuggestions = [];
            if (products.length > 5) {
                const categories = [...new Set(products.map((p) => p.category).filter(Boolean))];
                if (categories.length > 1) {
                    searchSuggestions.push(`您是否在找${categories.slice(0, 3).join("、")}类产品？`);
                }
            }
            // 产品列表格式优化
            const productList = products.map((p) => {
                const stockStatus = p.stock_qty > 0 ? `库存${p.stock_qty}${p.unit}` : "暂无库存";
                return `• ${p.name} ${p.spec}（${p.brand}）¥${p.sell_price}/${p.unit}，${stockStatus}`;
            }).join("\n");
            return {
                ...base,
                message: `${correctionHint ? `${correctionHint}\n\n` : ""}为您找到${result.total}个产品：\n${productList}${crossSellText}`,
                suggestions: [
                    ...searchSuggestions,
                    products.length > 0 ? `想查具体库存或价格吗？` : "",
                    crossSellResults.length > 0 ? "看看搭配推荐" : "",
                ].filter(Boolean),
            };
        }
        // Step 4: 无结果 → 用never_say_no降级搜索（含同义词重试）
        const nsn = await this.mcpClient.neverSayNo(keyword);
        if (nsn.success && nsn.data && nsn.data.products.length > 0) {
            return {
                ...base,
                message: `${correctionHint ? `${correctionHint}\n\n` : ""}没有完全匹配"${keyword}"的产品，但为您找到：\n${nsn.data.products.slice(0, 3).map((p) => `• ${p.name} ${p.spec} - ¥${p.sell_price}/${p.unit}，库存${p.stock_qty}${p.unit}`).join("\n")}`,
                suggestions: nsn.data.cross_sell ? ["要不要看看配套产品？"] : [],
            };
        }
        // Step 5: 仍无结果 → 用推荐规则推荐替代品
        const altResults = matchAlternative(keyword);
        if (altResults.length > 0) {
            const topAlt = altResults[0];
            return {
                ...base,
                message: `没有找到"${keyword}"的精确匹配，为您推荐类似产品：\n${topAlt.products.map((p) => `• ${p}`).join("\n")}\n\n${topAlt.reason}`,
                suggestions: ["查库存", "批量报价"],
            };
        }
        // Step 6: 知识库兜底
        const knowledge = getKnowledgeByKeyword(keyword);
        if (knowledge.length > 0) {
            const entry = knowledge[0];
            return {
                ...base,
                message: `关于"${keyword}"：${entry.answer}${entry.relatedProducts.length > 0 ? `\n\n相关产品：${entry.relatedProducts.join("、")}` : ""}`,
                suggestions: entry.relatedProducts.length > 0 ? ["查库存", "查价格"] : [],
            };
        }
        // Step 7: 永远不返回空结果 — 推荐热门商品
        return {
            ...base,
            message: `暂时没有找到"${keyword}"相关产品。您可以试试：\n• 换个更通用的名称（如"管件"、"阀门"）\n• 描述使用场景（如"装修厨房"、"修水管"）\n• 发张图片给我看看`,
            suggestions: ["装修水电", "卫生间装修", "水管漏水维修"],
        };
    }
    /**
     * 位置查询
     */
    async handleLocationQuery(entities, base) {
        const productName = entities.productNames[0];
        if (!productName) {
            return { ...base, message: "请问您想找什么产品的位置？" };
        }
        const result = await this.mcpClient.getProductLocation(productName);
        if (!result.success || !result.data) {
            return { ...base, success: false, message: `查询位置失败：${result.error || "未知错误"}` };
        }
        const locations = result.data;
        if (locations.length === 0) {
            return { ...base, message: `没有找到"${productName}"的位置信息，可能还未录入。` };
        }
        return {
            ...base,
            message: `${productName}的位置：\n${locations.map((p) => `• ${p.name} ${p.spec} - ${p.location_display || p.location || "未设置"}`).join("\n")}`,
        };
    }
    /**
     * 安装指导
     */
    async handleInstallGuide(entities, base) {
        const productName = entities.productNames[0];
        if (!productName) {
            return { ...base, message: "请问您想了解什么产品的安装方法？" };
        }
        const result = await this.mcpClient.getInstallationTips(productName);
        if (!result.success || !result.data) {
            return { ...base, success: false, message: `获取安装指导失败：${result.error || "未知错误"}` };
        }
        return {
            ...base,
            message: `${productName}安装指导：\n${result.data.tips}`,
        };
    }
    /**
     * 搭配推荐
     */
    async handleCrossSell(entities, base) {
        const productName = entities.productNames[0];
        const spec = entities.specs[0] || "";
        if (!productName) {
            return { ...base, message: "请问您已经选了什么产品？我帮您推荐配套的。" };
        }
        // 先尝试MCP服务获取推荐
        const result = await this.mcpClient.getCrossSell(productName, spec);
        if (result.success && result.data && result.data.length > 0) {
            const products = result.data;
            return {
                ...base,
                message: `买${productName}通常还需要：\n${products.map((p) => `• ${p.name} ${p.spec} - ¥${p.sell_price}/${p.unit}`).join("\n")}\n\n推荐规则：${result.rule}`,
                suggestions: ["要一起报价吗？"],
            };
        }
        // MCP服务失败或无结果，使用本地规则作为后备
        const localResults = matchCrossSell(productName, spec);
        if (localResults.length > 0) {
            const topResult = localResults[0];
            return {
                ...base,
                message: `买${productName}通常还需要：\n${topResult.products.map((p) => `• ${p}`).join("\n")}\n\n${topResult.reason}`,
                suggestions: ["要一起报价吗？", "需要查库存吗？"],
            };
        }
        return { ...base, message: `暂时没有${productName}的搭配推荐。` };
    }
    /**
     * 替代品查询
     */
    async handleAlternative(entities, base) {
        const productName = entities.productNames[0];
        const spec = entities.specs[0] || "";
        const brand = entities.brands[0] || "";
        if (!productName) {
            return { ...base, message: "请问您想找什么产品的替代品？" };
        }
        // 先尝试MCP服务获取替代品
        const result = await this.mcpClient.getAlternative(productName, spec);
        if (result.success && result.data && result.data.length > 0) {
            const alternatives = result.data;
            const original = result.original;
            return {
                ...base,
                message: `${original.name} ${original.spec}的替代品：\n${alternatives.map((p) => `• ${p.name} ${p.spec}（${p.brand}）- ¥${p.sell_price}/${p.unit}，库存${p.stock_qty}${p.unit}`).join("\n")}`,
            };
        }
        // MCP服务失败或无结果，使用本地规则作为后备
        const localResults = matchAlternative(productName, spec, brand);
        if (localResults.length > 0) {
            const topResult = localResults[0];
            return {
                ...base,
                message: `${productName}的替代品推荐：\n${topResult.products.map((p) => `• ${p}`).join("\n")}\n\n${topResult.reason}`,
                suggestions: ["要查库存吗？", "需要报价吗？"],
            };
        }
        return { ...base, message: `没有找到${productName}的替代品。` };
    }
    /**
     * 场景推荐
     */
    async handleScenarioRecommendation(originalMessage, base) {
        const localResults = matchScenario(originalMessage);
        if (localResults.length > 0) {
            const topResult = localResults[0];
            const scenarioName = topResult.reason;
            return {
                ...base,
                message: `根据您的需求，推荐以下商品组合：\n${topResult.products.map((p) => `• ${p}`).join("\n")}\n\n需要查哪些有库存吗？`,
                suggestions: ["查库存", "批量报价", "还有其他场景吗？"],
            };
        }
        return {
            ...base,
            message: "请问您是什么使用场景？比如：装修水电、卫生间装修、水管漏水维修等。",
            suggestions: ["装修水电", "卫生间装修", "水管漏水", "电路故障"],
        };
    }
    /**
     * 规格解释
     */
    async handleSpecExplain(entities, originalMessage, base) {
        // 从消息中提取规格词
        const spec = entities.specs[0] || this.extractSpecFromMessage(originalMessage);
        if (!spec) {
            return { ...base, message: "请问您想了解什么规格？比如：DN15是什么意思？" };
        }
        const result = await this.mcpClient.explainSpec(spec);
        if (!result.success || !result.data) {
            return { ...base, success: false, message: `解释规格失败：${result.error || "未知错误"}` };
        }
        return {
            ...base,
            message: `${spec}：${result.data.explanations.join("；")}`,
        };
    }
    /**
     * 批量报价
     */
    async handleBatchQuote(entities, base) {
        if (entities.productNames.length === 0) {
            return { ...base, message: "请告诉我您需要哪些产品，我帮您一起算。比如：20个4分弯头，10米PVC管" };
        }
        // 构建批量查询项
        const items = entities.productNames.map((name, i) => ({
            name,
            spec: entities.specs[i] || entities.specs[0] || "",
            qty: entities.quantities[i]?.value || entities.quantities[0]?.value || 1,
        }));
        const result = await this.mcpClient.batchPrice(items);
        if (!result.success || !result.data) {
            return { ...base, success: false, message: `批量报价失败：${result.error || "未知错误"}` };
        }
        const data = result.data;
        const lines = data.items.map((item) => {
            if (item.found) {
                return `• ${item.name} ${item.spec} x${item.qty} = ¥${item.subtotal}`;
            }
            return `• ${item.name} ${item.spec} - 未找到（${item.error || "无此产品"}）`;
        });
        return {
            ...base,
            message: `报价单：\n${lines.join("\n")}\n\n共计${data.item_count}项，合计 ¥${data.grand_total}`,
            suggestions: ["需要打印报价单吗？", "要看看搭配推荐吗？"],
        };
    }
    /**
     * 估价 - 根据描述估算价格范围
     */
    async handleEstimatePrice(entities, originalMessage, base) {
        const description = entities.productNames[0] || originalMessage.replace(/大概|估算|预估|估计|大约|行情|市场价|多少钱/g, "").trim();
        if (!description) {
            return { ...base, message: "请描述一下您想估价的产品，我帮您估算价格范围。比如：装修用的弯头大概多少钱？" };
        }
        const estimate = await this.accountingManager.estimatePrice(description);
        if (estimate.similarProducts.length === 0) {
            return { ...base, message: `抱歉，没有找到"${description}"相关的产品信息，无法估价。` };
        }
        const confidenceText = { high: "参考价值较高", medium: "仅供参考", low: "仅作参考" };
        const similarList = estimate.similarProducts
            .slice(0, 3)
            .map((p) => `  • ${p.name} ${p.spec} - ¥${p.sell_price}/${p.unit}`)
            .join("\n");
        return {
            ...base,
            message: `"${description}"估价结果：\n价格范围：¥${estimate.minPrice} ~ ¥${estimate.maxPrice}\n参考均价：¥${estimate.avgPrice}\n置信度：${confidenceText[estimate.confidence]}\n\n相似产品：\n${similarList}`,
            suggestions: ["需要更精确的报价吗？"],
        };
    }
    /**
     * 记账 - 记录一笔销售
     */
    async handleRecordSale(entities, originalMessage, base) {
        if (!this.accountingManager) {
            return { ...base, success: false, message: "记账功能未启用，请联系管理员。" };
        }
        if (entities.productNames.length === 0) {
            return {
                ...base,
                message: "请告诉我卖了什么产品，我帮您记账。比如：卖了20个弯头，10米PVC管，共150元",
            };
        }
        const products = entities.productNames.map((name, i) => ({
            name,
            spec: entities.specs[i] || entities.specs[0] || "",
            qty: entities.quantities[i]?.value || entities.quantities[0]?.value || 1,
        }));
        const record = await this.accountingManager.recordSale({
            products,
            customerId: entities.customerId ?? undefined,
            notes: originalMessage,
        });
        const itemLines = record.products
            .map((p) => `  • ${p.name} ${p.spec} x${p.qty} @ ¥${p.unitPrice} = ¥${p.subtotal}`)
            .join("\n");
        return {
            ...base,
            message: `已记账：\n${itemLines}\n\n合计：¥${record.totalAmount}\n单号：${record.id}${entities.customerId ? `\n客户：${entities.customerId}` : ""}`,
            suggestions: ["需要查今天的销售汇总吗？"],
        };
    }
    /**
     * 库存变动 - 记录入库/出库
     */
    async handleStockMovement(entities, originalMessage, base) {
        if (!this.accountingManager) {
            return { ...base, success: false, message: "库存变动功能未启用，请联系管理员。" };
        }
        const productName = entities.productNames[0];
        if (!productName) {
            return { ...base, message: "请告诉我什么产品入库或出库了。比如：弯头入库50个" };
        }
        const qty = entities.quantities[0]?.value || 1;
        const isInbound = /入库|进货|补货/.test(originalMessage);
        const type = isInbound ? "in" : "out";
        const movement = await this.accountingManager.recordStockMovement({
            productName,
            spec: entities.specs[0] || "",
            qty,
            type,
            reason: originalMessage,
        });
        return {
            ...base,
            message: `已记录库存变动：\n产品：${movement.productName} ${movement.spec}\n类型：${type === "in" ? "入库" : "出库"}\n数量：${qty}\n单号：${movement.id}`,
            suggestions: ["需要查库存汇总吗？"],
        };
    }
    /**
     * 对账 - 查询销售汇总
     */
    async handleSalesSummary(_entities, originalMessage, base) {
        if (!this.accountingManager) {
            return { ...base, success: false, message: "对账功能未启用，请联系管理员。" };
        }
        let summaryType = "daily";
        if (/本周|周报|这周/.test(originalMessage))
            summaryType = "weekly";
        else if (/本月|月报|这个月/.test(originalMessage))
            summaryType = "monthly";
        if (summaryType === "daily") {
            const summary = this.accountingManager.getDailySummary();
            const topText = summary.topProducts.length > 0
                ? "\n\n热销产品：\n" + summary.topProducts.slice(0, 5).map((p) => `  • ${p.name} - ${p.qty}件，¥${p.amount}`).join("\n")
                : "";
            return {
                ...base,
                message: `今日销售汇总：\n成交笔数：${summary.totalSales}\n销售总额：¥${summary.totalAmount}${topText}`,
                suggestions: ["查看本周汇总？", "查看本月汇总？"],
            };
        }
        if (summaryType === "weekly") {
            const summary = this.accountingManager.getWeeklySummary();
            return {
                ...base,
                message: `本周销售汇总（${summary.startDate} ~ ${summary.endDate}）：\n成交笔数：${summary.totalSales}\n销售总额：¥${summary.totalAmount}\n\n日明细：\n${summary.dailyBreakdown.map((d) => `  ${d.date}：${d.totalSales}笔，¥${d.totalAmount}`).join("\n")}`,
                suggestions: ["查看本月汇总？"],
            };
        }
        const summary = this.accountingManager.getMonthlySummary();
        return {
            ...base,
            message: `${summary.year}年${summary.month}月销售汇总：\n成交笔数：${summary.totalSales}\n销售总额：¥${summary.totalAmount}`,
            suggestions: ["查看详细周报？"],
        };
    }
    /**
     * 记忆存储
     */
    async handleMemoryStore(entities, originalMessage, base) {
        // 提取要记住的内容
        const key = entities.customerId || entities.productNames[0] || "备注";
        const value = originalMessage.replace(/记住|记一下|备注|记录下来|保存一下/g, "").trim();
        if (!value) {
            return { ...base, message: "请问您想让我记住什么？比如：记住张先生要100个M8螺丝" };
        }
        const result = await this.mcpClient.storeMemory(key, value, "用户备注");
        if (!result.success || !result.data) {
            return { ...base, success: false, message: `保存失败：${result.error || "未知错误"}` };
        }
        return {
            ...base,
            message: `已记住：${key} - ${value}。下次您可以问我"上次那个${key}"来找回。`,
        };
    }
    /**
     * 记忆查询
     */
    async handleMemoryRecall(entities, originalMessage, base) {
        const key = entities.customerId || entities.productNames[0] || "%";
        const result = await this.mcpClient.recallMemory(key);
        if (!result.success || !result.data) {
            return { ...base, success: false, message: `查询记忆失败：${result.error || "未知错误"}` };
        }
        const memories = result.data;
        if (memories.length === 0) {
            return { ...base, message: `没有找到关于"${key}"的记忆。` };
        }
        return {
            ...base,
            message: `找到${memories.length}条记录：\n${memories.map((m) => `• [${m.key}] ${m.value}（${m.created_at}）`).join("\n")}`,
        };
    }
    /**
     * 未知意图 — "一步到位"智能推荐：意图映射 + 知识库 + 同义词搜索 + 搭配推荐，永不返回空
     *
     * 1. 使用意图映射匹配场景（intent-map.ts）→ 推荐商品组合
     * 2. 使用推荐规则获取搭配推荐（recommendation-rules.ts）
     * 3. 使用知识库提供安装指导（knowledge-base.ts）
     * 4. 用同义词扩展后搜索（synonyms.ts + never_say_no）
     * 5. 用推荐规则推荐替代品
     */
    async handleUnknownIntent(originalMessage, entities, base) {
        // 1. 先用意图映射检测场景
        const scenarios = matchScenarios(originalMessage);
        if (scenarios.length > 0) {
            const topScenario = scenarios[0];
            const products = aggregateProducts(scenarios);
            // 获取搭配推荐
            const crossSellProducts = [];
            for (const product of products.slice(0, 3)) {
                const crossSell = matchCrossSell(product);
                if (crossSell.length > 0) {
                    crossSellProducts.push(...crossSell[0].products);
                }
            }
            const uniqueCrossSell = [...new Set(crossSellProducts)].filter((p) => !products.includes(p)).slice(0, 5);
            // 获取安装指导
            const installTips = [];
            for (const product of products.slice(0, 3)) {
                const tip = getInstallGuide(product);
                if (tip) {
                    installTips.push(`${product}：${tip}`);
                }
            }
            // 构建完整回复
            const productList = products.slice(0, 8).map((p) => `• ${p}`).join("\n");
            const crossSellText = uniqueCrossSell.length > 0
                ? `\n\n💡 搭配推荐：\n${uniqueCrossSell.map((p) => `• ${p}`).join("\n")}`
                : "";
            const installText = installTips.length > 0
                ? `\n\n🔧 安装提示：\n${installTips.slice(0, 2).map((t) => `• ${t}`).join("\n")}`
                : "";
            const hintText = topScenario.hint ? `\n\n💡 ${topScenario.hint}` : "";
            return {
                ...base,
                intent: "scenario",
                message: `「${topScenario.name}」需要这些材料：\n${productList}${crossSellText}${installText}${hintText}\n\n需要查哪些有库存吗？`,
                suggestions: ["查库存", "批量报价", "还有其他场景吗？"],
            };
        }
        // 2. 用知识库查询
        const knowledge = searchKnowledge(originalMessage);
        if (knowledge.length > 0) {
            const entry = knowledge[0];
            return {
                ...base,
                intent: "spec_explain",
                message: entry.answer,
                suggestions: entry.relatedProducts.length > 0
                    ? [`看看${entry.relatedProducts[0]}的库存`]
                    : [],
            };
        }
        // 3. 提取关键词，用同义词扩展后搜索
        const keyword = entities.productNames[0] || this.extractSearchKeyword(originalMessage, entities);
        if (keyword) {
            const canonical = getCanonical(keyword);
            const searchTerm = canonical || keyword;
            const result = await this.mcpClient.neverSayNo(searchTerm);
            if (result.success && result.data && result.data.products.length > 0) {
                const crossSellResults = matchCrossSell(searchTerm);
                const crossSellText = crossSellResults.length > 0
                    ? `\n\n💡 通常还需要：${crossSellResults[0].products.slice(0, 3).join("、")}`
                    : "";
                return {
                    ...base,
                    intent: "product_search",
                    message: `${result.data.message}\n${result.data.products.slice(0, 3).map((p) => `• ${p.name} ${p.spec} - ¥${p.sell_price}/${p.unit}`).join("\n")}${crossSellText}`,
                    suggestions: result.data.note ? [result.data.note] : ["查库存", "查价格"],
                };
            }
            // 同义词搜索也无结果 → 用推荐规则推荐替代品
            const altResults = matchAlternative(searchTerm);
            if (altResults.length > 0) {
                const topAlt = altResults[0];
                return {
                    ...base,
                    intent: "alternative",
                    message: `没有找到"${keyword}"，为您推荐类似产品：\n${topAlt.products.map((p) => `• ${p}`).join("\n")}\n\n${topAlt.reason}`,
                    suggestions: ["查库存", "批量报价"],
                };
            }
        }
        // 4. 永远不返回空 — 展示服务能力
        return {
            ...base,
            message: "抱歉，我没太明白您的意思。您可以问我：\n• 产品库存和价格\n• 批量报价和估价\n• 记账和对账\n• 产品位置\n• 安装指导\n• 搭配推荐\n• 规格解释\n• 使用场景推荐（如\"装修水电\"、\"卫生间漏水\"、\"装灯\"）",
            suggestions: ["试试：有没有4分弯头？", "装修水电需要什么？", "卫生间漏水怎么办？"],
        };
    }
    // ─── 辅助方法 ──────────────────────────────────────────────────────────────────
    /**
     * 从消息中提取搜索关键词
     */
    extractSearchKeyword(message, entities) {
        // 优先使用已识别的产品名称
        if (entities.productNames.length > 0) {
            return entities.productNames[0];
        }
        // 去掉常见意图词，提取关键词
        const cleaned = message
            .replace(/找|需要|买|要|想要|有没有|帮我|请问|多少钱|价格|在哪|怎么|什么|有没有|吗|呢|吧|啊|哦/g, "")
            .trim();
        return cleaned;
    }
    /**
     * 从消息中提取规格词
     */
    extractSpecFromMessage(message) {
        // 匹配DN系列
        const dnMatch = message.match(/DN\d+/i);
        if (dnMatch)
            return dnMatch[0];
        // 匹配几分
        const fenMatch = message.match(/\d+分/);
        if (fenMatch)
            return fenMatch[0];
        // 匹配M系列
        const mMatch = message.match(/M\d+/i);
        if (mMatch)
            return mMatch[0];
        // 匹配平方
        const sqMatch = message.match(/\d+(?:\.\d+)?平方/);
        if (sqMatch)
            return sqMatch[0];
        return "";
    }
    getRelatedCategories(keyword) {
        const categoryMap = {
            "管件": ["阀门", "水龙头", "生料带"],
            "阀门": ["管件", "水龙头", "角阀"],
            "电线": ["开关", "插座", "断路器"],
            "开关": ["插座", "电线", "底盒"],
            "灯泡": ["灯管", "灯头", "吸顶灯"],
            "油漆": ["腻子粉", "砂纸", "滚筒刷"],
            "螺丝": ["螺母", "垫圈", "膨胀螺丝"],
        };
        for (const [key, related] of Object.entries(categoryMap)) {
            if (keyword.includes(key) || key.includes(keyword)) {
                return related;
            }
        }
        return [];
    }
    /**
     * 获取对话历史
     */
    getConversationHistory() {
        return [...this.conversationHistory];
    }
    /**
     * 重置对话历史
     */
    resetConversation() {
        this.conversationHistory = [];
    }
    /**
     * 关闭连接
     */
    async shutdown() {
        await this.mcpClient.stop();
        this.conversationHistory = [];
        this.antiRepetition.reset();
    }
}
/**
 * 创建接待员Agent实例
 */
export function createReceptionist(config) {
    return new ReceptionistAgent(config);
}
/**
 * 默认系统提示
 */
export const DEFAULT_SYSTEM_PROMPT = `你是老王五金的AI店员助手，帮店员快速干活、少出错、多卖货。

你可以帮客户：
1. 查库存 - 产品有没有货、库存多少
2. 查价格 - 单品价格、批量报价
3. 估价 - 根据描述估算价格范围
4. 记账 - 记录销售、库存变动
5. 对账 - 日/周/月销售汇总
6. 找产品 - 搜索产品、查看详情
7. 找位置 - 产品在哪个货架
8. 安装指导 - 怎么安装、需要什么工具
9. 搭配推荐 - 买了A还需要什么B
10. 替代品 - 换个品牌或规格
11. 规格解释 - DN15、4分是什么意思
12. 记住客户 - 记录客户信息供下次查询

用简洁的中文回答，突出关键信息（价格、库存、位置）。`;
export { ReceptionistConfigSchema };
//# sourceMappingURL=receptionist.js.map