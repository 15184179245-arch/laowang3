/**
 * 推荐规则引擎 - 五金店AI店员助手
 *
 * 三大推荐能力：
 * 1. 搭配推荐（cross_sell）：买A还需要什么B
 * 2. 替代品推荐（alternative）：换品牌/规格/档次
 * 3. 场景推荐（scenario）：根据使用场景推荐商品组合
 *
 * 附加能力：
 * - 客户偏好学习：记录购买历史，分析频率，推荐常用商品
 *
 * 用法：
 *   import { matchCrossSell, matchAlternative, matchScenario } from './recommendation-rules'
 *   const crossSell = matchCrossSell('水龙头')
 *   // → ['生料带', '角阀', '软管']
 */
// ─── 搭配推荐规则（55条） ─────────────────────────────────────────────────────
export const CROSS_SELL_RULES = [
    // ═══════════════════════════════════════════════════════════════════════════════
    // 水暖类（20条）
    // ═══════════════════════════════════════════════════════════════════════════════
    {
        id: "cs-faucet",
        type: "cross_sell",
        triggerProduct: "水龙头",
        recommendedProducts: ["生料带", "角阀", "软管"],
        priority: 10,
        reason: "水龙头安装必备三件套",
    },
    {
        id: "cs-angle-valve",
        type: "cross_sell",
        triggerProduct: "角阀",
        recommendedProducts: ["生料带", "软管", "扳手"],
        priority: 9,
        reason: "角阀安装需要密封和连接件",
    },
    {
        id: "cs-shower",
        type: "cross_sell",
        triggerProduct: "花洒",
        recommendedProducts: ["软管", "角阀", "生料带", "密封圈"],
        priority: 9,
        reason: "花洒安装需要全套水路配件",
    },
    {
        id: "cs-toilet",
        type: "cross_sell",
        triggerProduct: "马桶",
        recommendedProducts: ["法兰圈", "角阀", "软管", "玻璃胶"],
        priority: 10,
        reason: "马桶安装需要密封和固定",
    },
    {
        id: "cs-drain",
        type: "cross_sell",
        triggerProduct: "地漏",
        recommendedProducts: ["下水管", "存水弯", "玻璃胶", "PVC胶水"],
        priority: 8,
        reason: "地漏安装需要排水管件和密封",
    },
    {
        id: "cs-ppr-pipe",
        type: "cross_sell",
        triggerProduct: "PPR管",
        recommendedProducts: ["弯头", "三通", "管箍", "生料带", "阀门"],
        priority: 9,
        reason: "PPR管安装需要各种管件",
    },
    {
        id: "cs-pvc-pipe",
        type: "cross_sell",
        triggerProduct: "PVC管",
        recommendedProducts: ["弯头", "三通", "管箍", "PVC胶水"],
        priority: 9,
        reason: "PVC管安装需要专用管件和胶水",
    },
    {
        id: "cs-elbow",
        type: "cross_sell",
        triggerProduct: "弯头",
        recommendedProducts: ["三通", "管箍", "生料带"],
        priority: 7,
        reason: "弯头常与三通、管箍配合使用",
    },
    {
        id: "cs-tee",
        type: "cross_sell",
        triggerProduct: "三通",
        recommendedProducts: ["弯头", "管箍", "生料带"],
        priority: 7,
        reason: "三通常与弯头、管箍配合使用",
    },
    {
        id: "cs-valve",
        type: "cross_sell",
        triggerProduct: "阀门",
        recommendedProducts: ["生料带", "扳手", "管箍"],
        priority: 8,
        reason: "阀门安装需要密封和工具",
    },
    {
        id: "cs-ball-valve",
        type: "cross_sell",
        triggerProduct: "球阀",
        recommendedProducts: ["生料带", "扳手", "管箍"],
        priority: 8,
        reason: "球阀安装需要密封和工具",
    },
    {
        id: "cs-check-valve",
        type: "cross_sell",
        triggerProduct: "止回阀",
        recommendedProducts: ["生料带", "管箍", "扳手"],
        priority: 7,
        reason: "止回阀安装需要密封件",
    },
    {
        id: "cs-pressure-valve",
        type: "cross_sell",
        triggerProduct: "减压阀",
        recommendedProducts: ["生料带", "压力表", "管箍"],
        priority: 7,
        reason: "减压阀安装需要压力监测",
    },
    {
        id: "cs-water-heater",
        type: "cross_sell",
        triggerProduct: "热水器",
        recommendedProducts: ["角阀", "软管", "PPR管", "生料带", "膨胀螺丝"],
        priority: 9,
        reason: "热水器安装需要水路和固定件",
    },
    {
        id: "cs-sink",
        type: "cross_sell",
        triggerProduct: "水槽",
        recommendedProducts: ["水龙头", "下水管", "存水弯", "玻璃胶", "生料带"],
        priority: 8,
        reason: "水槽安装需要龙头和排水系统",
    },
    {
        id: "cs-basin",
        type: "cross_sell",
        triggerProduct: "洗手盆",
        recommendedProducts: ["水龙头", "下水管", "角阀", "软管", "玻璃胶"],
        priority: 8,
        reason: "洗手盆安装需要龙头和排水配件",
    },
    {
        id: "cs-radiator",
        type: "cross_sell",
        triggerProduct: "暖气片",
        recommendedProducts: ["阀门", "温控阀", "排气阀", "生料带", "管箍"],
        priority: 8,
        reason: "暖气片安装需要阀门和排气",
    },
    {
        id: "cs-floor-heating",
        type: "cross_sell",
        triggerProduct: "地暖管",
        recommendedProducts: ["分水器", "阀门", "生料带", "保温管"],
        priority: 8,
        reason: "地暖系统需要分水器和保温",
    },
    {
        id: "cs-water-meter",
        type: "cross_sell",
        triggerProduct: "水表",
        recommendedProducts: ["阀门", "管箍", "生料带"],
        priority: 7,
        reason: "水表安装需要阀门控制",
    },
    {
        id: "cs-sealant",
        type: "cross_sell",
        triggerProduct: "玻璃胶",
        recommendedProducts: ["胶枪", "美纹纸", "刮板"],
        priority: 6,
        reason: "玻璃胶施工需要辅助工具",
    },
    {
        id: "cs-hose",
        type: "cross_sell",
        triggerProduct: "软管",
        recommendedProducts: ["密封圈", "生料带", "扳手"],
        priority: 7,
        reason: "软管安装需要密封件",
    },
    {
        id: "cs-floor-drain",
        type: "cross_sell",
        triggerProduct: "地漏",
        recommendedProducts: ["防臭芯", "PVC胶水", "下水管", "玻璃胶"],
        priority: 8,
        reason: "地漏安装需要防臭和排水件",
    },
    {
        id: "cs-ppr-fusion",
        type: "cross_sell",
        triggerProduct: "热熔机",
        recommendedProducts: ["PPR管", "弯头", "三通", "管箍", "生料带"],
        priority: 8,
        reason: "热熔机用于PPR管安装",
    },
    {
        id: "cs-water-meter-valve",
        type: "cross_sell",
        triggerProduct: "水表",
        recommendedProducts: ["阀门", "管箍", "生料带", "扳手"],
        priority: 7,
        reason: "水表安装需要阀门和密封",
    },
    {
        id: "cs-flange",
        type: "cross_sell",
        triggerProduct: "法兰",
        recommendedProducts: ["法兰垫片", "螺栓", "螺母", "生料带"],
        priority: 7,
        reason: "法兰连接需要垫片和紧固件",
    },
    {
        id: "cs-pvc-glue",
        type: "cross_sell",
        triggerProduct: "PVC胶水",
        recommendedProducts: ["PVC管", "弯头", "三通", "毛刷"],
        priority: 6,
        reason: "PVC胶水用于PVC管件粘接",
    },
    {
        id: "cs-expansion-bolt",
        type: "cross_sell",
        triggerProduct: "膨胀螺丝",
        recommendedProducts: ["电钻", "钻头", "扳手", "螺丝刀"],
        priority: 7,
        reason: "膨胀螺丝安装需要电钻和工具",
    },
    {
        id: "cs-check-valve-install",
        type: "cross_sell",
        triggerProduct: "止回阀",
        recommendedProducts: ["生料带", "管箍", "扳手", "阀门"],
        priority: 7,
        reason: "止回阀安装需要密封和旁通阀门",
    },
    {
        id: "cs-pressure-gauge",
        type: "cross_sell",
        triggerProduct: "压力表",
        recommendedProducts: ["阀门", "生料带", "管箍"],
        priority: 6,
        reason: "压力表安装需要阀门控制",
    },
    // ═══════════════════════════════════════════════════════════════════════════════
    // 电气类（15条）
    // ═══════════════════════════════════════════════════════════════════════════════
    {
        id: "cs-switch",
        type: "cross_sell",
        triggerProduct: "开关",
        recommendedProducts: ["插座", "电线", "接线盒", "绝缘胶带"],
        priority: 9,
        reason: "开关安装需要配套电气件",
    },
    {
        id: "cs-socket",
        type: "cross_sell",
        triggerProduct: "插座",
        recommendedProducts: ["开关", "电线", "底盒", "绝缘胶带"],
        priority: 9,
        reason: "插座安装需要配套电气件",
    },
    {
        id: "cs-wire",
        type: "cross_sell",
        triggerProduct: "电线",
        recommendedProducts: ["开关", "插座", "绝缘胶带", "线管", "接线盒"],
        priority: 8,
        reason: "电线布线需要开关插座和保护",
    },
    {
        id: "cs-cable",
        type: "cross_sell",
        triggerProduct: "电缆",
        recommendedProducts: ["接线端子", "绝缘胶带", "线槽", "扎带"],
        priority: 8,
        reason: "电缆安装需要连接和保护件",
    },
    {
        id: "cs-breaker",
        type: "cross_sell",
        triggerProduct: "断路器",
        recommendedProducts: ["空气开关", "电线", "配电箱", "绝缘胶带"],
        priority: 9,
        reason: "断路器安装需要配电箱和线路",
    },
    {
        id: "cs-ccb",
        type: "cross_sell",
        triggerProduct: "空气开关",
        recommendedProducts: ["断路器", "漏电保护器", "电线", "配电箱"],
        priority: 9,
        reason: "空气开关是配电系统核心",
    },
    {
        id: "cs-elcb",
        type: "cross_sell",
        triggerProduct: "漏电保护器",
        recommendedProducts: ["空气开关", "电线", "配电箱", "接地线"],
        priority: 9,
        reason: "漏电保护器需要可靠接地",
    },
    {
        id: "cs-led-light",
        type: "cross_sell",
        triggerProduct: "LED灯",
        recommendedProducts: ["开关", "电线", "绝缘胶带", "灯头"],
        priority: 8,
        reason: "LED灯安装需要电气配件",
    },
    {
        id: "cs-bulb",
        type: "cross_sell",
        triggerProduct: "灯泡",
        recommendedProducts: ["灯头", "开关", "电线"],
        priority: 7,
        reason: "灯泡安装需要灯头和开关",
    },
    {
        id: "cs-tube-light",
        type: "cross_sell",
        triggerProduct: "灯管",
        recommendedProducts: ["灯架", "启辉器", "镇流器", "开关"],
        priority: 7,
        reason: "灯管安装需要灯架和启动件",
    },
    {
        id: "cs-spotlight",
        type: "cross_sell",
        triggerProduct: "射灯",
        recommendedProducts: ["变压器", "电线", "开关", "绝缘胶带"],
        priority: 7,
        reason: "射灯安装需要变压器",
    },
    {
        id: "cs-downlight",
        type: "cross_sell",
        triggerProduct: "筒灯",
        recommendedProducts: ["变压器", "电线", "开关", "绝缘胶带"],
        priority: 7,
        reason: "筒灯安装需要变压器",
    },
    {
        id: "cs-conduit",
        type: "cross_sell",
        triggerProduct: "线管",
        recommendedProducts: ["弯头", "接头", "管卡", "电线"],
        priority: 7,
        reason: "线管安装需要管件和固定",
    },
    {
        id: "cs-tape",
        type: "cross_sell",
        triggerProduct: "绝缘胶带",
        recommendedProducts: ["电线", "接线端子", "电笔"],
        priority: 6,
        reason: "绝缘胶带用于电线连接保护",
    },
    {
        id: "cs-junction-box",
        type: "cross_sell",
        triggerProduct: "接线盒",
        recommendedProducts: ["电线", "绝缘胶带", "接线端子", "螺丝"],
        priority: 7,
        reason: "接线盒用于电线连接保护",
    },
    {
        id: "cs-distribution-box",
        type: "cross_sell",
        triggerProduct: "配电箱",
        recommendedProducts: ["空气开关", "漏电保护器", "断路器", "电线", "接线端子"],
        priority: 9,
        reason: "配电箱需要安装断路器和接线",
    },
    {
        id: "cs-wire-connector",
        type: "cross_sell",
        triggerProduct: "接线端子",
        recommendedProducts: ["电线", "绝缘胶带", "剥线钳"],
        priority: 6,
        reason: "接线端子需要剥线和绝缘",
    },
    {
        id: "cs-light-strip",
        type: "cross_sell",
        triggerProduct: "灯带",
        recommendedProducts: ["驱动电源", "开关", "插头", "铝槽"],
        priority: 7,
        reason: "灯带需要驱动电源和安装配件",
    },
    {
        id: "cs-ceiling-light",
        type: "cross_sell",
        triggerProduct: "吸顶灯",
        recommendedProducts: ["螺丝", "膨胀螺丝", "电线", "开关"],
        priority: 7,
        reason: "吸顶灯安装需要固定件和电气",
    },
    {
        id: "cs-smoke-detector",
        type: "cross_sell",
        triggerProduct: "烟感报警器",
        recommendedProducts: ["电池", "螺丝", "膨胀螺丝"],
        priority: 6,
        reason: "烟感报警器需要电池和固定",
    },
    {
        id: "cs-emergency-light",
        type: "cross_sell",
        triggerProduct: "应急灯",
        recommendedProducts: ["电线", "开关", "膨胀螺丝"],
        priority: 6,
        reason: "应急灯需要电气连接和固定",
    },
    // ═══════════════════════════════════════════════════════════════════════════════
    // 门窗五金类（10条）
    // ═══════════════════════════════════════════════════════════════════════════════
    {
        id: "cs-door-lock",
        type: "cross_sell",
        triggerProduct: "门锁",
        recommendedProducts: ["锁芯", "合页", "门吸", "螺丝"],
        priority: 9,
        reason: "门锁安装需要全套五金",
    },
    {
        id: "cs-lock-cylinder",
        type: "cross_sell",
        triggerProduct: "锁芯",
        recommendedProducts: ["门锁", "钥匙", "螺丝刀"],
        priority: 8,
        reason: "锁芯更换需要匹配门锁",
    },
    {
        id: "cs-hinge",
        type: "cross_sell",
        triggerProduct: "合页",
        recommendedProducts: ["螺丝", "门吸", "拉手"],
        priority: 7,
        reason: "合页安装需要固定件",
    },
    {
        id: "cs-door-stop",
        type: "cross_sell",
        triggerProduct: "门吸",
        recommendedProducts: ["合页", "螺丝", "膨胀螺丝"],
        priority: 6,
        reason: "门吸安装需要固定件",
    },
    {
        id: "cs-handle",
        type: "cross_sell",
        triggerProduct: "拉手",
        recommendedProducts: ["螺丝", "合页", "门吸"],
        priority: 6,
        reason: "拉手安装需要螺丝固定",
    },
    {
        id: "cs-seal-strip",
        type: "cross_sell",
        triggerProduct: "密封条",
        recommendedProducts: ["玻璃胶", "剪刀"],
        priority: 5,
        reason: "密封条安装需要辅助工具",
    },
    {
        id: "cs-window-lock",
        type: "cross_sell",
        triggerProduct: "窗锁",
        recommendedProducts: ["合页", "密封条", "螺丝"],
        priority: 7,
        reason: "窗锁安装需要配套五金",
    },
    {
        id: "cs-curtain-rod",
        type: "cross_sell",
        triggerProduct: "窗帘杆",
        recommendedProducts: ["支架", "膨胀螺丝", "螺丝刀", "电钻"],
        priority: 6,
        reason: "窗帘杆安装需要固定件",
    },
    {
        id: "cs-sliding-door",
        type: "cross_sell",
        triggerProduct: "移门",
        recommendedProducts: ["滑轨", "滑轮", "拉手", "限位器"],
        priority: 8,
        reason: "移门安装需要轨道系统",
    },
    {
        id: "cs-door-frame",
        type: "cross_sell",
        triggerProduct: "门框",
        recommendedProducts: ["发泡剂", "密封条", "螺丝", "合页"],
        priority: 7,
        reason: "门框安装需要密封和五金",
    },
    // ═══════════════════════════════════════════════════════════════════════════════
    // 工具类（10条）
    // ═══════════════════════════════════════════════════════════════════════════════
    {
        id: "cs-drill",
        type: "cross_sell",
        triggerProduct: "电钻",
        recommendedProducts: ["钻头", "膨胀螺丝", "螺丝", "护目镜"],
        priority: 8,
        reason: "电钻使用需要钻头和固定件",
    },
    {
        id: "cs-wrench",
        type: "cross_sell",
        triggerProduct: "扳手",
        recommendedProducts: ["生料带", "管箍", "螺丝"],
        priority: 6,
        reason: "扳手常用于管道安装",
    },
    {
        id: "cs-plier",
        type: "cross_sell",
        triggerProduct: "钳子",
        recommendedProducts: ["绝缘胶带", "电线", "螺丝"],
        priority: 6,
        reason: "钳子常用于电气作业",
    },
    {
        id: "cs-screwdriver",
        type: "cross_sell",
        triggerProduct: "螺丝刀",
        recommendedProducts: ["螺丝", "膨胀螺丝", "绝缘胶带"],
        priority: 6,
        reason: "螺丝刀需要配套螺丝",
    },
    {
        id: "cs-grinder",
        type: "cross_sell",
        triggerProduct: "切割机",
        recommendedProducts: ["切割片", "护目镜", "手套"],
        priority: 8,
        reason: "切割机需要切割片和防护",
    },
    {
        id: "cs-level",
        type: "cross_sell",
        triggerProduct: "水平尺",
        recommendedProducts: ["铅笔", "卷尺", "墨斗"],
        priority: 5,
        reason: "水平尺常与测量工具配合",
    },
    {
        id: "cs-tape-measure",
        type: "cross_sell",
        triggerProduct: "卷尺",
        recommendedProducts: ["铅笔", "水平尺", "计算器"],
        priority: 4,
        reason: "卷尺常与标记工具配合",
    },
    {
        id: "cs-hammer",
        type: "cross_sell",
        triggerProduct: "锤子",
        recommendedProducts: ["钉子", "膨胀螺丝", "凿子"],
        priority: 5,
        reason: "锤子需要配套钉子",
    },
    {
        id: "cs-saw",
        type: "cross_sell",
        triggerProduct: "锯子",
        recommendedProducts: ["锯条", "卷尺", "铅笔", "夹子"],
        priority: 6,
        reason: "锯子需要备用锯条",
    },
    {
        id: "cs-glue-gun",
        type: "cross_sell",
        triggerProduct: "胶枪",
        recommendedProducts: ["玻璃胶", "美纹纸", "刮板"],
        priority: 6,
        reason: "胶枪需要配套胶管",
    },
];
// ─── 替代品推荐规则（55条） ────────────────────────────────────────────────────
export const ALTERNATIVE_RULES = [
    // ═══════════════════════════════════════════════════════════════════════════════
    // 品牌替代（20条）
    // ═══════════════════════════════════════════════════════════════════════════════
    {
        id: "alt-brand-delixi",
        type: "alternative",
        triggerProduct: "开关",
        recommendedProducts: ["公牛", "正泰", "施耐德", "西门子"],
        priority: 9,
        triggerBrand: "德力西",
        alternativeType: "brand",
        reason: "开关品牌替代推荐",
    },
    {
        id: "alt-brand-bull",
        type: "alternative",
        triggerProduct: "开关",
        recommendedProducts: ["德力西", "正泰", "施耐德", "西门子"],
        priority: 9,
        triggerBrand: "公牛",
        alternativeType: "brand",
        reason: "开关品牌替代推荐",
    },
    {
        id: "alt-brand-chint",
        type: "alternative",
        triggerProduct: "开关",
        recommendedProducts: ["德力西", "公牛", "施耐德", "西门子"],
        priority: 9,
        triggerBrand: "正泰",
        alternativeType: "brand",
        reason: "开关品牌替代推荐",
    },
    {
        id: "alt-brand-schneider",
        type: "alternative",
        triggerProduct: "开关",
        recommendedProducts: ["德力西", "公牛", "正泰", "西门子"],
        priority: 8,
        triggerBrand: "施耐德",
        alternativeType: "brand",
        reason: "开关品牌替代推荐",
    },
    {
        id: "alt-brand-siemens",
        type: "alternative",
        triggerProduct: "开关",
        recommendedProducts: ["德力西", "公牛", "正泰", "施耐德"],
        priority: 8,
        triggerBrand: "西门子",
        alternativeType: "brand",
        reason: "开关品牌替代推荐",
    },
    {
        id: "alt-brand-faucet-1",
        type: "alternative",
        triggerProduct: "水龙头",
        recommendedProducts: ["九牧", "箭牌", "科勒", "TOTO"],
        priority: 8,
        triggerBrand: "摩恩",
        alternativeType: "brand",
        reason: "水龙头品牌替代推荐",
    },
    {
        id: "alt-brand-faucet-2",
        type: "alternative",
        triggerProduct: "水龙头",
        recommendedProducts: ["摩恩", "箭牌", "科勒", "TOTO"],
        priority: 8,
        triggerBrand: "九牧",
        alternativeType: "brand",
        reason: "水龙头品牌替代推荐",
    },
    {
        id: "alt-brand-faucet-3",
        type: "alternative",
        triggerProduct: "水龙头",
        recommendedProducts: ["摩恩", "九牧", "科勒", "TOTO"],
        priority: 8,
        triggerBrand: "箭牌",
        alternativeType: "brand",
        reason: "水龙头品牌替代推荐",
    },
    {
        id: "alt-brand-shower-1",
        type: "alternative",
        triggerProduct: "花洒",
        recommendedProducts: ["九牧", "箭牌", "科勒", "汉斯格雅"],
        priority: 8,
        triggerBrand: "摩恩",
        alternativeType: "brand",
        reason: "花洒品牌替代推荐",
    },
    {
        id: "alt-brand-shower-2",
        type: "alternative",
        triggerProduct: "花洒",
        recommendedProducts: ["摩恩", "箭牌", "科勒", "汉斯格雅"],
        priority: 8,
        triggerBrand: "九牧",
        alternativeType: "brand",
        reason: "花洒品牌替代推荐",
    },
    {
        id: "alt-brand-lock-1",
        type: "alternative",
        triggerProduct: "门锁",
        recommendedProducts: ["王力", "盼盼", "美心", "步阳"],
        priority: 7,
        triggerBrand: "固力",
        alternativeType: "brand",
        reason: "门锁品牌替代推荐",
    },
    {
        id: "alt-brand-lock-2",
        type: "alternative",
        triggerProduct: "门锁",
        recommendedProducts: ["固力", "盼盼", "美心", "步阳"],
        priority: 7,
        triggerBrand: "王力",
        alternativeType: "brand",
        reason: "门锁品牌替代推荐",
    },
    {
        id: "alt-brand-led-1",
        type: "alternative",
        triggerProduct: "LED灯",
        recommendedProducts: ["欧普", "佛山照明", "雷士", "三雄极光"],
        priority: 7,
        triggerBrand: "飞利浦",
        alternativeType: "brand",
        reason: "LED灯品牌替代推荐",
    },
    {
        id: "alt-brand-led-2",
        type: "alternative",
        triggerProduct: "LED灯",
        recommendedProducts: ["飞利浦", "佛山照明", "雷士", "三雄极光"],
        priority: 7,
        triggerBrand: "欧普",
        alternativeType: "brand",
        reason: "LED灯品牌替代推荐",
    },
    {
        id: "alt-brand-wire-1",
        type: "alternative",
        triggerProduct: "电线",
        recommendedProducts: ["远东", "熊猫", "正泰", "德力西"],
        priority: 7,
        triggerBrand: "宝胜",
        alternativeType: "brand",
        reason: "电线品牌替代推荐",
    },
    {
        id: "alt-brand-wire-2",
        type: "alternative",
        triggerProduct: "电线",
        recommendedProducts: ["宝胜", "熊猫", "正泰", "德力西"],
        priority: 7,
        triggerBrand: "远东",
        alternativeType: "brand",
        reason: "电线品牌替代推荐",
    },
    {
        id: "alt-brand-valve-1",
        type: "alternative",
        triggerProduct: "阀门",
        recommendedProducts: ["埃美柯", "杰克龙", "永享", "盾安"],
        priority: 7,
        triggerBrand: "皇冠",
        alternativeType: "brand",
        reason: "阀门品牌替代推荐",
    },
    {
        id: "alt-brand-valve-2",
        type: "alternative",
        triggerProduct: "阀门",
        recommendedProducts: ["皇冠", "杰克龙", "永享", "盾安"],
        priority: 7,
        triggerBrand: "埃美柯",
        alternativeType: "brand",
        reason: "阀门品牌替代推荐",
    },
    {
        id: "alt-brand-drill-1",
        type: "alternative",
        triggerProduct: "电钻",
        recommendedProducts: ["东成", "大有", "威克士", "博世"],
        priority: 7,
        triggerBrand: "牧田",
        alternativeType: "brand",
        reason: "电钻品牌替代推荐",
    },
    {
        id: "alt-brand-drill-2",
        type: "alternative",
        triggerProduct: "电钻",
        recommendedProducts: ["牧田", "大有", "威克士", "博世"],
        priority: 7,
        triggerBrand: "东成",
        alternativeType: "brand",
        reason: "电钻品牌替代推荐",
    },
    // ═══════════════════════════════════════════════════════════════════════════════
    // 规格替代（20条）
    // ═══════════════════════════════════════════════════════════════════════════════
    {
        id: "alt-spec-dn15",
        type: "alternative",
        triggerProduct: "弯头",
        recommendedProducts: ["DN20弯头", "DN25弯头"],
        priority: 8,
        keywords: ["DN15", "4分"],
        alternativeType: "spec",
        reason: "DN15可升级为DN20或DN25",
    },
    {
        id: "alt-spec-dn20",
        type: "alternative",
        triggerProduct: "弯头",
        recommendedProducts: ["DN15弯头", "DN25弯头", "DN32弯头"],
        priority: 8,
        keywords: ["DN20", "6分"],
        alternativeType: "spec",
        reason: "DN20可选小一号或大一号",
    },
    {
        id: "alt-spec-dn25",
        type: "alternative",
        triggerProduct: "弯头",
        recommendedProducts: ["DN20弯头", "DN32弯头", "DN40弯头"],
        priority: 8,
        keywords: ["DN25", "1寸"],
        alternativeType: "spec",
        reason: "DN25可选小一号或大一号",
    },
    {
        id: "alt-spec-wire-15",
        type: "alternative",
        triggerProduct: "电线",
        recommendedProducts: ["2.5平方电线", "4平方电线"],
        priority: 8,
        keywords: ["1.5平方"],
        alternativeType: "spec",
        reason: "1.5平方可升级为2.5平方",
    },
    {
        id: "alt-spec-wire-25",
        type: "alternative",
        triggerProduct: "电线",
        recommendedProducts: ["1.5平方电线", "4平方电线", "6平方电线"],
        priority: 8,
        keywords: ["2.5平方"],
        alternativeType: "spec",
        reason: "2.5平方可选小一号或大一号",
    },
    {
        id: "alt-spec-wire-4",
        type: "alternative",
        triggerProduct: "电线",
        recommendedProducts: ["2.5平方电线", "6平方电线", "10平方电线"],
        priority: 8,
        keywords: ["4平方"],
        alternativeType: "spec",
        reason: "4平方可选小一号或大一号",
    },
    {
        id: "alt-spec-ppr-20",
        type: "alternative",
        triggerProduct: "PPR管",
        recommendedProducts: ["DN25 PPR管", "DN32 PPR管"],
        priority: 7,
        keywords: ["DN20"],
        alternativeType: "spec",
        reason: "DN20 PPR管可升级为DN25",
    },
    {
        id: "alt-spec-ppr-25",
        type: "alternative",
        triggerProduct: "PPR管",
        recommendedProducts: ["DN20 PPR管", "DN32 PPR管", "DN40 PPR管"],
        priority: 7,
        keywords: ["DN25"],
        alternativeType: "spec",
        reason: "DN25 PPR管可选小一号或大一号",
    },
    {
        id: "alt-spec-pvc-50",
        type: "alternative",
        triggerProduct: "PVC管",
        recommendedProducts: ["DN75 PVC管", "DN110 PVC管"],
        priority: 7,
        keywords: ["DN50"],
        alternativeType: "spec",
        reason: "DN50 PVC管可升级为DN75",
    },
    {
        id: "alt-spec-pvc-75",
        type: "alternative",
        triggerProduct: "PVC管",
        recommendedProducts: ["DN50 PVC管", "DN110 PVC管"],
        priority: 7,
        keywords: ["DN75"],
        alternativeType: "spec",
        reason: "DN75 PVC管可选小一号或大一号",
    },
    {
        id: "alt-spec-breaker-16",
        type: "alternative",
        triggerProduct: "空气开关",
        recommendedProducts: ["20A空气开关", "32A空气开关"],
        priority: 7,
        keywords: ["16A"],
        alternativeType: "spec",
        reason: "16A可升级为20A或32A",
    },
    {
        id: "alt-spec-breaker-20",
        type: "alternative",
        triggerProduct: "空气开关",
        recommendedProducts: ["16A空气开关", "32A空气开关", "40A空气开关"],
        priority: 7,
        keywords: ["20A"],
        alternativeType: "spec",
        reason: "20A可选小一号或大一号",
    },
    {
        id: "alt-spec-breaker-32",
        type: "alternative",
        triggerProduct: "空气开关",
        recommendedProducts: ["20A空气开关", "40A空气开关", "63A空气开关"],
        priority: 7,
        keywords: ["32A"],
        alternativeType: "spec",
        reason: "32A可选小一号或大一号",
    },
    {
        id: "alt-spec-screw-m4",
        type: "alternative",
        triggerProduct: "螺丝",
        recommendedProducts: ["M5螺丝", "M6螺丝"],
        priority: 6,
        keywords: ["M4"],
        alternativeType: "spec",
        reason: "M4螺丝可升级为M5或M6",
    },
    {
        id: "alt-spec-screw-m6",
        type: "alternative",
        triggerProduct: "螺丝",
        recommendedProducts: ["M4螺丝", "M5螺丝", "M8螺丝"],
        priority: 6,
        keywords: ["M6"],
        alternativeType: "spec",
        reason: "M6螺丝可选小一号或大一号",
    },
    {
        id: "alt-spec-screw-m8",
        type: "alternative",
        triggerProduct: "螺丝",
        recommendedProducts: ["M6螺丝", "M10螺丝", "M12螺丝"],
        priority: 6,
        keywords: ["M8"],
        alternativeType: "spec",
        reason: "M8螺丝可选小一号或大一号",
    },
    {
        id: "alt-spec-expansion-6",
        type: "alternative",
        triggerProduct: "膨胀螺丝",
        recommendedProducts: ["M8膨胀螺丝", "M10膨胀螺丝"],
        priority: 6,
        keywords: ["M6"],
        alternativeType: "spec",
        reason: "M6膨胀螺丝可升级为M8",
    },
    {
        id: "alt-spec-expansion-8",
        type: "alternative",
        triggerProduct: "膨胀螺丝",
        recommendedProducts: ["M6膨胀螺丝", "M10膨胀螺丝", "M12膨胀螺丝"],
        priority: 6,
        keywords: ["M8"],
        alternativeType: "spec",
        reason: "M8膨胀螺丝可选小一号或大一号",
    },
    {
        id: "alt-spec-elcb-16",
        type: "alternative",
        triggerProduct: "漏电保护器",
        recommendedProducts: ["20A漏电保护器", "32A漏电保护器"],
        priority: 7,
        keywords: ["16A"],
        alternativeType: "spec",
        reason: "16A漏电保护器可升级为20A",
    },
    {
        id: "alt-spec-elcb-20",
        type: "alternative",
        triggerProduct: "漏电保护器",
        recommendedProducts: ["16A漏电保护器", "32A漏电保护器", "40A漏电保护器"],
        priority: 7,
        keywords: ["20A"],
        alternativeType: "spec",
        reason: "20A漏电保护器可选小一号或大一号",
    },
    // ═══════════════════════════════════════════════════════════════════════════════
    // 档次替代（15条）
    // ═══════════════════════════════════════════════════════════════════════════════
    {
        id: "alt-grade-faucet-up",
        type: "alternative",
        triggerProduct: "水龙头",
        recommendedProducts: ["全铜水龙头", "304不锈钢水龙头", "恒温水龙头"],
        priority: 7,
        keywords: ["普通", "便宜"],
        alternativeType: "grade",
        reason: "普通水龙头可升级为全铜或不锈钢",
    },
    {
        id: "alt-grade-faucet-down",
        type: "alternative",
        triggerProduct: "水龙头",
        recommendedProducts: ["合金水龙头", "塑料水龙头"],
        priority: 6,
        keywords: ["高端", "贵", "好的"],
        alternativeType: "grade",
        reason: "高端水龙头有更经济的选择",
    },
    {
        id: "alt-grade-shower-up",
        type: "alternative",
        triggerProduct: "花洒",
        recommendedProducts: ["恒温花洒", "增压花洒", "大顶喷花洒"],
        priority: 7,
        keywords: ["普通", "便宜"],
        alternativeType: "grade",
        reason: "普通花洒可升级为恒温或增压",
    },
    {
        id: "alt-grade-shower-down",
        type: "alternative",
        triggerProduct: "花洒",
        recommendedProducts: ["简易花洒", "手持花洒"],
        priority: 6,
        keywords: ["高端", "贵", "好的"],
        alternativeType: "grade",
        reason: "高端花洒有更经济的选择",
    },
    {
        id: "alt-grade-lock-up",
        type: "alternative",
        triggerProduct: "门锁",
        recommendedProducts: ["智能门锁", "指纹锁", "密码锁"],
        priority: 7,
        keywords: ["普通", "便宜"],
        alternativeType: "grade",
        reason: "普通门锁可升级为智能锁",
    },
    {
        id: "alt-grade-lock-down",
        type: "alternative",
        triggerProduct: "门锁",
        recommendedProducts: ["普通机械锁", "球形锁"],
        priority: 6,
        keywords: ["智能", "高端", "贵"],
        alternativeType: "grade",
        reason: "智能锁有更经济的机械锁选择",
    },
    {
        id: "alt-grade-led-up",
        type: "alternative",
        triggerProduct: "LED灯",
        recommendedProducts: ["护眼LED灯", "无频闪LED灯", "高显色LED灯"],
        priority: 7,
        keywords: ["普通", "便宜"],
        alternativeType: "grade",
        reason: "普通LED灯可升级为护眼款",
    },
    {
        id: "alt-grade-led-down",
        type: "alternative",
        triggerProduct: "LED灯",
        recommendedProducts: ["普通LED灯", "经济型LED灯"],
        priority: 6,
        keywords: ["护眼", "高端", "贵"],
        alternativeType: "grade",
        reason: "护眼LED灯有更经济的选择",
    },
    {
        id: "alt-grade-wire-up",
        type: "alternative",
        triggerProduct: "电线",
        recommendedProducts: ["国标电线", "阻燃电线", "低烟无卤电线"],
        priority: 7,
        keywords: ["普通", "便宜"],
        alternativeType: "grade",
        reason: "普通电线可升级为国标或阻燃",
    },
    {
        id: "alt-grade-wire-down",
        type: "alternative",
        triggerProduct: "电线",
        recommendedProducts: ["非标电线", "普通电线"],
        priority: 5,
        keywords: ["国标", "阻燃", "高端"],
        alternativeType: "grade",
        reason: "国标电线有更经济的选择",
    },
    {
        id: "alt-grade-valve-up",
        type: "alternative",
        triggerProduct: "阀门",
        recommendedProducts: ["全铜阀门", "不锈钢阀门", "品牌阀门"],
        priority: 7,
        keywords: ["普通", "便宜"],
        alternativeType: "grade",
        reason: "普通阀门可升级为全铜或不锈钢",
    },
    {
        id: "alt-grade-valve-down",
        type: "alternative",
        triggerProduct: "阀门",
        recommendedProducts: ["塑料阀门", "合金阀门"],
        priority: 6,
        keywords: ["全铜", "不锈钢", "高端"],
        alternativeType: "grade",
        reason: "全铜阀门有更经济的选择",
    },
    {
        id: "alt-grade-drill-up",
        type: "alternative",
        triggerProduct: "电钻",
        recommendedProducts: ["无刷电钻", "充电电钻", "冲击钻"],
        priority: 7,
        keywords: ["普通", "便宜"],
        alternativeType: "grade",
        reason: "普通电钻可升级为无刷或充电款",
    },
    {
        id: "alt-grade-drill-down",
        type: "alternative",
        triggerProduct: "电钻",
        recommendedProducts: ["有线电钻", "手电钻"],
        priority: 6,
        keywords: ["无刷", "充电", "高端"],
        alternativeType: "grade",
        reason: "无刷电钻有更经济的有线选择",
    },
    {
        id: "alt-grade-toilet-up",
        type: "alternative",
        triggerProduct: "马桶",
        recommendedProducts: ["智能马桶", "虹吸式马桶", "静音马桶"],
        priority: 7,
        keywords: ["普通", "便宜"],
        alternativeType: "grade",
        reason: "普通马桶可升级为智能或虹吸式",
    },
];
// ─── 场景推荐规则（35条） ──────────────────────────────────────────────────────
export const SCENARIO_RULES = [
    // ═══════════════════════════════════════════════════════════════════════════════
    // 装修场景（12条）
    // ═══════════════════════════════════════════════════════════════════════════════
    {
        id: "sc-renovation-water-electric",
        type: "scenario",
        triggerProduct: "装修水电",
        recommendedProducts: ["电线", "PVC管", "PPR管", "开关", "插座", "阀门", "生料带", "线管", "弯头", "三通"],
        priority: 10,
        keywords: ["水电改造", "水电装修", "水电安装", "水电材料"],
        scenarioCategory: "装修",
        reason: "水电改造全套材料",
    },
    {
        id: "sc-renovation-kitchen",
        type: "scenario",
        triggerProduct: "装修厨房",
        recommendedProducts: ["水龙头", "角阀", "不锈钢管", "地漏", "玻璃胶", "生料带", "下水管", "软管"],
        priority: 9,
        keywords: ["厨房装修", "厨房改造", "厨房翻新", "装厨房"],
        scenarioCategory: "装修",
        reason: "厨房装修水路五金",
    },
    {
        id: "sc-renovation-bathroom",
        type: "scenario",
        triggerProduct: "装修卫生间",
        recommendedProducts: ["花洒", "水龙头", "角阀", "地漏", "下水管", "存水弯", "生料带", "玻璃胶", "PPR管"],
        priority: 9,
        keywords: ["卫生间装修", "厕所装修", "浴室装修", "卫生间改造"],
        scenarioCategory: "装修",
        reason: "卫生间装修全套管件",
    },
    {
        id: "sc-renovation-living-room",
        type: "scenario",
        triggerProduct: "装修客厅",
        recommendedProducts: ["LED灯", "射灯", "筒灯", "开关", "插座", "电线"],
        priority: 7,
        keywords: ["客厅装修", "客厅改造"],
        scenarioCategory: "装修",
        reason: "客厅装修照明电气",
    },
    {
        id: "sc-renovation-bedroom",
        type: "scenario",
        triggerProduct: "装修卧室",
        recommendedProducts: ["LED灯", "开关", "插座", "门锁", "合页", "门吸"],
        priority: 7,
        keywords: ["卧室装修", "卧室改造"],
        scenarioCategory: "装修",
        reason: "卧室装修照明和门窗五金",
    },
    {
        id: "sc-renovation-balcony",
        type: "scenario",
        triggerProduct: "装修阳台",
        recommendedProducts: ["地漏", "下水管", "PVC管", "水龙头", "玻璃胶", "密封胶"],
        priority: 6,
        keywords: ["阳台装修", "阳台改造", "封阳台"],
        scenarioCategory: "装修",
        reason: "阳台装修排水密封",
    },
    {
        id: "sc-renovation-wall",
        type: "scenario",
        triggerProduct: "墙面装修",
        recommendedProducts: ["乳胶漆", "腻子粉", "砂纸", "滚筒", "刷子", "美纹纸", "石膏粉"],
        priority: 8,
        keywords: ["刷墙", "墙面翻新", "刮腻子", "刷漆", "刷乳胶漆"],
        scenarioCategory: "装修",
        reason: "墙面装修涂料工具",
    },
    {
        id: "sc-renovation-floor",
        type: "scenario",
        triggerProduct: "地面装修",
        recommendedProducts: ["水泥", "沙子", "瓷砖胶", "美缝剂", "踢脚线", "地漏"],
        priority: 7,
        keywords: ["铺地板", "地面找平", "铺瓷砖", "地板安装"],
        scenarioCategory: "装修",
        reason: "地面装修找平辅料",
    },
    {
        id: "sc-renovation-door-window",
        type: "scenario",
        triggerProduct: "门窗装修",
        recommendedProducts: ["门锁", "合页", "门吸", "拉手", "密封条", "发泡剂", "玻璃胶"],
        priority: 7,
        keywords: ["装门", "装窗", "门窗改造", "换门", "换窗"],
        scenarioCategory: "装修",
        reason: "门窗装修五金密封",
    },
    {
        id: "sc-renovation-waterproof",
        type: "scenario",
        triggerProduct: "防水工程",
        recommendedProducts: ["防水涂料", "防水卷材", "玻璃胶", "密封胶", "堵漏王"],
        priority: 9,
        keywords: ["做防水", "卫生间防水", "屋顶防水", "防水材料"],
        scenarioCategory: "装修",
        reason: "防水工程材料",
    },
    {
        id: "sc-renovation-ceiling",
        type: "scenario",
        triggerProduct: "吊顶装修",
        recommendedProducts: ["轻钢龙骨", "铝扣板", "石膏板", "螺丝", "膨胀螺丝", "LED灯", "射灯"],
        priority: 6,
        keywords: ["装吊顶", "集成吊顶", "铝扣板吊顶", "石膏板吊顶"],
        scenarioCategory: "装修",
        reason: "吊顶装修龙骨板材",
    },
    {
        id: "sc-renovation-pipeline",
        type: "scenario",
        triggerProduct: "管道改造",
        recommendedProducts: ["PVC管", "PPR管", "弯头", "三通", "管箍", "存水弯", "地漏", "生料带"],
        priority: 8,
        keywords: ["改管道", "下水改造", "排污管", "排水改造", "管道安装"],
        scenarioCategory: "装修",
        reason: "管道改造管件全套",
    },
    // ═══════════════════════════════════════════════════════════════════════════════
    // 维修场景（12条）
    // ═══════════════════════════════════════════════════════════════════════════════
    {
        id: "sc-repair-pipe-leak",
        type: "scenario",
        triggerProduct: "水管漏水",
        recommendedProducts: ["PPR管", "管箍", "生料带", "阀门", "扳手", "PVC胶水", "堵漏王"],
        priority: 10,
        keywords: ["管道漏水", "水管漏了", "管子漏水", "漏水维修", "水管破裂"],
        scenarioCategory: "维修",
        reason: "水管漏水维修材料",
    },
    {
        id: "sc-repair-faucet",
        type: "scenario",
        triggerProduct: "水龙头维修",
        recommendedProducts: ["水龙头", "角阀", "生料带", "扳手", "软管"],
        priority: 9,
        keywords: ["水龙头漏水", "水龙头坏了", "龙头滴水", "水龙头关不严", "换水龙头"],
        scenarioCategory: "维修",
        reason: "水龙头维修更换",
    },
    {
        id: "sc-repair-circuit",
        type: "scenario",
        triggerProduct: "电路故障",
        recommendedProducts: ["电线", "开关", "插座", "漏电保护器", "断路器", "绝缘胶带", "电笔"],
        priority: 10,
        keywords: ["电路问题", "电线坏了", "线路故障", "短路", "电路维修"],
        scenarioCategory: "维修",
        reason: "电路故障维修材料",
    },
    {
        id: "sc-repair-lock",
        type: "scenario",
        triggerProduct: "门锁故障",
        recommendedProducts: ["门锁", "锁芯", "合页", "扳手", "螺丝刀"],
        priority: 9,
        keywords: ["门锁坏了", "锁打不开", "钥匙断了", "换锁", "门锁维修"],
        scenarioCategory: "维修",
        reason: "门锁故障维修更换",
    },
    {
        id: "sc-repair-light",
        type: "scenario",
        triggerProduct: "灯不亮",
        recommendedProducts: ["LED灯", "灯泡", "灯管", "开关", "电线", "绝缘胶带"],
        priority: 8,
        keywords: ["灯坏了", "灯泡坏了", "照明故障", "换灯泡", "灯具维修"],
        scenarioCategory: "维修",
        reason: "照明故障排查维修",
    },
    {
        id: "sc-repair-drain",
        type: "scenario",
        triggerProduct: "下水堵塞",
        recommendedProducts: ["地漏", "下水管", "存水弯", "管道疏通器", "PVC管"],
        priority: 9,
        keywords: ["下水堵了", "下水道堵", "排水堵", "地漏堵", "管道疏通"],
        scenarioCategory: "维修",
        reason: "下水堵塞疏通材料",
    },
    {
        id: "sc-repair-toilet",
        type: "scenario",
        triggerProduct: "马桶维修",
        recommendedProducts: ["马桶", "角阀", "软管", "法兰圈", "玻璃胶", "扳手"],
        priority: 9,
        keywords: ["马桶堵了", "马桶漏水", "马桶坏了", "坐便器维修", "马桶水箱"],
        scenarioCategory: "维修",
        reason: "马桶维修更换材料",
    },
    {
        id: "sc-repair-window",
        type: "scenario",
        triggerProduct: "窗户维修",
        recommendedProducts: ["密封条", "玻璃胶", "合页", "拉手", "发泡剂"],
        priority: 7,
        keywords: ["窗户坏了", "窗户关不严", "窗户漏风", "玻璃裂了", "窗框维修"],
        scenarioCategory: "维修",
        reason: "窗户维修密封五金",
    },
    {
        id: "sc-repair-hinge",
        type: "scenario",
        triggerProduct: "合页维修",
        recommendedProducts: ["合页", "螺丝", "膨胀螺丝", "螺丝刀", "电钻"],
        priority: 7,
        keywords: ["合页坏了", "门掉下来了", "门关不上", "门下垂", "合页松了"],
        scenarioCategory: "维修",
        reason: "合页维修固定件",
    },
    {
        id: "sc-repair-valve",
        type: "scenario",
        triggerProduct: "阀门维修",
        recommendedProducts: ["球阀", "闸阀", "止回阀", "减压阀", "生料带", "扳手"],
        priority: 9,
        keywords: ["阀门坏了", "阀门漏水", "总阀", "阀门关不严", "换阀门"],
        scenarioCategory: "维修",
        reason: "阀门维修更换",
    },
    {
        id: "sc-repair-tile",
        type: "scenario",
        triggerProduct: "瓷砖维修",
        recommendedProducts: ["瓷砖胶", "美缝剂", "水泥", "橡胶锤", "切割机"],
        priority: 6,
        keywords: ["瓷砖裂了", "瓷砖掉了", "瓷砖空鼓", "瓷砖修补", "地砖坏了"],
        scenarioCategory: "维修",
        reason: "瓷砖维修辅料工具",
    },
    {
        id: "sc-repair-switch",
        type: "scenario",
        triggerProduct: "开关维修",
        recommendedProducts: ["开关", "电线", "绝缘胶带", "螺丝刀", "电笔"],
        priority: 8,
        keywords: ["开关坏了", "开关不灵", "开关冒火花", "换开关", "开关维修"],
        scenarioCategory: "维修",
        reason: "开关维修电气材料",
    },
    // ═══════════════════════════════════════════════════════════════════════════════
    // 安装场景（11条）
    // ═══════════════════════════════════════════════════════════════════════════════
    {
        id: "sc-install-light",
        type: "scenario",
        triggerProduct: "装灯",
        recommendedProducts: ["LED灯", "射灯", "筒灯", "灯泡", "灯管", "开关", "电线", "膨胀螺丝", "绝缘胶带"],
        priority: 8,
        keywords: ["安装灯", "装灯具", "装LED灯", "装射灯", "装筒灯", "灯具安装"],
        scenarioCategory: "安装",
        reason: "灯具安装全套材料",
    },
    {
        id: "sc-install-faucet",
        type: "scenario",
        triggerProduct: "装水龙头",
        recommendedProducts: ["水龙头", "角阀", "软管", "生料带", "扳手"],
        priority: 8,
        keywords: ["安装龙头", "换水龙头", "水龙头安装"],
        scenarioCategory: "安装",
        reason: "水龙头安装全套",
    },
    {
        id: "sc-install-switch",
        type: "scenario",
        triggerProduct: "装开关",
        recommendedProducts: ["开关", "空气开关", "断路器", "电线", "绝缘胶带", "螺丝刀"],
        priority: 8,
        keywords: ["安装开关", "换开关", "开关安装", "装空气开关"],
        scenarioCategory: "安装",
        reason: "开关安装电气材料",
    },
    {
        id: "sc-install-socket",
        type: "scenario",
        triggerProduct: "装插座",
        recommendedProducts: ["插座", "插排", "电线", "绝缘胶带", "底盒", "螺丝"],
        priority: 8,
        keywords: ["安装插座", "换插座", "插座安装", "装插排"],
        scenarioCategory: "安装",
        reason: "插座安装电气材料",
    },
    {
        id: "sc-install-shower",
        type: "scenario",
        triggerProduct: "装花洒",
        recommendedProducts: ["花洒", "软管", "角阀", "生料带", "扳手", "密封圈"],
        priority: 7,
        keywords: ["安装花洒", "换花洒", "花洒安装", "装淋浴"],
        scenarioCategory: "安装",
        reason: "花洒安装全套",
    },
    {
        id: "sc-install-lock",
        type: "scenario",
        triggerProduct: "装门锁",
        recommendedProducts: ["门锁", "锁芯", "合页", "螺丝", "电钻", "凿子"],
        priority: 7,
        keywords: ["安装门锁", "换门锁", "门锁安装", "装锁芯"],
        scenarioCategory: "安装",
        reason: "门锁安装五金工具",
    },
    {
        id: "sc-install-drain",
        type: "scenario",
        triggerProduct: "装地漏",
        recommendedProducts: ["地漏", "下水管", "PVC胶水", "玻璃胶", "存水弯"],
        priority: 7,
        keywords: ["安装地漏", "换地漏", "地漏安装"],
        scenarioCategory: "安装",
        reason: "地漏安装排水管件",
    },
    {
        id: "sc-install-toilet",
        type: "scenario",
        triggerProduct: "装马桶",
        recommendedProducts: ["马桶", "法兰圈", "角阀", "软管", "玻璃胶", "扳手"],
        priority: 8,
        keywords: ["安装马桶", "换马桶", "马桶安装"],
        scenarioCategory: "安装",
        reason: "马桶安装全套",
    },
    {
        id: "sc-install-curtain",
        type: "scenario",
        triggerProduct: "装窗帘杆",
        recommendedProducts: ["窗帘杆", "窗帘轨道", "膨胀螺丝", "螺丝刀", "电钻"],
        priority: 5,
        keywords: ["装窗帘", "安装窗帘杆", "窗帘轨道"],
        scenarioCategory: "安装",
        reason: "窗帘杆安装固定件",
    },
    {
        id: "sc-install-shelf",
        type: "scenario",
        triggerProduct: "装置物架",
        recommendedProducts: ["膨胀螺丝", "螺丝", "电钻", "冲击钻头", "水平尺"],
        priority: 5,
        keywords: ["装搁板", "安装架子", "装壁挂架"],
        scenarioCategory: "安装",
        reason: "置物架安装固定件",
    },
    {
        id: "sc-install-water-heater",
        type: "scenario",
        triggerProduct: "装热水器",
        recommendedProducts: ["角阀", "软管", "PPR管", "生料带", "膨胀螺丝", "扳手"],
        priority: 8,
        keywords: ["安装热水器", "热水器安装", "装电热水器"],
        scenarioCategory: "安装",
        reason: "热水器安装水路固定",
    },
];
// ─── 所有规则汇总 ─────────────────────────────────────────────────────────────
export const ALL_RECOMMENDATION_RULES = [
    ...CROSS_SELL_RULES,
    ...ALTERNATIVE_RULES,
    ...SCENARIO_RULES,
];
// ─── 客户偏好学习 ─────────────────────────────────────────────────────────────
/** 客户偏好存储（内存实现，可替换为持久化） */
const customerProfiles = new Map();
/** 购买历史记录 */
const purchaseHistory = [];
/**
 * 记录购买行为
 */
