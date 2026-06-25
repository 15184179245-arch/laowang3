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

import { z } from "zod"
import { createContextLogger, createTimer, logPerformance } from "./logger"
import type { SessionStore } from "./persistence/session-store"
import { MCPClient } from "./mcp-client"
import { createAntiRepetitionOrchestrator } from "./anti-repetition"
import type { AntiRepetitionOrchestrator, AntiRepetitionConfig } from "./anti-repetition"
import type { AccountingManager } from "./accounting"
import { extractEntities, type HardwareEntities } from "./entities"
import { detectIntent } from "./intent-system"
import type { Intent } from "./intent-system"
import { createIntentHandlers } from "./intent-handlers"
import type { IntentHandlers } from "./intent-handlers"

// ─── 配置 ──────────────────────────────────────────────────────────────────────

const ReceptionistConfigSchema = z.object({
  name: z.string().default("laowang"),
  description: z.string().default("老王3.0 五金店AI店员助手"),
  mcpServerPath: z.string().optional(),
  enablePersistence: z.boolean().default(false),
  antiRepetition: z.custom<Partial<AntiRepetitionConfig>>().optional(),
})

type ReceptionistConfig = z.infer<typeof ReceptionistConfigSchema>

// ─── 输入/输出 ─────────────────────────────────────────────────────────────────

const UserInputSchema = z.object({
  message: z.string(),
  sessionId: z.string().optional(),
  context: z.record(z.unknown()).optional(),
})

type UserInput = z.infer<typeof UserInputSchema>

interface ReceptionistResponse {
  message: string
  intent: string
  entities: HardwareEntities
  success: boolean
  suggestions?: string[]
}

// ─── 接待员Agent ────────────────────────────────────────────────────────────────

export class ReceptionistAgent {
  private config: ReceptionistConfig
  private mcpClient: MCPClient
  private conversationHistory: Array<{ role: "user" | "assistant"; content: string }> = []
  private readonly maxHistorySize = 100
  private readonly logger
  private sessionStore: SessionStore | null = null
  private currentSessionId: string | null = null
  private antiRepetition: AntiRepetitionOrchestrator
  private accountingManager: AccountingManager | null = null
  private messageQueue: Array<{ role: "user" | "assistant"; content: string; retries: number }> = []
  private processingQueue = false
  private intentHandlers: IntentHandlers

  constructor(config: Partial<ReceptionistConfig> = {}, sessionStore?: SessionStore) {
    this.config = ReceptionistConfigSchema.parse(config)
    this.logger = createContextLogger({ agentName: this.config.name })
    this.mcpClient = new MCPClient(
      this.config.mcpServerPath ? { serverScriptPath: this.config.mcpServerPath } : {},
    )
    this.sessionStore = sessionStore || null
    this.antiRepetition = createAntiRepetitionOrchestrator(this.config.antiRepetition)
    this.intentHandlers = createIntentHandlers(this.mcpClient, this.accountingManager ?? undefined)
  }

  setAccountingManager(manager: AccountingManager): void {
    this.accountingManager = manager
    this.intentHandlers = createIntentHandlers(this.mcpClient, this.accountingManager)
  }

  setSessionStore(store: SessionStore): void {
    this.sessionStore = store
  }

  setCurrentSession(sessionId: string): void {
    this.currentSessionId = sessionId
    this.loadConversationHistory(sessionId)
  }

  getCurrentSessionId(): string | null {
    return this.currentSessionId
  }

  /**
   * 获取MCP客户端（用于外部直接调用）
   */
  getMCPClient(): MCPClient {
    return this.mcpClient
  }

  /**
   * 获取反重复编排器（用于外部集成）
   */
  getAntiRepetitionOrchestrator(): AntiRepetitionOrchestrator {
    return this.antiRepetition
  }

  /**
   * 获取系统提示（含反重复指令）
   */
  getSystemPrompt(): string {
    return this.antiRepetition.getSystemPrompt(DEFAULT_SYSTEM_PROMPT)
  }

