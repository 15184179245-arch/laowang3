/**
 * 图片描述 → 商品关键词映射规则
 *
 * 处理MiMo多模态模型输出的图片描述，提取可搜索的商品关键词。
 * 设计原则：宽进严出 — 先用规则提取候选词，再由搜索层过滤。
 */
// ─── 规则库 ──────────────────────────────────────────────────────────────────
/**
 * 形状 + 产品组合规则
 * MiMo常输出 "圆形吸顶灯"、"长条形灯管" 等形状+产品描述
 */
const SHAPE_PRODUCT_RULES = [
    // 灯具类
    { pattern: /圆形.*(?:吸顶灯|灯)/, keywords: ["吸顶灯", "灯"], category: "灯具照明", confidence: 0.9 },
    { pattern: /球形.*(?:灯|灯泡)/, keywords: ["灯泡", "灯"], category: "灯具照明", confidence: 0.85 },
    { pattern: /长条形.*(?:灯管|灯带|灯)/, keywords: ["灯管", "灯带"], category: "灯具照明", confidence: 0.9 },
    { pattern: /方形.*(?:吸顶灯|灯)/, keywords: ["吸顶灯", "灯"], category: "灯具照明", confidence: 0.85 },
    { pattern: /筒形.*(?:筒灯|射灯|灯)/, keywords: ["筒灯", "射灯"], category: "灯具照明", confidence: 0.9 },
    { pattern: /圆柱形.*(?:灯管|日光灯|灯)/, keywords: ["灯管", "日光灯"], category: "灯具照明", confidence: 0.85 },
    { pattern: /碟形.*(?:灯|吸顶灯)/, keywords: ["吸顶灯", "灯"], category: "灯具照明", confidence: 0.8 },
    { pattern: /喇叭形.*(?:灯|射灯)/, keywords: ["射灯", "灯"], category: "灯具照明", confidence: 0.8 },
    // 阀门类
    { pattern: /球形.*(?:阀|球阀)/, keywords: ["球阀", "阀门"], category: "阀门管件", confidence: 0.9 },
    { pattern: /蝶形.*(?:阀|蝶阀)/, keywords: ["蝶阀", "阀门"], category: "阀门管件", confidence: 0.9 },
    { pattern: /圆形.*(?:阀|闸阀)/, keywords: ["闸阀", "阀门"], category: "阀门管件", confidence: 0.85 },
    { pattern: /手轮形.*(?:阀|截止阀)/, keywords: ["截止阀", "阀门"], category: "阀门管件", confidence: 0.85 },
    // 管件类
    { pattern: /弯.*形.*(?:弯头|管件)/, keywords: ["弯头", "管件"], category: "阀门管件", confidence: 0.9 },
    { pattern: /T形.*(?:三通|管件)/, keywords: ["三通", "管件"], category: "阀门管件", confidence: 0.9 },
    { pattern: /三叉.*(?:三通|管件)/, keywords: ["三通", "管件"], category: "阀门管件", confidence: 0.85 },
    { pattern: /直.*形.*(?:直通|管接头)/, keywords: ["直通", "管接头"], category: "阀门管件", confidence: 0.8 },
    // 电气类
    { pattern: /方形.*(?:开关|插座|面板)/, keywords: ["开关", "插座"], category: "电工电气", confidence: 0.9 },
    { pattern: /圆形.*(?:插座|面板)/, keywords: ["插座", "面板"], category: "电工电气", confidence: 0.85 },
    { pattern: /86形.*(?:开关|插座|面板)/, keywords: ["开关", "插座", "面板"], category: "电工电气", confidence: 0.95 },
];
/**
 * 颜色 + 产品组合规则
 * MiMo常输出 "红色电线"、"白色插座" 等颜色+产品描述
 */
