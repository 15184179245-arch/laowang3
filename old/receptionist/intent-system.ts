/**
 * 意图系统 - 五金店AI店员助手
 *
 * 统一管理意图类型定义、检测规则和检测函数。
 * 将 Intent、INTENT_RULES、detectIntent 从 receptionist.ts 抽取至此。
 */

// ─── 意图类型 ───────────────────────────────────────────────────────────────────

type Intent =
  | "stock_check"      // 库存查询：有没有、库存、还有吗、现货
  | "price_query"      // 价格查询：多少钱、价格、报价、便宜点
  | "product_search"   // 产品搜索：找、需要、买、要
  | "location_query"   // 位置查询：在哪、位置、货架、哪个区
  | "install_guide"    // 安装指导：怎么装、安装、教程、步骤
  | "cross_sell"       // 搭配推荐：还要什么、搭配、一起买、配套
  | "alternative"      // 替代品：替代、换一个、别的、类似的
  | "scenario"         // 场景推荐：装修、维修、安装场景
  | "spec_explain"     // 规格解释：什么意思、DN15、4分
  | "batch_quote"      // 批量报价：一共、全部、算一下
  | "estimate_price"   // 估价：大概多少钱、估算、预估
  | "record_sale"      // 记账：记一笔、记录销售、卖了
  | "stock_movement"   // 库存变动：入库、出库、补货、调货
  | "sales_summary"    // 对账：今天卖了多少、销售汇总、本月销售
  | "memory_store"     // 记忆存储：记住、记一下、备注
  | "memory_recall"    // 记忆查询：上次、之前、那个客户
  | "greeting"         // 打招呼
  | "help"             // 帮助
  | "unknown"          // 未知意图

// ─── 意图检测规则 ───────────────────────────────────────────────────────────────

const INTENT_RULES: Array<{ intent: Intent; patterns: RegExp[] }> = [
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
    patterns: [/有没有|库存|还有吗|现货|有货|缺货|断货|备货|库存.*多少/],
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
    patterns: [/^(你好|嗨|hi|hello|早上好|下午好|您好)$/i],
  },
  {
    intent: "help",
    patterns: [/帮助|help|怎么用|你能做什么|功能|服务/],
  },
]

/**
 * 检测用户意图
 */
function detectIntent(message: string): Intent {
  for (const rule of INTENT_RULES) {
    for (const pattern of rule.patterns) {
      if (pattern.test(message)) {
        return rule.intent
      }
    }
  }
  return "unknown"
}

export { INTENT_RULES, detectIntent }
export type { Intent }