export function recordPurchase(record) {
    purchaseHistory.push(record);
    const profile = customerProfiles.get(record.customerId) ?? {
        customerId: record.customerId,
        purchaseFrequency: {},
        frequentProducts: [],
        preferredBrands: {},
        lastPurchaseAt: null,
        totalPurchases: 0,
    };
    // 更新购买频率
    const freq = { ...profile.purchaseFrequency };
    freq[record.productName] = (freq[record.productName] ?? 0) + 1;
    // 更新品牌偏好
    const brands = { ...profile.preferredBrands };
    if (record.brand) {
        brands[record.brand] = (brands[record.brand] ?? 0) + 1;
    }
    // 按频率排序生成常用商品
    const frequentProducts = Object.entries(freq)
        .sort(([, a], [, b]) => b - a)
        .map(([name]) => name);
    customerProfiles.set(record.customerId, {
        customerId: record.customerId,
        purchaseFrequency: freq,
        frequentProducts,
        preferredBrands: brands,
        lastPurchaseAt: record.purchasedAt,
        totalPurchases: profile.totalPurchases + 1,
    });
}
/**
 * 获取客户偏好画像
 */
export function getCustomerProfile(customerId) {
    return customerProfiles.get(customerId) ?? null;
}
/**
 * 获取个性化推荐（基于购买历史）
 *
 * @param customerId 客户ID
 * @param currentProduct 当前正在看的商品（可选）
 * @param limit 推荐数量上限
 */