const COLOR_PRODUCT_RULES = [
    // 电线电缆类
    { pattern: /红色.*(?:电线|电缆|线)/, keywords: ["电线", "电缆"], category: "电工电气", confidence: 0.9 },
    { pattern: /蓝色.*(?:电线|电缆|线)/, keywords: ["电线", "电缆"], category: "电工电气", confidence: 0.9 },
    { pattern: /黄色.*(?:电线|电缆|线)/, keywords: ["电线", "电缆"], category: "电工电气", confidence: 0.9 },
    { pattern: /绿色.*(?:电线|电缆|线)/, keywords: ["电线", "电缆"], category: "电工电气", confidence: 0.9 },
    { pattern: /黄绿.*(?:电线|电缆|线)/, keywords: ["电线", "电缆"], category: "电工电气", confidence: 0.95 },
    { pattern: /黑色.*(?:电线|电缆|线)/, keywords: ["电线", "电缆"], category: "电工电气", confidence: 0.85 },
    { pattern: /白色.*(?:电线|电缆|线)/, keywords: ["电线", "电缆"], category: "电工电气", confidence: 0.8 },
    // 开关插座类
    { pattern: /白色.*(?:开关|插座|面板)/, keywords: ["开关", "插座", "面板"], category: "电工电气", confidence: 0.9 },
    { pattern: /金色.*(?:开关|插座|面板)/, keywords: ["开关", "插座", "面板"], category: "电工电气", confidence: 0.9 },
    { pattern: /银色.*(?:开关|插座|面板)/, keywords: ["开关", "插座", "面板"], category: "电工电气", confidence: 0.85 },
    { pattern: /黑色.*(?:开关|插座|面板)/, keywords: ["开关", "插座", "面板"], category: "电工电气", confidence: 0.85 },
    { pattern: /香槟色.*(?:开关|插座|面板)/, keywords: ["开关", "插座", "面板"], category: "电工电气", confidence: 0.9 },
    // 管材类
    { pattern: /白色.*(?:管|PVC管|PPR管)/, keywords: ["PVC管", "PPR管", "管"], category: "水暖管件", confidence: 0.9 },
    { pattern: /绿色.*(?:管|PPR管)/, keywords: ["PPR管", "管"], category: "水暖管件", confidence: 0.9 },
    { pattern: /灰色.*(?:管|PVC管)/, keywords: ["PVC管", "管"], category: "水暖管件", confidence: 0.85 },
];
/**
 * 材质 + 产品组合规则
 * MiMo常输出 "不锈钢水龙头"、"铜阀门" 等材质+产品描述
 */
const MATERIAL_PRODUCT_RULES = [
    // 水龙头类
    { pattern: /不锈钢.*(?:水龙头|龙头|阀)/, keywords: ["水龙头", "龙头"], category: "水暖洁具", confidence: 0.95 },
    { pattern: /铜.*(?:水龙头|龙头|阀)/, keywords: ["水龙头", "龙头", "阀门"], category: "水暖洁具", confidence: 0.9 },
    { pattern: /锌合金.*(?:水龙头|龙头)/, keywords: ["水龙头", "龙头"], category: "水暖洁具", confidence: 0.85 },
    { pattern: /全铜.*(?:水龙头|龙头)/, keywords: ["水龙头", "龙头"], category: "水暖洁具", confidence: 0.95 },
    { pattern: /陶瓷.*(?:水龙头|龙头)/, keywords: ["水龙头", "龙头"], category: "水暖洁具", confidence: 0.85 },
    // 阀门类
    { pattern: /不锈钢.*(?:阀|球阀|截止阀|闸阀)/, keywords: ["球阀", "截止阀", "闸阀", "阀门"], category: "阀门管件", confidence: 0.9 },
    { pattern: /铜.*(?:阀|球阀|截止阀|闸阀)/, keywords: ["球阀", "截止阀", "闸阀", "阀门"], category: "阀门管件", confidence: 0.9 },
    { pattern: /铸铁.*(?:阀|闸阀)/, keywords: ["闸阀", "阀门"], category: "阀门管件", confidence: 0.85 },
    { pattern: /塑料.*(?:阀|球阀)/, keywords: ["球阀", "阀门"], category: "阀门管件", confidence: 0.8 },
    // 管材类
    { pattern: /不锈钢.*(?:管|水管|管件)/, keywords: ["不锈钢管", "管", "水管"], category: "水暖管件", confidence: 0.9 },
    { pattern: /PVC.*(?:管|水管)/, keywords: ["PVC管", "管", "水管"], category: "水暖管件", confidence: 0.95 },
    { pattern: /PPR.*(?:管|水管)/, keywords: ["PPR管", "管", "水管"], category: "水暖管件", confidence: 0.95 },
    { pattern: /镀锌.*(?:管|水管|管件)/, keywords: ["镀锌管", "管", "水管"], category: "水暖管件", confidence: 0.9 },
    { pattern: /铜.*(?:管|水管)/, keywords: ["铜管", "管", "水管"], category: "水暖管件", confidence: 0.85 },
    { pattern: /塑料.*(?:管|水管)/, keywords: ["PVC管", "管"], category: "水暖管件", confidence: 0.8 },
    // 工具类
    { pattern: /铬钒钢.*(?:扳手|钳子|工具)/, keywords: ["扳手", "钳子", "工具"], category: "五金工具", confidence: 0.85 },
    { pattern: /碳钢.*(?:钻头|锯片|工具)/, keywords: ["钻头", "锯片", "工具"], category: "五金工具", confidence: 0.85 },
    { pattern: /合金.*(?:钻头|刀片)/, keywords: ["钻头", "刀片"], category: "五金工具", confidence: 0.8 },
    // 门锁类
    { pattern: /不锈钢.*(?:锁|门锁|合页)/, keywords: ["门锁", "合页", "锁"], category: "门窗配件", confidence: 0.9 },
    { pattern: /铜.*(?:锁|门锁|合页)/, keywords: ["门锁", "合页", "锁"], category: "门窗配件", confidence: 0.85 },
    { pattern: /锌合金.*(?:锁|门锁)/, keywords: ["门锁", "锁"], category: "门窗配件", confidence: 0.85 },
];
/**
 * 用途 + 产品组合规则
 * MiMo常输出 "厨房用的水龙头"、"卫生间角阀" 等用途+产品描述
 */
