/**
 * 搜索纠错模块 - 五金店场景
 *
 * 功能：
 * 1. 常见错别字纠正（100+组）：水笼头→水龙头、伐门→阀门
 * 2. 同音字替换（50+组）：代/带→料带、伐/阀→阀门
 * 3. 拼音错误纠正（30+组）：shuilongtou→水龙头
 * 4. 编辑距离（Levenshtein）模糊匹配
 *
 * 集成方式：在搜索前执行纠错，返回纠正后的关键词供搜索使用
 */

// ─── 类型定义 ──────────────────────────────────────────────────────────────────

/** 纠错结果 */
export interface CorrectionResult {
  /** 原始输入 */
  readonly original: string
  /** 纠正后的关键词（可能与原始相同） */
  readonly corrected: string
  /** 是否发生了纠正 */
  readonly wasCorrected: boolean
  /** 纠错来源 */
  readonly source: "typo" | "homophone" | "pinyin" | "levenshtein" | "none"
  /** 置信度 0-1 */
  readonly confidence: number
  /** 纠错提示信息（用于告知用户） */
  readonly hint: string | null
}

/** 错别字映射条目 */
interface TypoMapping {
  /** 错误写法 */
  readonly wrong: string
  /** 正确写法 */
  readonly correct: string
}

/** 同音字映射条目 */
interface HomophoneMapping {
  /** 同音字 */
  readonly char: string
  /** 应替换为的标准字 */
  readonly replacement: string
  /** 适用的产品名上下文（包含该字时才替换） */
  readonly context: string
}

/** 拼音纠错条目 */
interface PinyinMapping {
  /** 错误拼音（小写） */
  readonly pinyin: string
  /** 对应的正确中文 */
  readonly chinese: string
}

// ─── 1. 常见错别字映射（104组）────────────────────────────────────────────────