export function getPersonalizedRecommendations(customerId, currentProduct, limit = 5) {
    const profile = customerProfiles.get(customerId);
    if (!profile || profile.totalPurchases === 0) {
        return [];
    }
    // 如果有当前商品，推荐搭配商品
    if (currentProduct) {
        const crossSell = matchCrossSell(currentProduct);
        const crossSellProducts = crossSell.flatMap((r) => r.products);
        // 过滤掉已经经常买的商品
        const frequentSet = new Set(profile.frequentProducts.slice(0, 10));
        const recommendations = crossSellProducts.filter((p) => !frequentSet.has(p));
        if (recommendations.length > 0) {
            return recommendations.slice(0, limit);
        }
    }
    // 否则推荐常用商品（排除最近买的）
    const recentProducts = purchaseHistory
        .filter((r) => r.customerId === customerId)
        .slice(-5)
        .map((r) => r.productName);
    return profile.frequentProducts
        .filter((p) => !recentProducts.includes(p))
        .slice(0, limit);
}
/**
 * 获取客户偏好品牌
 */
export function getPreferredBrands(customerId) {
    return customerProfiles.get(customerId)?.preferredBrands ?? {};
}
/**
 * 清空客户偏好数据（用于测试）
 */
export function clearCustomerProfiles() {
    customerProfiles.clear();
    purchaseHistory.length = 0;
}
// ─── 匹配函数 ─────────────────────────────────────────────────────────────────
/**
 * 匹配搭配推荐
 *
 * @param productName 商品名称
 * @param spec 规格（可选）
 * @returns 匹配的推荐结果列表（按优先级排序）
 */