  private loadConversationHistory(sessionId: string): void {
    if (!this.sessionStore) return
    const history = this.sessionStore.getConversationHistory(sessionId, this.maxHistorySize)
    this.conversationHistory = history.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }))
  }

  private saveMessage(role: "user" | "assistant", content: string): void {
    if (!this.sessionStore || !this.currentSessionId) return
    this.messageQueue.push({ role, content, retries: 0 })
    this.processMessageQueue()
  }

  private async processMessageQueue(): Promise<void> {
    if (this.processingQueue) return
    this.processingQueue = true
    try {
      while (this.messageQueue.length > 0) {
        const msg = this.messageQueue.shift() as { role: "user" | "assistant"; content: string; retries: number }
        if (this.sessionStore && this.currentSessionId) {
          try {
            this.sessionStore.saveMessage({
              sessionId: this.currentSessionId,
              role: msg.role,
              content: msg.content,
              createdAt: new Date().toISOString(),
            })
          } catch (err) {
            this.logger.error({ err }, "保存消息失败")
          }
        }
      }
    } finally {
      this.processingQueue = false
    }
  }

  private trimHistory(): void {
    if (this.conversationHistory.length > this.maxHistorySize) {
      this.conversationHistory = this.conversationHistory.slice(-this.maxHistorySize)
    }
  }

  /**
   * 确保MCP客户端已连接
   */
  async ensureConnected(): Promise<void> {
    if (!await this.mcpClient.isHealthy()) {
      await this.mcpClient.start()
    }
  }

  /**
   * 处理用户输入 - 主入口
   */
  async processInput(input: { message: string; context?: Record<string, unknown> }): Promise<ReceptionistResponse> {
    const timer = createTimer("receptionist.processInput")
    const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    const contextLogger = this.logger.child({ requestId })

    contextLogger.info({ message: input.message }, "开始处理用户输入")

    this.antiRepetition.onUserInput()

    this.conversationHistory.push({ role: "user", content: input.message })
    this.saveMessage("user", input.message)
    this.trimHistory()

    const intent = detectIntent(input.message)
    const entities = extractEntities(input.message)

    contextLogger.info({ intent, entityCount: entities.productNames.length }, "意图识别完成")

    const response = await this.executeIntent(intent, entities, input.message, contextLogger)

    const outputDecision = this.antiRepetition.shouldAllowOutput(response.message)
    if (!outputDecision.allowed) {
      contextLogger.info(
        { reason: outputDecision.reason, state: outputDecision.state },
        "Output suppressed by anti-repetition mechanism",
      )
      response.message = ""
    }

    this.antiRepetition.recordOutput()

    this.conversationHistory.push({ role: "assistant", content: response.message })
    this.saveMessage("assistant", response.message)
    this.trimHistory()

    const duration = timer.stop("用户输入处理完成")
    logPerformance(contextLogger, { operation: "receptionist.processInput", duration })

    return response
  }

  /**
   * 执行意图 - 调用对应的MCP工具
   */
  private async executeIntent(
    intent: Intent,
    entities: HardwareEntities,
    originalMessage: string,
    logger: ReturnType<typeof createContextLogger>,
  ): Promise<ReceptionistResponse> {
    const baseResponse: Omit<ReceptionistResponse, "message"> = {
      intent,
      entities,
      success: true,
    }

    try {
      switch (intent) {
        case "stock_check":
          return await this.intentHandlers.handleStockCheck(entities, baseResponse)

        case "price_query":
          return await this.intentHandlers.handlePriceQuery(entities, baseResponse)

        case "product_search":
          return await this.intentHandlers.handleProductSearch(entities, originalMessage, baseResponse)

        case "location_query":
          return await this.intentHandlers.handleLocationQuery(entities, baseResponse)

        case "install_guide":
          return await this.intentHandlers.handleInstallGuide(entities, baseResponse)

        case "cross_sell":
          return await this.intentHandlers.handleCrossSell(entities, baseResponse)

        case "alternative":
          return await this.intentHandlers.handleAlternative(entities, baseResponse)

        case "scenario":
          return await this.intentHandlers.handleScenarioRecommendation(originalMessage, baseResponse)

        case "spec_explain":
          return await this.intentHandlers.handleSpecExplain(entities, originalMessage, baseResponse)

        case "batch_quote":
          return await this.intentHandlers.handleBatchQuote(entities, baseResponse)

        case "estimate_price":
          return await this.intentHandlers.handleEstimatePrice(entities, originalMessage, baseResponse)

        case "record_sale":
          return await this.intentHandlers.handleRecordSale(entities, originalMessage, baseResponse)

        case "stock_movement":
          return await this.intentHandlers.handleStockMovement(entities, originalMessage, baseResponse)

        case "sales_summary":
          return await this.intentHandlers.handleSalesSummary(entities, originalMessage, baseResponse)

        case "memory_store":
          return await this.intentHandlers.handleMemoryStore(entities, originalMessage, baseResponse)

        case "memory_recall":
          return await this.intentHandlers.handleMemoryRecall(entities, originalMessage, baseResponse)

        case "greeting":
          return {
            ...baseResponse,
            message: "您好！欢迎光临！我是老王五金的AI助手，请问有什么可以帮您的？您可以问我产品库存、价格、位置，或者需要安装指导。",
          }

        case "help":
          return {
            ...baseResponse,
            message: [
              "我可以帮您：",
              '• 查库存 - "有没有DN20的弯头？"',
              '• 查价格 - "2.5平方电线多少钱？"',
              '• 批量报价 - "20个弯头+10米管子多少钱"',
              '• 估价 - "装修用的弯头大概多少钱？"',
              '• 记账 - "卖了20个弯头，共150元"',
              '• 对账 - "今天卖了多少？"',
              '• 库存变动 - "弯头入库50个"',
              '• 找位置 - "PVC管在哪个货架？"',
              '• 装指导 - "角阀怎么装？"',
              '• 搭配推荐 - "买水龙头还要什么？"',
              '• 替代品 - "有没有别的牌子？"',
              '• 场景推荐 - "装修水电需要什么？"',
              '• 规格解释 - "DN15什么意思？"',
              '• 记住客户 - "记住张先生要100个螺丝"',
            ].join("\n"),
            suggestions: ["试试问我：有没有4分的弯头？"],
          }

        default:
          // unknown意图及其他未能匹配的意图：尝试never_say_no搜索
          return await this.intentHandlers.handleUnknownIntent(originalMessage, entities, baseResponse)
      }
    } catch (error) {
      logger.error({ intent, error }, "执行意图失败")
      return {
        ...baseResponse,
        success: false,
        message: `抱歉，处理您的请求时出现了问题：${error instanceof Error ? error.message : "未知错误"}。请稍后再试或换个方式描述。`,
      }
    }
  }


  /**
   * 获取对话历史
   */
  getConversationHistory(): Array<{ role: "user" | "assistant"; content: string }> {
    return [...this.conversationHistory]
  }

  /**
   * 重置对话历史
   */
  resetConversation(): void {
    this.conversationHistory = []
  }

  /**
   * 关闭连接
   */
  async shutdown(): Promise<void> {
    await this.mcpClient.stop()
    this.conversationHistory = []
    this.antiRepetition.reset()
  }
}

/**
 * 创建接待员Agent实例
 */
export function createReceptionist(config?: Partial<ReceptionistConfig>): ReceptionistAgent {
  return new ReceptionistAgent(config)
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

用简洁的中文回答，突出关键信息（价格、库存、位置）。`

export { extractEntities } from "./entities"
export { INTENT_RULES, detectIntent } from "./intent-system"
export { ReceptionistConfigSchema }
export type { ReceptionistConfig, UserInput, ReceptionistResponse, Intent, HardwareEntities }