const USAGE_PRODUCT_RULES = [
    // 厨房
    { pattern: /厨房.*(?:水龙头|龙头|水槽|洗菜盆)/, keywords: ["水龙头", "龙头", "水槽"], category: "水暖洁具", confidence: 0.9 },
    { pattern: /厨房.*(?:管|水管|软管)/, keywords: ["水管", "软管", "管"], category: "水暖管件", confidence: 0.85 },
    { pattern: /厨房.*(?:阀|角阀|球阀)/, keywords: ["角阀", "球阀", "阀门"], category: "阀门管件", confidence: 0.85 },
    // 卫生间
    { pattern: /卫生间.*(?:角阀|阀|龙头|花洒)/, keywords: ["角阀", "花洒", "水龙头"], category: "水暖洁具", confidence: 0.9 },
    { pattern: /卫生间.*(?:管|下水管|地漏)/, keywords: ["下水管", "地漏", "管"], category: "水暖管件", confidence: 0.9 },
    { pattern: /浴室.*(?:花洒|龙头|毛巾架)/, keywords: ["花洒", "水龙头", "毛巾架"], category: "水暖洁具", confidence: 0.9 },
    // 室外
    { pattern: /室外.*(?:灯|防水灯|户外灯)/, keywords: ["灯", "防水灯"], category: "灯具照明", confidence: 0.85 },
    { pattern: /户外.*(?:管|水管)/, keywords: ["水管", "管"], category: "水暖管件", confidence: 0.8 },
    // 电气用途
    { pattern: /家用.*(?:断路器|空开|漏保)/, keywords: ["断路器", "空开", "漏电保护器"], category: "电工电气", confidence: 0.9 },
    { pattern: /工业.*(?:电缆|电线)/, keywords: ["电缆", "电线"], category: "电工电气", confidence: 0.85 },
    { pattern: /装修.*(?:开关|插座|灯)/, keywords: ["开关", "插座", "灯"], category: "电工电气", confidence: 0.8 },
    // 汽车/机械
    { pattern: /汽车.*(?:螺丝|螺栓|螺母)/, keywords: ["螺丝", "螺栓", "螺母"], category: "紧固件", confidence: 0.8 },
    { pattern: /机械.*(?:轴承|密封圈|油封)/, keywords: ["轴承", "密封圈", "油封"], category: "五金配件", confidence: 0.85 },
];
/**
 * 特征 + 产品组合规则
 * MiMo常输出 "带手柄的球阀"、"可旋转的水龙头" 等特征+产品描述
 */