export function matchCrossSell(productName, spec = "") {
    const lower = productName.toLowerCase();
    const specLower = spec.toLowerCase();
    const results = [];
    for (const rule of CROSS_SELL_RULES) {
        const triggerLower = rule.triggerProduct.toLowerCase();
        // 名称匹配
        const nameMatch = lower.includes(triggerLower) ||
            triggerLower.includes(lower);
        // 关键词匹配（如果有）
        const keywordMatch = rule.keywords?.some((kw) => lower.includes(kw.toLowerCase()) || specLower.includes(kw.toLowerCase())) ?? false;
        if (nameMatch || keywordMatch) {
            results.push({
                products: [...rule.recommendedProducts],
                reason: rule.reason ?? `搭配${rule.triggerProduct}`,
                ruleId: rule.id,
                confidence: nameMatch ? 0.9 : 0.7,
            });
        }
    }
    // 按优先级排序
    return results.sort((a, b) => {
        const ruleA = CROSS_SELL_RULES.find((r) => r.id === a.ruleId);
        const ruleB = CROSS_SELL_RULES.find((r) => r.id === b.ruleId);
        return (ruleB?.priority ?? 0) - (ruleA?.priority ?? 0);
    });
}
/**
 * 匹配替代品推荐
 *
 * @param productName 商品名称
 * @param spec 规格（可选）
 * @param brand 品牌（可选）
 * @returns 匹配的推荐结果列表（按优先级排序）
 */
