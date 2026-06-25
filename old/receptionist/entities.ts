/**
 * 共享硬件实体定义 - 五金店场景
 *
 * 统一管理产品名称、规格、品牌等实体数据，供多个模块共享使用。
 */

/** 常见五金产品名称（100+覆盖五金店全品类） */
export const HARDWARE_PRODUCT_NAMES = [
  // ── 管件管材 ──
  "弯头", "三通", "四通", "管箍", "外丝", "内丝", "活接", "补芯", "堵头",
  "阀门", "球阀", "角阀", "截止阀", "闸阀", "止回阀", "减压阀", "安全阀", "排气阀",
  "水龙头", "洗衣机龙头", "拖把池龙头", "菜盆龙头", "面盆龙头", "淋浴龙头",
  "花洒", "花洒头", "花洒软管", "花洒底座",
  "PVC管", "PPR管", "PE管", "镀锌管", "不锈钢管", "铜管", "铝塑管", "波纹管",
  "地漏", "下水管", "存水弯", "排水管", "雨水管", "透气管",
  "软管", "编织管", "进水管", "出水管", "蛇皮管",
  "法兰", "法兰垫", "橡胶垫", "密封圈", "O型圈",
  "管卡", "管夹", "管托", "支架",
  // ── 紧固件 ──
  "螺丝", "螺栓", "螺母", "垫圈", "弹簧垫圈", "膨胀螺丝", "自攻螺丝",
  "螺杆", "螺柱", "铆钉", "销子", "键",
  "拉爆", "膨胀管", "塑料胀塞", "钢丝螺套",
  "垫片", "平垫", "弹垫", "止退垫圈",
  // ── 电气 ──
  "电线", "电缆", "护套线", "双绞线", "网线", "电话线", "电视线",
  "开关", "插座", "五孔插座", "空调插座", "地插",
  "断路器", "空气开关", "漏电保护器", "隔离开关",
  "灯泡", "灯管", "LED灯", "射灯", "筒灯", "吸顶灯", "灯带", "灯条",
  "镇流器", "启辉器", "灯座", "灯头",
  "配电箱", "电表箱", "电表", "水表", "气表",
  "线槽", "线管", "桥架", "接线盒", "分线盒",
  "胶布", "电工胶布", "高压胶带", "热缩管",
  "保险丝", "熔断器", "接触器", "继电器",
  "变压器", "开关电源", "稳压器",
  // ── 工具 ──
  "扳手", "开口扳手", "梅花扳手", "套筒扳手", "内六角扳手", "扭力扳手",
  "钳子", "钢丝钳", "尖嘴钳", "斜口钳", "剥线钳", "管钳", "老虎钳",
  "螺丝刀", "一字螺丝刀", "十字螺丝刀", "电动螺丝刀",
  "电钻", "手电钻", "冲击钻", "角磨机", "切割机", "台钻",
  "锤子", "榔头", "橡胶锤", "大锤",
  "卷尺", "钢卷尺", "卡尺", "水平尺", "游标卡尺",
  "电烙铁", "焊锡", "焊丝", "焊条",
  "美工刀", "壁纸刀", "锯子", "钢锯", "锯条",
  "锉刀", "砂纸", "钢丝刷", "毛刷", "滚筒刷",
  "漏斗", "油壶", "黄油枪",
  // ── 辅料耗材 ──
  "生料带", "玻璃胶", "AB胶", "万能胶", "502胶水",
  "结构胶", "耐候胶", "密封胶", "发泡胶",
  "油漆", "乳胶漆", "腻子粉", "原子灰", "墙面漆", "木器漆",
  "稀释剂", "固化剂", "脱漆剂", "防锈漆",
  "润滑油", "机油", "黄油", "防锈油",
  // ── 门窗五金 ──
  "门锁", "合页", "门吸", "拉手", "门把手", "执手",
  "门扣", "门栓", "插销", "门挡", "地吸",
  "滑轨", "抽屉滑轨", "导轨", "滚轮",
  "闭门器", "地弹簧", "门禁",
  // ── 卫浴 ──
  "马桶", "蹲便器", "小便器", "洗手盆", "拖把池",
  "马桶盖", "马桶法兰", "水箱配件", "进水阀", "排水阀",
  "沐浴柱", "浴缸", "淋浴房",
  "地漏芯", "下水器", "角阀",
  "加热棒", "热水器", "小厨宝",
  // ── 水暖 ──
  "暖气片", "散热器", "暖气阀", "温控阀",
  "分水器", "集水器", "地暖管",
  "水泵", "增压泵", "离心泵", "潜水泵",
  // ── 通用 ──
  "接头", "直接", "异径管", "大小头", "管帽",
  "法兰片", "盲板", "过滤器", "Y型过滤器",
  "压力表", "温度表", "流量计",
] as const