const FEATURE_PRODUCT_RULES = [
    // 开关/手柄特征
    { pattern: /带手柄.*(?:阀|球阀|截止阀)/, keywords: ["球阀", "截止阀", "阀门"], category: "阀门管件", confidence: 0.9 },
    { pattern: /带手轮.*(?:阀|闸阀|截止阀)/, keywords: ["闸阀", "截止阀", "阀门"], category: "阀门管件", confidence: 0.9 },
    { pattern: /带开关.*(?:插座|面板)/, keywords: ["插座", "面板", "开关"], category: "电工电气", confidence: 0.9 },
    { pattern: /带按键.*(?:开关|遥控)/, keywords: ["开关", "遥控"], category: "电工电气", confidence: 0.85 },
    // 旋转/可调特征
    { pattern: /可旋转.*(?:水龙头|龙头|喷头)/, keywords: ["水龙头", "龙头", "花洒"], category: "水暖洁具", confidence: 0.9 },
    { pattern: /可调节.*(?:灯|射灯|筒灯)/, keywords: ["射灯", "筒灯", "灯"], category: "灯具照明", confidence: 0.85 },
    { pattern: /可伸缩.*(?:花洒|喷头)/, keywords: ["花洒", "喷头"], category: "水暖洁具", confidence: 0.85 },
    // 防水/密封特征
    { pattern: /防水.*(?:灯|插座|接线盒)/, keywords: ["灯", "插座", "接线盒"], category: "电工电气", confidence: 0.9 },
    { pattern: /防爆.*(?:灯|开关|接线盒)/, keywords: ["灯", "开关", "接线盒"], category: "电工电气", confidence: 0.9 },
    { pattern: /密封.*(?:管|接头|卡箍)/, keywords: ["管", "接头", "卡箍"], category: "水暖管件", confidence: 0.85 },
    // 带线/带管特征
    { pattern: /带线.*(?:灯|开关)/, keywords: ["灯", "开关"], category: "灯具照明", confidence: 0.8 },
    { pattern: /带管.*(?:花洒|水龙头)/, keywords: ["花洒", "水龙头"], category: "水暖洁具", confidence: 0.85 },
    { pattern: /带软管.*(?:花洒|龙头)/, keywords: ["花洒", "水龙头", "软管"], category: "水暖洁具", confidence: 0.9 },
    // 多孔/多位特征
    { pattern: /多孔.*(?:插座|排插)/, keywords: ["插座", "排插"], category: "电工电气", confidence: 0.9 },
    { pattern: /多位.*(?:开关|插座)/, keywords: ["开关", "插座"], category: "电工电气", confidence: 0.85 },
    { pattern: /五孔.*(?:插座)/, keywords: ["插座"], category: "电工电气", confidence: 0.95 },
    { pattern: /三孔.*(?:插座)/, keywords: ["插座"], category: "电工电气", confidence: 0.95 },
    // 螺纹/接口特征
    { pattern: /内螺纹.*(?:接头|管件|阀门)/, keywords: ["接头", "管件", "阀门"], category: "阀门管件", confidence: 0.85 },
    { pattern: /外螺纹.*(?:接头|管件|阀门)/, keywords: ["接头", "管件", "阀门"], category: "阀门管件", confidence: 0.85 },
    { pattern: /快接.*(?:接头|管件)/, keywords: ["接头", "管件"], category: "水暖管件", confidence: 0.85 },
    // 金属/质感特征
    { pattern: /金属质感.*(?:开关|插座|面板)/, keywords: ["开关", "插座", "面板"], category: "电工电气", confidence: 0.8 },
    { pattern: /磨砂.*(?:开关|插座|面板)/, keywords: ["开关", "插座", "面板"], category: "电工电气", confidence: 0.8 },
    { pattern: /拉丝.*(?:开关|插座|面板|水龙头)/, keywords: ["开关", "插座", "水龙头"], category: "电工电气", confidence: 0.8 },
    // LED/发光特征
    { pattern: /LED.*(?:灯|吸顶灯|射灯|筒灯)/, keywords: ["LED灯", "吸顶灯", "射灯", "筒灯"], category: "灯具照明", confidence: 0.95 },
    { pattern: /发光.*(?:灯带|灯管|灯)/, keywords: ["灯带", "灯管", "灯"], category: "灯具照明", confidence: 0.85 },
];
/**
 * 产品名称直接匹配规则
 * MiMo可能直接输出产品名称或近似名称
 */