export function matchAlternative(productName, spec = "", brand = "") {
    const lower = productName.toLowerCase();
    const specLower = spec.toLowerCase();
    const brandLower = brand.toLowerCase();
    const results = [];
    for (const rule of ALTERNATIVE_RULES) {
        const triggerLower = rule.triggerProduct.toLowerCase();
        // 名称匹配
        const nameMatch = lower.includes(triggerLower) ||
            triggerLower.includes(lower);
        // 品牌匹配（如果有指定品牌）
        const brandMatch = !rule.triggerBrand || !brandLower ||
            rule.triggerBrand.toLowerCase().includes(brandLower) ||
            brandLower.includes(rule.triggerBrand.toLowerCase());
        // 关键词匹配（如果有）
        const keywordMatch = rule.keywords?.some((kw) => lower.includes(kw.toLowerCase()) || specLower.includes(kw.toLowerCase())) ?? false;
        if (nameMatch && brandMatch && (keywordMatch || !rule.keywords?.length)) {
            results.push({
                products: [...rule.recommendedProducts],
                reason: rule.reason ?? `替代${rule.triggerProduct}`,
                ruleId: rule.id,
                confidence: nameMatch && brandMatch ? 0.9 : 0.7,
            });
        }
    }
    // 按优先级排序
    return results.sort((a, b) => {
        const ruleA = ALTERNATIVE_RULES.find((r) => r.id === a.ruleId);
        const ruleB = ALTERNATIVE_RULES.find((r) => r.id === b.ruleId);
        return (ruleB?.priority ?? 0) - (ruleA?.priority ?? 0);
    });
}
/**
 * 匹配场景推荐
 *
 * @param message 用户消息（用于关键词匹配）
 * @returns 匹配的推荐结果列表（按优先级排序）
 */