/** 常见规格模式 */
export const HARDWARE_SPEC_PATTERNS = [
  /DN\d+/gi,             // DN15, DN20, DN25
  /\d+分/g,              // 4分, 6分
  /\d+寸/g,              // 1寸, 2寸
  /M\d+(?:x\d+)?/gi,     // M8, M10, M8x30
  /\d+(?:\.\d+)?平方/g,  // 2.5平方, 4平方
  /\d+(?:\.\d+)?mm/gi,   // 20mm, 25mm
  /\d+(?:\.\d+)?米/g,    // 3米, 5米
  /\d+(?:\.\d+)?升/g,    // 5升, 18升
] as const

/** 常见五金品牌 */
export const HARDWARE_BRANDS = [
  "德力西", "公牛", "正泰", "施耐德", "西门子", "ABB",
  "联塑", "日丰", "伟星", "公元",
  "九牧", "箭牌", "TOTO", "科勒",
  "多乐士", "立邦", "三棵树",
  "博世", "牧田", "东成", "大有",
] as const

/** 数量模式：数字 + 单位 */
export const QUANTITY_PATTERN =
  /(\d+(?:\.\d+)?)\s*(个|根|米|卷|包|箱|块|把|套|件|条|片|支|瓶|桶|升|斤|公斤)/g

/** 五金店常见词汇（用于分词） */
export const HARDWARE_VOCABULARY = [
  ...HARDWARE_PRODUCT_NAMES,
  "库存", "价格", "多少钱", "位置", "货架",
  "安装", "怎么装", "搭配", "配套", "替代",
  "报价", "批量", "便宜", "优惠",
] as const

/** 五金店实体接口 */
export interface HardwareEntities {
  productNames: string[]
  specs: string[]
  brands: string[]
  quantities: Array<{ value: number; unit: string }>
  /** 客户标识（如客户ID、姓名） */
  customerId?: string
  /** 记忆键 */
  memoryKey?: string
  /** 记忆值 */
  memoryValue?: string
}

/**
 * 从用户消息中提取实体
 */
export function extractEntities(message: string): HardwareEntities {
  const entities: HardwareEntities = {
    productNames: [],
    specs: [],
    quantities: [],
    brands: [],
  }

  // 提取产品名称
  for (const name of HARDWARE_PRODUCT_NAMES) {
    if (message.includes(name)) {
      entities.productNames.push(name)
    }
  }

  // 提取规格
  for (const pattern of HARDWARE_SPEC_PATTERNS) {
    const matches = message.match(pattern)
    if (matches) {
      entities.specs.push(...matches)
    }
  }

  // 提取品牌
  for (const brand of HARDWARE_BRANDS) {
    if (message.includes(brand)) {
      entities.brands.push(brand)
    }
  }

  // 提取数量
  const qtyMatches = message.matchAll(QUANTITY_PATTERN)
  for (const match of qtyMatches) {
    const value = match[1] ? parseFloat(match[1]) : NaN
    const unit = match[2] || ""
    if (!Number.isNaN(value)) {
      entities.quantities.push({ value, unit })
    }
  }

  // 提取客户ID（如"客户A123"、"张先生"）
  const customerMatch = message.match(/客户\s*([A-Za-z0-9]+)|([张李王刘陈杨赵黄周吴徐孙马胡朱郭何罗高林])\s*(先生|女士|老板)/)
  if (customerMatch) {
    entities.customerId = customerMatch[1] || customerMatch[2] + (customerMatch[3] || "")
  }

  return entities
}