const DIRECT_PRODUCT_RULES = [
    // 灯具
    { pattern: /吸顶灯/, keywords: ["吸顶灯"], category: "灯具照明", confidence: 0.95 },
    { pattern: /射灯/, keywords: ["射灯"], category: "灯具照明", confidence: 0.95 },
    { pattern: /筒灯/, keywords: ["筒灯"], category: "灯具照明", confidence: 0.95 },
    { pattern: /灯管/, keywords: ["灯管"], category: "灯具照明", confidence: 0.95 },
    { pattern: /灯带/, keywords: ["灯带"], category: "灯具照明", confidence: 0.95 },
    { pattern: /灯泡/, keywords: ["灯泡"], category: "灯具照明", confidence: 0.95 },
    { pattern: /日光灯/, keywords: ["日光灯", "灯管"], category: "灯具照明", confidence: 0.95 },
    { pattern: /节能灯/, keywords: ["节能灯", "灯泡"], category: "灯具照明", confidence: 0.95 },
    { pattern: /应急灯/, keywords: ["应急灯"], category: "灯具照明", confidence: 0.95 },
    { pattern: /感应灯/, keywords: ["感应灯", "灯"], category: "灯具照明", confidence: 0.9 },
    { pattern: /防爆灯/, keywords: ["防爆灯", "灯"], category: "灯具照明", confidence: 0.9 },
    { pattern: /工矿灯/, keywords: ["工矿灯", "灯"], category: "灯具照明", confidence: 0.9 },
    // 水暖
    { pattern: /水龙头/, keywords: ["水龙头"], category: "水暖洁具", confidence: 0.95 },
    { pattern: /花洒/, keywords: ["花洒"], category: "水暖洁具", confidence: 0.95 },
    { pattern: /角阀/, keywords: ["角阀"], category: "阀门管件", confidence: 0.95 },
    { pattern: /球阀/, keywords: ["球阀"], category: "阀门管件", confidence: 0.95 },
    { pattern: /闸阀/, keywords: ["闸阀"], category: "阀门管件", confidence: 0.95 },
    { pattern: /截止阀/, keywords: ["截止阀"], category: "阀门管件", confidence: 0.95 },
    { pattern: /止回阀/, keywords: ["止回阀"], category: "阀门管件", confidence: 0.95 },
    { pattern: /减压阀/, keywords: ["减压阀"], category: "阀门管件", confidence: 0.95 },
    { pattern: /地漏/, keywords: ["地漏"], category: "水暖管件", confidence: 0.95 },
    { pattern: /水表/, keywords: ["水表"], category: "水暖洁具", confidence: 0.95 },
    { pattern: /软管/, keywords: ["软管"], category: "水暖管件", confidence: 0.95 },
    // 管件
    { pattern: /弯头/, keywords: ["弯头"], category: "阀门管件", confidence: 0.95 },
    { pattern: /三通/, keywords: ["三通"], category: "阀门管件", confidence: 0.95 },
    { pattern: /管箍/, keywords: ["管箍"], category: "阀门管件", confidence: 0.95 },
    { pattern: /PVC管/, keywords: ["PVC管"], category: "水暖管件", confidence: 0.95 },
    { pattern: /PPR管/, keywords: ["PPR管"], category: "水暖管件", confidence: 0.95 },
    { pattern: /镀锌管/, keywords: ["镀锌管"], category: "水暖管件", confidence: 0.95 },
    { pattern: /不锈钢管/, keywords: ["不锈钢管"], category: "水暖管件", confidence: 0.95 },
    // 电工
    { pattern: /开关/, keywords: ["开关"], category: "电工电气", confidence: 0.95 },
    { pattern: /插座/, keywords: ["插座"], category: "电工电气", confidence: 0.95 },
    { pattern: /断路器/, keywords: ["断路器"], category: "电工电气", confidence: 0.95 },
    { pattern: /漏电保护器/, keywords: ["漏电保护器"], category: "电工电气", confidence: 0.95 },
    { pattern: /空开/, keywords: ["断路器", "空开"], category: "电工电气", confidence: 0.95 },
    { pattern: /漏保/, keywords: ["漏电保护器", "漏保"], category: "电工电气", confidence: 0.95 },
    { pattern: /电线/, keywords: ["电线"], category: "电工电气", confidence: 0.95 },
    { pattern: /电缆/, keywords: ["电缆"], category: "电工电气", confidence: 0.95 },
    { pattern: /排插/, keywords: ["排插", "插座"], category: "电工电气", confidence: 0.95 },
    { pattern: /接线盒/, keywords: ["接线盒"], category: "电工电气", confidence: 0.95 },
    // 五金工具
    { pattern: /扳手/, keywords: ["扳手"], category: "五金工具", confidence: 0.95 },
    { pattern: /钳子/, keywords: ["钳子"], category: "五金工具", confidence: 0.95 },
    { pattern: /螺丝刀/, keywords: ["螺丝刀"], category: "五金工具", confidence: 0.95 },
    { pattern: /电钻/, keywords: ["电钻"], category: "五金工具", confidence: 0.95 },
    { pattern: /切割机/, keywords: ["切割机"], category: "五金工具", confidence: 0.95 },
    { pattern: /角磨机/, keywords: ["角磨机", "切割机"], category: "五金工具", confidence: 0.9 },
    { pattern: /卷尺/, keywords: ["卷尺"], category: "五金工具", confidence: 0.95 },
    { pattern: /水平仪/, keywords: ["水平仪"], category: "五金工具", confidence: 0.95 },
    // 紧固件
    { pattern: /螺丝/, keywords: ["螺丝"], category: "紧固件", confidence: 0.95 },
    { pattern: /螺栓/, keywords: ["螺栓"], category: "紧固件", confidence: 0.95 },
    { pattern: /螺母/, keywords: ["螺母"], category: "紧固件", confidence: 0.95 },
    { pattern: /膨胀螺丝/, keywords: ["膨胀螺丝"], category: "紧固件", confidence: 0.95 },
    { pattern: /自攻螺丝/, keywords: ["自攻螺丝"], category: "紧固件", confidence: 0.95 },
    { pattern: /垫圈/, keywords: ["垫圈"], category: "紧固件", confidence: 0.95 },
    // 门窗
    { pattern: /门锁/, keywords: ["门锁"], category: "门窗配件", confidence: 0.95 },
    { pattern: /合页/, keywords: ["合页"], category: "门窗配件", confidence: 0.95 },
    { pattern: /门吸/, keywords: ["门吸"], category: "门窗配件", confidence: 0.95 },
    { pattern: /拉手/, keywords: ["拉手"], category: "门窗配件", confidence: 0.95 },
    { pattern: /门把手/, keywords: ["拉手", "门把手"], category: "门窗配件", confidence: 0.9 },
    // 涂料
    { pattern: /油漆/, keywords: ["油漆"], category: "油漆涂料", confidence: 0.95 },
    { pattern: /乳胶漆/, keywords: ["乳胶漆"], category: "油漆涂料", confidence: 0.95 },
    { pattern: /腻子粉/, keywords: ["腻子粉"], category: "油漆涂料", confidence: 0.95 },
    { pattern: /砂纸/, keywords: ["砂纸"], category: "油漆涂料", confidence: 0.95 },
    // 胶粘
    { pattern: /玻璃胶/, keywords: ["玻璃胶"], category: "胶粘密封", confidence: 0.95 },
    { pattern: /AB胶/, keywords: ["AB胶"], category: "胶粘密封", confidence: 0.95 },
    { pattern: /万能胶/, keywords: ["万能胶"], category: "胶粘密封", confidence: 0.95 },
    { pattern: /生料带/, keywords: ["生料带"], category: "胶粘密封", confidence: 0.95 },
    { pattern: /密封胶/, keywords: ["密封胶", "玻璃胶"], category: "胶粘密封", confidence: 0.9 },
    // 仪表
    { pattern: /电表/, keywords: ["电表"], category: "电工电气", confidence: 0.95 },
    { pattern: /气表/, keywords: ["气表"], category: "水暖洁具", confidence: 0.95 },
];
// ─── 所有规则合并 ────────────────────────────────────────────────────────────
export const ALL_IMAGE_RULES = [
    ...DIRECT_PRODUCT_RULES,
    ...SHAPE_PRODUCT_RULES,
    ...COLOR_PRODUCT_RULES,
    ...MATERIAL_PRODUCT_RULES,
    ...USAGE_PRODUCT_RULES,
    ...FEATURE_PRODUCT_RULES,
];
// ─── 核心函数 ────────────────────────────────────────────────────────────────
/**
 * 从MiMo图片描述中提取搜索关键词
 *
 * 策略：
 * 1. 先用所有规则匹配，收集候选关键词
 * 2. 如果规则匹配成功，返回高置信度关键词
 * 3. 如果规则匹配失败，回退到分词提取
 *
 * @param description MiMo输出的图片描述
 * @returns 提取的搜索关键词
 */