export function matchScenario(message) {
    const lower = message.toLowerCase();
    const results = [];
    for (const rule of SCENARIO_RULES) {
        const triggerLower = rule.triggerProduct.toLowerCase();
        // 触发词匹配
        const triggerMatch = lower.includes(triggerLower);
        // 关键词匹配
        const keywordMatch = rule.keywords?.some((kw) => lower.includes(kw.toLowerCase())) ?? false;
        if (triggerMatch || keywordMatch) {
            results.push({
                products: [...rule.recommendedProducts],
                reason: rule.reason ?? `${rule.scenarioCategory}场景推荐`,
                ruleId: rule.id,
                confidence: triggerMatch ? 0.9 : 0.8,
            });
        }
    }
    // 按优先级排序
    return results.sort((a, b) => {
        const ruleA = SCENARIO_RULES.find((r) => r.id === a.ruleId);
        const ruleB = SCENARIO_RULES.find((r) => r.id === b.ruleId);
        return (ruleB?.priority ?? 0) - (ruleA?.priority ?? 0);
    });
}
/**
 * 综合推荐（融合多种推荐类型）
 *
 * @param productName 商品名称
 * @param spec 规格
 * @param brand 品牌
 * @param message 用户消息
 * @param customerId 客户ID（可选）
 * @returns 综合推荐结果
 */
export function getComprehensiveRecommendations(productName, spec = "", brand = "", message = "", customerId) {
    const crossSell = matchCrossSell(productName, spec);
    const alternatives = matchAlternative(productName, spec, brand);
    const scenarios = matchScenario(message);
    const personalized = customerId
        ? getPersonalizedRecommendations(customerId, productName)
        : [];
    return { crossSell, alternatives, scenarios, personalized };
}
// ─── 统计工具 ─────────────────────────────────────────────────────────────────
/**
 * 获取规则统计信息
 */
export function getRuleStats() {
    return {
        total: ALL_RECOMMENDATION_RULES.length,
        crossSell: CROSS_SELL_RULES.length,
        alternative: ALTERNATIVE_RULES.length,
        scenario: SCENARIO_RULES.length,
    };
}
/**
 * 按类型获取规则
 */
export function getRulesByType(type) {
    return ALL_RECOMMENDATION_RULES.filter((r) => r.type === type);
}
/**
 * 按ID获取规则
 */
export function getRuleById(id) {
    return ALL_RECOMMENDATION_RULES.find((r) => r.id === id);
}
//# sourceMappingURL=recommendation-rules.js.map