const TYPO_MAPPINGS: readonly TypoMapping[] = [
  // ═══════════════════════════════════════════════════════════════════════════════
  // 水暖管件类错别字（33组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { wrong: "水笼头", correct: "水龙头" },
  { wrong: "水龙投", correct: "水龙头" },
  { wrong: "水拢头", correct: "水龙头" },
  { wrong: "水隆头", correct: "水龙头" },
  { wrong: "水胧头", correct: "水龙头" },
  { wrong: "笼头", correct: "龙头" },
  { wrong: "伐门", correct: "阀门" },
  { wrong: "伐芯", correct: "阀芯" },
  { wrong: "伐体", correct: "阀体" },
  { wrong: "伐盖", correct: "阀盖" },
  { wrong: "伐杆", correct: "阀杆" },
  { wrong: "罚门", correct: "阀门" },
  { wrong: "弯投", correct: "弯头" },
  { wrong: "三通接投", correct: "三通接头" },
  { wrong: "活接投", correct: "活接头" },
  { wrong: "直接投", correct: "直接头" },
  { wrong: "膨涨螺丝", correct: "膨胀螺丝" },
  { wrong: "膨涨螺栓", correct: "膨胀螺栓" },
  { wrong: "膨涨管", correct: "膨胀管" },
  { wrong: "膨涨", correct: "膨胀" },
  { wrong: "生料代", correct: "生料带" },
  { wrong: "生料袋", correct: "生料带" },
  { wrong: "生胶代", correct: "生胶带" },
  { wrong: "水胶代", correct: "水胶带" },
  { wrong: "玻璃交", correct: "玻璃胶" },
  { wrong: "密封交", correct: "密封胶" },
  { wrong: "防水交", correct: "防水胶" },
  { wrong: "发泡交", correct: "发泡胶" },
  { wrong: "热熔机", correct: "热熔器" },
  { wrong: "PPR官", correct: "PPR管" },
  { wrong: "PVC官", correct: "PVC管" },
  { wrong: "下水官", correct: "下水管" },
  { wrong: "排水官", correct: "排水管" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 电气类错别字（22组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { wrong: "灯炮", correct: "灯泡" },
  { wrong: "电现", correct: "电线" },
  { wrong: "电限", correct: "电线" },
  { wrong: "电献", correct: "电线" },
  { wrong: "开棺", correct: "开关" },
  { wrong: "开官", correct: "开关" },
  { wrong: "开观", correct: "开关" },
  { wrong: "差座", correct: "插座" },
  { wrong: "插做", correct: "插座" },
  { wrong: "短路器", correct: "断路器" },
  { wrong: "段路器", correct: "断路器" },
  { wrong: "漏电宝护器", correct: "漏电保护器" },
  { wrong: "漏保", correct: "漏电保护器" },
  { wrong: "空气开官", correct: "空气开关" },
  { wrong: "空开", correct: "空气开关" },
  { wrong: "灯官", correct: "灯管" },
  { wrong: "灯冠", correct: "灯管" },
  { wrong: "日光灯官", correct: "日光灯管" },
  { wrong: "电占", correct: "电钻" },
  { wrong: "电赞", correct: "电钻" },
  { wrong: "绝源胶带", correct: "绝缘胶带" },
  { wrong: "绝源", correct: "绝缘" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 工具类错别字（16组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { wrong: "班手", correct: "扳手" },
  { wrong: "搬手", correct: "扳手" },
  { wrong: "板手", correct: "扳手" },
  { wrong: "罗丝刀", correct: "螺丝刀" },
  { wrong: "罗丝", correct: "螺丝" },
  { wrong: "罗栓", correct: "螺栓" },
  { wrong: "罗母", correct: "螺母" },
  { wrong: "罗帽", correct: "螺帽" },
  { wrong: "钳之", correct: "钳子" },
  { wrong: "切个机", correct: "切割机" },
  { wrong: "角摸机", correct: "角磨机" },
  { wrong: "万能表", correct: "万用表" },
  { wrong: "沙纸", correct: "砂纸" },
  { wrong: "沙布", correct: "砂布" },
  { wrong: "钻投", correct: "钻头" },
  { wrong: "锤之", correct: "锤子" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 灯具类错别字（10组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { wrong: "吸定灯", correct: "吸顶灯" },
  { wrong: "桶灯", correct: "筒灯" },
  { wrong: "通灯", correct: "筒灯" },
  { wrong: "社灯", correct: "射灯" },
  { wrong: "头光灯", correct: "投光灯" },
  { wrong: "灯代", correct: "灯带" },
  { wrong: "灯待", correct: "灯带" },
  { wrong: "浴坝", correct: "浴霸" },
  { wrong: "振流器", correct: "镇流器" },
  { wrong: "整流器", correct: "镇流器" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 建材类错别字（14组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { wrong: "自攻罗丝", correct: "自攻螺丝" },
  { wrong: "自攻罗钉", correct: "自攻螺丝" },
  { wrong: "膨胀罗丝", correct: "膨胀螺丝" },
  { wrong: "膨胀罗栓", correct: "膨胀螺栓" },
  { wrong: "们锁", correct: "门锁" },
  { wrong: "门索", correct: "门锁" },
  { wrong: "合叶", correct: "合页" },
  { wrong: "和页", correct: "合页" },
  { wrong: "们吸", correct: "门吸" },
  { wrong: "门西", correct: "门吸" },
  { wrong: "逆子粉", correct: "腻子粉" },
  { wrong: "泥子粉", correct: "腻子粉" },
  { wrong: "乳交漆", correct: "乳胶漆" },
  { wrong: "由漆", correct: "油漆" },
  { wrong: "有漆", correct: "油漆" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 其他高频错别字（8组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { wrong: "花撒", correct: "花洒" },
  { wrong: "花洒头", correct: "花洒" },
  { wrong: "地楼", correct: "地漏" },
  { wrong: "地陋", correct: "地漏" },
  { wrong: "水标", correct: "水表" },
  { wrong: "电标", correct: "电表" },
  { wrong: "卷迟", correct: "卷尺" },
  { wrong: "铝扣班", correct: "铝扣板" },
  { wrong: "马痛", correct: "马桶" },
  { wrong: "马捅", correct: "马桶" },
  { wrong: "面旁", correct: "面盆" },
  { wrong: "面盘", correct: "面盆" },
  { wrong: "玉坝", correct: "浴霸" },
  { wrong: "鱼霸", correct: "浴霸" },
  { wrong: "花蓝", correct: "花篮" },
  { wrong: "花兰", correct: "花篮" },
  { wrong: "三角伐", correct: "三角阀" },
  { wrong: "水笼", correct: "水龙头" },
  { wrong: "灯罩", correct: "灯罩" },
  { wrong: "登泡", correct: "灯泡" },
  { wrong: "登管", correct: "灯管" },
  { wrong: "线曹", correct: "线槽" },
  { wrong: "线漕", correct: "线槽" },
  { wrong: "桥加", correct: "桥架" },
  { wrong: "配典箱", correct: "配电箱" },
  { wrong: "培电箱", correct: "配电箱" },
  { wrong: "配电相", correct: "配电箱" },
  { wrong: "角磨", correct: "角磨机" },
  { wrong: "砂论片", correct: "砂轮片" },
  { wrong: "沙轮片", correct: "砂轮片" },
  { wrong: "法蓝", correct: "法兰" },
  { wrong: "法拦", correct: "法兰" },
  { wrong: "止会阀", correct: "止回阀" },
  { wrong: "减呀阀", correct: "减压阀" },
  { wrong: "家俱锁", correct: "家具锁" },
] as const

// ─── 2. 同音字替换（50+组）─────────────────────────────────────────────────────

const HOMOPHONE_MAPPINGS: readonly HomophoneMapping[] = [
  // ═══════════════════════════════════════════════════════════════════════════════
  // 管件类同音字（14组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { char: "代", replacement: "带", context: "生料" },
  { char: "代", replacement: "带", context: "水胶" },
  { char: "代", replacement: "带", context: "灯" },
  { char: "代", replacement: "带", context: "胶" },
  { char: "伐", replacement: "阀", context: "门" },
  { char: "伐", replacement: "阀", context: "芯" },
  { char: "伐", replacement: "阀", context: "体" },
  { char: "伐", replacement: "阀", context: "球" },
  { char: "伐", replacement: "阀", context: "角" },
  { char: "投", replacement: "头", context: "弯" },
  { char: "投", replacement: "头", context: "接" },
  { char: "投", replacement: "头", context: "钻" },
  { char: "投", replacement: "头", context: "灯" },
  { char: "笼", replacement: "龙", context: "水" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 电气类同音字（15组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { char: "炮", replacement: "泡", context: "灯" },
  { char: "现", replacement: "线", context: "电" },
  { char: "限", replacement: "线", context: "电" },
  { char: "献", replacement: "线", context: "电" },
  { char: "棺", replacement: "关", context: "开" },
  { char: "官", replacement: "关", context: "开" },
  { char: "观", replacement: "关", context: "开" },
  { char: "占", replacement: "钻", context: "电" },
  { char: "赞", replacement: "钻", context: "电" },
  { char: "源", replacement: "缘", context: "绝" },
  { char: "做", replacement: "座", context: "插" },
  { char: "差", replacement: "插", context: "座" },
  { char: "短", replacement: "断", context: "路器" },
  { char: "段", replacement: "断", context: "路器" },
  { char: "官", replacement: "管", context: "灯" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 工具类同音字（12组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { char: "班", replacement: "扳", context: "手" },
  { char: "搬", replacement: "扳", context: "手" },
  { char: "板", replacement: "扳", context: "手" },
  { char: "罗", replacement: "螺", context: "丝" },
  { char: "罗", replacement: "螺", context: "栓" },
  { char: "罗", replacement: "螺", context: "母" },
  { char: "罗", replacement: "螺", context: "帽" },
  { char: "沙", replacement: "砂", context: "纸" },
  { char: "沙", replacement: "砂", context: "布" },
  { char: "个", replacement: "割", context: "切" },
  { char: "之", replacement: "子", context: "钳" },
  { char: "之", replacement: "子", context: "锤" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 灯具/建材类同音字（10组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { char: "定", replacement: "顶", context: "吸" },
  { char: "桶", replacement: "筒", context: "灯" },
  { char: "通", replacement: "筒", context: "灯" },
  { char: "社", replacement: "射", context: "灯" },
  { char: "头", replacement: "投", context: "光灯" },
  { char: "待", replacement: "带", context: "灯" },
  { char: "坝", replacement: "霸", context: "浴" },
  { char: "振", replacement: "镇", context: "流器" },
  { char: "叶", replacement: "页", context: "合" },
  { char: "和", replacement: "合", context: "页" },
  { char: "马", replacement: "马桶", context: "桶" },
  { char: "捅", replacement: "桶", context: "马" },
  { char: "旁", replacement: "盆", context: "面" },
  { char: "盘", replacement: "盆", context: "面" },
  { char: "蓝", replacement: "篮", context: "花" },
  { char: "兰", replacement: "篮", context: "花" },
  { char: "登", replacement: "灯", context: "泡" },
  { char: "登", replacement: "灯", context: "管" },
  { char: "曹", replacement: "槽", context: "线" },
  { char: "漕", replacement: "槽", context: "线" },
  { char: "加", replacement: "架", context: "桥" },
  { char: "典", replacement: "电", context: "配" },
  { char: "培", replacement: "配", context: "电箱" },
  { char: "相", replacement: "箱", context: "配电" },
  { char: "论", replacement: "轮", context: "砂" },
  { char: "呀", replacement: "压", context: "减" },
  { char: "蓝", replacement: "兰", context: "法" },
] as const

// ─── 3. 拼音错误纠正（30+组）────────────────────────────────────────────────────

const PINYIN_MAPPINGS: readonly PinyinMapping[] = [
  // ═══════════════════════════════════════════════════════════════════════════════
  // 水暖管件拼音（10组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { pinyin: "shuilongtou", chinese: "水龙头" },
  { pinyin: "longtou", chinese: "龙头" },
  { pinyin: "famen", chinese: "阀门" },
  { pinyin: "qiufa", chinese: "球阀" },
  { pinyin: "jiaofa", chinese: "角阀" },
  { pinyin: "wantou", chinese: "弯头" },
  { pinyin: "santong", chinese: "三通" },
  { pinyin: "shengliaodai", chinese: "生料带" },
  { pinyin: "boliqiao", chinese: "玻璃胶" },
  { pinyin: "huasa", chinese: "花洒" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 电气类拼音（10组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { pinyin: "dengpao", chinese: "灯泡" },
  { pinyin: "dengguan", chinese: "灯管" },
  { pinyin: "dianxian", chinese: "电线" },
  { pinyin: "kaiguan", chinese: "开关" },
  { pinyin: "chazuo", chinese: "插座" },
  { pinyin: "duanluqi", chinese: "断路器" },
  { pinyin: "kongqidakaiguan", chinese: "空气开关" },
  { pinyin: "kongkai", chinese: "空开" },
  { pinyin: "loubaohuqi", chinese: "漏电保护器" },
  { pinyin: "loubao", chinese: "漏保" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 工具类拼音（8组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { pinyin: "banshou", chinese: "扳手" },
  { pinyin: "luosidao", chinese: "螺丝刀" },
  { pinyin: "qianzi", chinese: "钳子" },
  { pinyin: "dianzuan", chinese: "电钻" },
  { pinyin: "qiegeji", chinese: "切割机" },
  { pinyin: "chuizi", chinese: "锤子" },
  { pinyin: "juanzi", chinese: "卷尺" },
  { pinyin: "shazhi", chinese: "砂纸" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 灯具/建材类拼音（5组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { pinyin: "xidingdeng", chinese: "吸顶灯" },
  { pinyin: "tongdeng", chinese: "筒灯" },
  { pinyin: "shadeng", chinese: "射灯" },
  { pinyin: "pengzhangluosi", chinese: "膨胀螺丝" },
  { pinyin: "mensuo", chinese: "门锁" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 卫浴类拼音（8组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { pinyin: "matong", chinese: "马桶" },
  { pinyin: "mianpen", chinese: "面盆" },
  { pinyin: "yuba", chinese: "浴霸" },
  { pinyin: "dilou", chinese: "地漏" },
  { pinyin: "jiaofamen", chinese: "角阀" },
  { pinyin: "ruangao", chinese: "软管" },
  { pinyin: "bolijiao", chinese: "玻璃胶" },
  { pinyin: "falanquan", chinese: "法兰圈" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 五金配件类拼音（6组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { pinyin: "guasuo", chinese: "挂锁" },
  { pinyin: "bimenqi", chinese: "闭门器" },
  { pinyin: "huagui", chinese: "滑轨" },
  { pinyin: "qicheng", chinese: "气撑" },
  { pinyin: "zhoucheng", chinese: "轴承" },
  { pinyin: "jiaoma", chinese: "角码" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 常用混合拼音（6组）
  // ═══════════════════════════════════════════════════════════════════════════════
  { pinyin: "kongkaiguan", chinese: "空气开关" },
  { pinyin: "loubaohuqi", chinese: "漏电保护器" },
  { pinyin: "zhiluqi", chinese: "漏电保护器" },
  { pinyin: "jieduanqi", chinese: "断路器" },
  { pinyin: "rengongguan", chinese: "PPR管" },
  { pinyin: "xiancaogang", chinese: "线槽" },
] as const

// ─── 预构建索引 ────────────────────────────────────────────────────────────────

/** 错别字→正确写法 快速查找表 */
const TYPO_INDEX: Map<string, string> = new Map(
  TYPO_MAPPINGS
    .filter(m => m.wrong !== m.correct) // 过滤自映射
    .map(m => [m.wrong, m.correct]),
)

/** 拼音→中文 快速查找表 */
const PINYIN_INDEX: Map<string, string> = new Map(
  PINYIN_MAPPINGS.map(m => [m.pinyin, m.chinese]),
)

// ─── Levenshtein 编辑距离算法 ──────────────────────────────────────────────────

/**
 * 计算两个字符串的Levenshtein编辑距离
 * 时间复杂度：O(m*n)，空间复杂度：O(min(m,n))
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a.length === 0) return b.length
  if (b.length === 0) return a.length

  // 使用单行滚动数组优化空间
  const m = a.length
  const n = b.length

  // 确保a是较短的字符串以节省空间
  if (m > n) {
    return levenshteinDistance(b, a)
  }

  let prev = Array.from({ length: m + 1 }, (_, i) => i)
  let curr = new Array<number>(m + 1)

  for (let j = 1; j <= n; j++) {
    curr[0] = j
    for (let i = 1; i <= m; i++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[i] = Math.min(
        (prev[i] as number) + 1,      // 删除
        (curr[i - 1] as number) + 1,  // 插入
        (prev[i - 1] as number) + cost, // 替换
      )
    }
    ;[prev, curr] = [curr, prev]
  }

  return prev[m] as number
}

/**
 * 计算相似度（0-1，1表示完全相同）
 */
export function similarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length)
  if (maxLen === 0) return 1
  return 1 - levenshteinDistance(a, b) / maxLen
}

// ─── 纠错引擎 ──────────────────────────────────────────────────────────────────

/**
 * 1. 错别字纠正（精确匹配）
 * 直接查表，速度快
 */
function correctTypo(input: string): { result: string; matched: boolean } {
  // 先尝试整体匹配
  const fullMatch = TYPO_INDEX.get(input)
  if (fullMatch) {
    return { result: fullMatch, matched: true }
  }

  // 尝试子串匹配（最长匹配优先）
  const sortedTypos = [...TYPO_MAPPINGS]
    .filter(m => m.wrong !== m.correct) // 过滤自映射
    .sort((a, b) => b.wrong.length - a.wrong.length)
  let result = input
  let matched = false

  for (const mapping of sortedTypos) {
    if (result.includes(mapping.wrong)) {
      result = result.replaceAll(mapping.wrong, mapping.correct)
      matched = true
    }
  }

  return { result, matched }
}

/**
 * 2. 同音字替换（上下文感知）
 * 只在特定上下文中替换，避免误替换
 */
function replaceHomophones(input: string): { result: string; matched: boolean } {
  let result = input
  let matched = false

  for (const mapping of HOMOPHONE_MAPPINGS) {
    // 检查是否包含目标同音字
    if (!result.includes(mapping.char)) continue

    // 检查上下文是否匹配
    const contextMatch = result.includes(mapping.context)
    if (!contextMatch) continue

    // 在上下文范围内替换
    const pattern = `${mapping.context}${mapping.char}`
    if (result.includes(pattern)) {
      result = result.replaceAll(pattern, `${mapping.context}${mapping.replacement}`)
      matched = true
    }
  }

  return { result, matched }
}

/**
 * 3. 拼音纠错（纯拼音输入）
 * 用户直接输入拼音时纠正
 */
function correctPinyin(input: string): { result: string; matched: boolean } {
  const normalized = input.toLowerCase().trim()

  // 精确匹配
  const exactMatch = PINYIN_INDEX.get(normalized)
  if (exactMatch) {
    return { result: exactMatch, matched: true }
  }

  // 模糊匹配（编辑距离≤2）
  let bestMatch: string | null = null
  let bestDistance = Infinity

  for (const [pinyin, chinese] of PINYIN_INDEX) {
    const dist = levenshteinDistance(normalized, pinyin)
    if (dist < bestDistance && dist <= 2) {
      bestDistance = dist
      bestMatch = chinese
    }
  }

  if (bestMatch && bestDistance <= 2) {
    return { result: bestMatch, matched: true }
  }

  return { result: input, matched: false }
}

/**
 * 4. Levenshtein模糊匹配（基于已知商品名）
 * 对比输入与已知商品名，找最相似的
 */
function fuzzyMatchByLevenshtein(
  input: string,
  knownNames: readonly string[],
  threshold = 0.6,
): { result: string; matched: boolean; confidence: number } {
  if (knownNames.length === 0) {
    return { result: input, matched: false, confidence: 0 }
  }

  let bestMatch = input
  let bestScore = 0

  for (const name of knownNames) {
    const score = similarity(input, name)
    if (score > bestScore && score >= threshold) {
      bestScore = score
      bestMatch = name
    }
  }

  return {
    result: bestMatch,
    matched: bestScore >= threshold,
    confidence: bestScore,
  }
}

// ─── 主纠错函数 ────────────────────────────────────────────────────────────────

/**
 * 对用户输入执行多级纠错
 *
 * 纠错优先级：
 * 1. 错别字纠正（精确匹配，最快）
 * 2. 同音字替换（上下文感知）
 * 3. 拼音纠错（纯拼音输入）
 * 4. Levenshtein模糊匹配（最慢，兜底）
 *
 * @param input 用户输入的搜索关键词
 * @param knownNames 已知商品名称列表（用于模糊匹配）
 * @returns 纠错结果
 */
export function correctSearchQuery(
  input: string,
  knownNames: readonly string[] = [],
): CorrectionResult {
  if (!input || input.trim().length === 0) {
    return {
      original: input,
      corrected: input,
      wasCorrected: false,
      source: "none",
      confidence: 1,
      hint: null,
    }
  }

  const normalized = input.trim()

  // ── 第1级：错别字纠正 ──
  const typoResult = correctTypo(normalized)
  if (typoResult.matched) {
    return {
      original: input,
      corrected: typoResult.result,
      wasCorrected: true,
      source: "typo",
      confidence: 0.95,
      hint: `您是不是要找"${typoResult.result}"？`,
    }
  }

  // ── 第2级：同音字替换 ──
  const homophoneResult = replaceHomophones(normalized)
  if (homophoneResult.matched) {
    return {
      original: input,
      corrected: homophoneResult.result,
      wasCorrected: true,
      source: "homophone",
      confidence: 0.85,
      hint: `已为您替换同音字，搜索"${homophoneResult.result}"`,
    }
  }

  // ── 第3级：拼音纠错 ──
  const pinyinResult = correctPinyin(normalized)
  if (pinyinResult.matched) {
    return {
      original: input,
      corrected: pinyinResult.result,
      wasCorrected: true,
      source: "pinyin",
      confidence: 0.80,
      hint: `拼音识别为"${pinyinResult.result}"`,
    }
  }

  // ── 第4级：Levenshtein模糊匹配 ──
  if (knownNames.length > 0) {
    const fuzzyResult = fuzzyMatchByLevenshtein(normalized, knownNames, 0.6)
    if (fuzzyResult.matched) {
      return {
        original: input,
        corrected: fuzzyResult.result,
        wasCorrected: true,
        source: "levenshtein",
        confidence: fuzzyResult.confidence,
        hint: `您是不是要找"${fuzzyResult.result}"？`,
      }
    }
  }

  // ── 无纠错 ──
  return {
    original: input,
    corrected: normalized,
    wasCorrected: false,
    source: "none",
    confidence: 1,
    hint: null,
  }
}

/**
 * 批量纠错（用于多个关键词）
 */
export function correctSearchQueries(
  inputs: readonly string[],
  knownNames: readonly string[] = [],
): readonly CorrectionResult[] {
  return inputs.map(input => correctSearchQuery(input, knownNames))
}

/**
 * 快速检查：是否为已知错别字
 */
export function isKnownTypo(text: string): boolean {
  return TYPO_INDEX.has(text)
}

/**
 * 快速检查：是否为已知拼音
 */
export function isKnownPinyin(text: string): boolean {
  return PINYIN_INDEX.has(text.toLowerCase().trim())
}

/**
 * 获取错别字的正确写法（如已知）
 */
export function getTypoCorrection(text: string): string | null {
  return TYPO_INDEX.get(text) ?? null
}

/**
 * 获取拼音对应的中文（如已知）
 */
export function getPinyinMapping(pinyin: string): string | null {
  return PINYIN_INDEX.get(pinyin.toLowerCase().trim()) ?? null
}

/**
 * 统计纠错库大小
 */
export function getCorrectionStats(): {
  readonly typoCount: number
  readonly homophoneCount: number
  readonly pinyinCount: number
  readonly total: number
} {
  return {
    typoCount: TYPO_MAPPINGS.length,
    homophoneCount: HOMOPHONE_MAPPINGS.length,
    pinyinCount: PINYIN_MAPPINGS.length,
    total: TYPO_MAPPINGS.length + HOMOPHONE_MAPPINGS.length + PINYIN_MAPPINGS.length,
  }
}