export function extractSearchKeywords(description) {
    const matchedRules = [];
    const keywordScoreMap = new Map();
    // 1. 规则匹配
    for (const rule of ALL_IMAGE_RULES) {
        const pattern = rule.pattern instanceof RegExp
            ? new RegExp(rule.pattern.source, rule.pattern.flags)
            : new RegExp(escapeRegExp(rule.pattern), "i");
        if (pattern.test(description)) {
            matchedRules.push(rule);
            for (const keyword of rule.keywords) {
                const existingScore = keywordScoreMap.get(keyword) ?? 0;
                keywordScoreMap.set(keyword, Math.max(existingScore, rule.confidence));
            }
        }
    }
    // 2. 按置信度排序关键词
    const sortedKeywords = Array.from(keywordScoreMap.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([keyword]) => keyword);
    // 3. 如果规则匹配失败，回退到分词提取
    if (sortedKeywords.length === 0) {
        const fallbackKeywords = fallbackExtraction(description);
        return {
            keywords: fallbackKeywords,
            matchedRules: [],
            searchTerms: fallbackKeywords,
        };
    }
    // 4. 去重并返回
    const uniqueKeywords = [...new Set(sortedKeywords)];
    return {
        keywords: uniqueKeywords,
        matchedRules,
        searchTerms: uniqueKeywords,
    };
}
/**
 * 回退提取策略：当规则匹配失败时使用
 *
 * 策略：
 * 1. 尝试从描述中提取已知产品名称
 * 2. 使用简单的字符级匹配
 */
function fallbackExtraction(description) {
    const keywords = [];
    // 已知产品名称列表（从PRODUCT_NAMES扩展）
    const knownProducts = [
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
        "吸顶灯", "灯带", "日光灯", "节能灯",
    ];
    // 检查已知产品名称
    for (const product of knownProducts) {
        if (description.includes(product)) {
            keywords.push(product);
        }
    }
    // 如果仍然没有匹配，尝试更宽泛的匹配
    if (keywords.length === 0) {
        // 提取可能的产品名称（2-4个汉字的连续片段）
        const chineseFragments = description.match(/[\u4e00-\u9fa5]{2,6}/g) ?? [];
        for (const fragment of chineseFragments) {
            // 检查是否包含常见产品后缀
            if (/(?:灯|阀|管|锁|开关|插座|螺丝|钳|扳|钻|表|花洒|龙头)/.test(fragment)) {
                keywords.push(fragment);
            }
        }
    }
    // 最终回退：返回整个描述（让搜索层处理）
    if (keywords.length === 0) {
        keywords.push(description);
    }
    return [...new Set(keywords)];
}
/**
 * 转义正则表达式特殊字符
 */
function escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
/**
 * 批量提取多个描述的关键词
 *
 * @param descriptions 图片描述数组
 * @returns 每个描述对应的关键词
 */
export function batchExtractKeywords(descriptions) {
    return descriptions.map((desc) => extractSearchKeywords(desc));
}
/**
 * 获取规则统计信息
 */
export function getRuleStats() {
    const byCategory = {};
    const byDimension = {
        direct: DIRECT_PRODUCT_RULES.length,
        shape: SHAPE_PRODUCT_RULES.length,
        color: COLOR_PRODUCT_RULES.length,
        material: MATERIAL_PRODUCT_RULES.length,
        usage: USAGE_PRODUCT_RULES.length,
        feature: FEATURE_PRODUCT_RULES.length,
    };
    for (const rule of ALL_IMAGE_RULES) {
        const cat = rule.category ?? "未分类";
        byCategory[cat] = (byCategory[cat] ?? 0) + 1;
    }
    return {
        totalRules: ALL_IMAGE_RULES.length,
        byCategory,
        byDimension,
    };
}
//# sourceMappingURL=image-search-rules.js.map