/**
 * 意图场景映射 - 五金店AI店员助手
 *
 * 将用户自然语言描述映射到具体五金场景，每个场景关联相关商品。
 * 覆盖装修、维修、安装、紧急情况、购买等5大类50+场景。
 *
 * 用法：
 *   import { matchScenarios, INTENT_SCENARIOS } from './intent-map'
 *   const matched = matchScenarios('装修水电需要什么')
 *   // → 返回匹配的场景列表，含推荐商品
 */
// ─── 场景数据（56个） ─────────────────────────────────────────────────────────
export const INTENT_SCENARIOS = [
    // ════════════════════════════════════════════════════════════════════════════
    // 装修场景（12个）
    // ════════════════════════════════════════════════════════════════════════════
    {
        id: "renovation-water-electric",
        name: "装修水电",
        keywords: ["装修水电", "水电改造", "水电装修", "水电安装", "水电材料"],
        products: ["电线", "PVC管", "PPR管", "开关", "插座", "阀门", "生料带", "线管", "弯头", "三通"],
        category: "装修",
        priority: 10,
        hint: "水电改造是装修第一步，需要电线、水管、开关插座等全套材料",
    },
    {
        id: "renovation-kitchen",
        name: "装修厨房",
        keywords: ["装修厨房", "厨房装修", "厨房改造", "厨房翻新", "装厨房"],
        products: ["水龙头", "角阀", "不锈钢管", "地漏", "玻璃胶", "生料带", "下水管", "软管"],
        category: "装修",
        priority: 9,
        hint: "厨房装修重点关注水路改造和五金配件",
    },
    {
        id: "renovation-bathroom",
        name: "装修卫生间",
        keywords: ["装修卫生间", "卫生间装修", "厕所装修", "浴室装修", "卫生间改造", "装卫生间"],
        products: ["花洒", "水龙头", "角阀", "地漏", "下水管", "存水弯", "生料带", "玻璃胶", "PPR管"],
        category: "装修",
        priority: 9,
        hint: "卫生间装修需要防水、排水、给水全套管件",
    },
    {
        id: "renovation-living-room",
        name: "装修客厅",
        keywords: ["装修客厅", "客厅装修", "客厅改造"],
        products: ["LED灯", "射灯", "筒灯", "开关", "插座", "电线", "乳胶漆", "腻子粉", "砂纸"],
        category: "装修",
        priority: 7,
        hint: "客厅装修以照明和墙面为主",
    },
    {
        id: "renovation-bedroom",
        name: "装修卧室",
        keywords: ["装修卧室", "卧室装修", "卧室改造"],
        products: ["LED灯", "开关", "插座", "门锁", "合页", "门吸", "乳胶漆", "腻子粉"],
        category: "装修",
        priority: 7,
        hint: "卧室装修关注照明、开关和门窗五金",
    },
    {
        id: "renovation-balcony",
        name: "装修阳台",
        keywords: ["装修阳台", "阳台装修", "阳台改造", "封阳台"],
        products: ["地漏", "下水管", "PVC管", "水龙头", "玻璃胶", "密封胶"],
        category: "装修",
        priority: 6,
        hint: "阳台装修需要排水和密封材料",
    },
    {
        id: "renovation-wall",
        name: "墙面装修",
        keywords: ["刷墙", "墙面装修", "墙面翻新", "刮腻子", "刷漆", "刷乳胶漆", "墙面处理"],
        products: ["乳胶漆", "腻子粉", "砂纸", "滚筒", "刷子", "美纹纸", "石膏粉"],
        category: "装修",
        priority: 8,
        hint: "墙面装修需要腻子、乳胶漆和施工工具",
    },
    {
        id: "renovation-floor",
        name: "地面装修",
        keywords: ["铺地板", "地面装修", "地面找平", "铺瓷砖", "地板安装"],
        products: ["水泥", "沙子", "瓷砖胶", "美缝剂", "踢脚线", "地漏"],
        category: "装修",
        priority: 7,
        hint: "地面装修需要找平材料和辅料",
    },
    {
        id: "renovation-door-window",
        name: "门窗装修",
        keywords: ["装门", "装窗", "门窗装修", "换门", "换窗", "门窗改造"],
        products: ["门锁", "合页", "门吸", "拉手", "密封条", "发泡剂", "玻璃胶"],
        category: "装修",
        priority: 7,
        hint: "门窗装修需要五金配件和密封材料",
    },
    {
        id: "renovation-waterproof",
        name: "防水工程",
        keywords: ["做防水", "防水", "防水工程", "卫生间防水", "屋顶防水", "防水材料"],
        products: ["防水涂料", "防水卷材", "玻璃胶", "密封胶", "堵漏王"],
        category: "装修",
        priority: 9,
        hint: "防水是装修隐蔽工程的关键环节",
    },
    {
        id: "renovation-ceiling",
        name: "吊顶装修",
        keywords: ["吊顶", "装吊顶", "集成吊顶", "铝扣板吊顶", "石膏板吊顶"],
        products: ["轻钢龙骨", "铝扣板", "石膏板", "螺丝", "膨胀螺丝", "LED灯", "射灯"],
        category: "装修",
        priority: 6,
        hint: "吊顶需要龙骨、板材和照明灯具",
    },
    {
        id: "renovation-pipeline",
        name: "管道改造",
        keywords: ["改管道", "管道改造", "下水改造", "排污管", "排水改造", "管道安装"],
        products: ["PVC管", "PPR管", "弯头", "三通", "管箍", "存水弯", "地漏", "生料带"],
        category: "装修",
        priority: 8,
        hint: "管道改造需要各种管件和连接件",
    },
    {
        id: "renovation-study",
        name: "书房装修",
        keywords: ["书房装修", "装修书房", "书房改造", "书房间"],
        products: ["LED灯", "台灯", "开关", "插座", "电线", "乳胶漆", "腻子粉"],
        category: "装修",
        priority: 6,
        hint: "书房装修注重照明和电源布局",
    },
    {
        id: "renovation-garage",
        name: "车库装修",
        keywords: ["车库装修", "装修车库", "车库改造", "地下室装修"],
        products: ["防水涂料", "地漏", "PVC管", "LED灯", "插座", "防潮材料"],
        category: "装修",
        priority: 5,
        hint: "车库装修重点关注防水防潮",
    },
    {
        id: "renovation-wiring",
        name: "电路改造",
        keywords: ["电路改造", "改电", "重新布线", "电线老化", "电路升级", "强电改造"],
        products: ["电线", "电缆", "空气开关", "漏电保护器", "配电箱", "线管", "接线端子", "绝缘胶带"],
        category: "装修",
        priority: 9,
        hint: "电路改造必须由专业电工施工",
    },
    {
        id: "renovation-gas",
        name: "燃气改造",
        keywords: ["燃气改造", "改燃气", "煤气管改造", "天然气管道"],
        products: ["燃气管", "燃气阀", "燃气接头", "生料带", "扳手"],
        category: "装修",
        priority: 9,
        hint: "燃气改造必须由燃气公司专业人员施工",
    },
    {
        id: "renovation-insulation",
        name: "保温隔热",
        keywords: ["保温", "隔热", "做保温", "管道保温", "外墙保温"],
        products: ["保温管", "保温棉", "铝箔胶带", "密封胶", "发泡胶"],
        category: "装修",
        priority: 6,
        hint: "保温材料需根据温度要求选择",
    },
    // ════════════════════════════════════════════════════════════════════════════
    // 维修场景（12个）
    // ════════════════════════════════════════════════════════════════════════════
    {
        id: "repair-pipe-leak",
        name: "水管漏水",
        keywords: ["水管漏水", "管道漏水", "水管漏了", "管子漏水", "漏水维修", "水管破裂"],
        products: ["PPR管", "管箍", "生料带", "阀门", "扳手", "PVC胶水", "堵漏王"],
        category: "维修",
        priority: 10,
        hint: "水管漏水需要及时修复，准备管件和密封材料",
    },
    {
        id: "repair-faucet",
        name: "水龙头维修",
        keywords: ["水龙头漏水", "水龙头坏了", "龙头滴水", "水龙头关不严", "换水龙头"],
        products: ["水龙头", "角阀", "生料带", "扳手", "软管"],
        category: "维修",
        priority: 9,
        hint: "水龙头故障通常是阀芯或密封件问题",
    },
    {
        id: "repair-circuit",
        name: "电路故障",
        keywords: ["电路故障", "电路问题", "电线坏了", "线路故障", "短路", "电路维修"],
        products: ["电线", "开关", "插座", "漏电保护器", "断路器", "绝缘胶带", "电笔"],
        category: "维修",
        priority: 10,
        hint: "电路维修务必注意安全，断电操作",
    },
    {
        id: "repair-lock",
        name: "门锁故障",
        keywords: ["门锁坏了", "锁打不开", "钥匙断了", "门锁故障", "换锁", "门锁维修"],
        products: ["门锁", "锁芯", "合页", "扳手", "螺丝刀"],
        category: "维修",
        priority: 9,
        hint: "门锁维修可先尝试换锁芯",
    },
    {
        id: "repair-light",
        name: "灯不亮",
        keywords: ["灯不亮", "灯坏了", "灯泡坏了", "照明故障", "换灯泡", "灯具维修"],
        products: ["LED灯", "灯泡", "灯管", "开关", "电线", "绝缘胶带"],
        category: "维修",
        priority: 8,
        hint: "先检查灯泡再检查开关和线路",
    },
    {
        id: "repair-drain",
        name: "下水堵塞",
        keywords: ["下水堵了", "下水道堵", "排水堵", "地漏堵", "管道疏通", "下水不通"],
        products: ["地漏", "下水管", "存水弯", "管道疏通器", "PVC管"],
        category: "维修",
        priority: 9,
        hint: "下水堵塞可先尝试疏通器或拆卸存水弯清理",
    },
    {
        id: "repair-toilet",
        name: "马桶维修",
        keywords: ["马桶堵了", "马桶漏水", "马桶坏了", "坐便器维修", "马桶水箱"],
        products: ["马桶", "角阀", "软管", "法兰圈", "玻璃胶", "扳手"],
        category: "维修",
        priority: 9,
        hint: "马桶常见问题：堵、漏水、水箱配件损坏",
    },
    {
        id: "repair-window",
        name: "窗户维修",
        keywords: ["窗户坏了", "窗户关不严", "窗户漏风", "玻璃裂了", "窗框维修"],
        products: ["密封条", "玻璃胶", "合页", "拉手", "发泡剂"],
        category: "维修",
        priority: 7,
        hint: "窗户问题多与密封和五金件有关",
    },
    {
        id: "repair-hinge",
        name: "合页维修",
        keywords: ["合页坏了", "门掉下来了", "门关不上", "门下垂", "合页松了"],
        products: ["合页", "螺丝", "膨胀螺丝", "螺丝刀", "电钻"],
        category: "维修",
        priority: 7,
        hint: "合页松动可更换螺丝或加固",
    },
    {
        id: "repair-valve",
        name: "阀门维修",
        keywords: ["阀门坏了", "阀门漏水", "总阀", "阀门关不严", "换阀门"],
        products: ["球阀", "闸阀", "止回阀", "减压阀", "生料带", "扳手"],
        category: "维修",
        priority: 9,
        hint: "阀门故障需要及时更换，避免更大损失",
    },
    {
        id: "repair-tile",
        name: "瓷砖维修",
        keywords: ["瓷砖裂了", "瓷砖掉了", "瓷砖空鼓", "瓷砖修补", "地砖坏了"],
        products: ["瓷砖胶", "美缝剂", "水泥", "橡胶锤", "切割机"],
        category: "维修",
        priority: 6,
        hint: "瓷砖维修需要匹配同款砖和专业辅料",
    },
    {
        id: "repair-switch",
        name: "开关维修",
        keywords: ["开关坏了", "开关不灵", "开关冒火花", "换开关", "开关维修"],
        products: ["开关", "电线", "绝缘胶带", "螺丝刀", "电笔"],
        category: "维修",
        priority: 8,
        hint: "开关维修必须先断电",
    },
    {
        id: "repair-shower",
        name: "花洒维修",
        keywords: ["花洒漏水", "花洒坏了", "花洒不出水", "花洒维修", "淋浴头坏了"],
        products: ["花洒", "软管", "角阀", "生料带", "扳手", "密封圈"],
        category: "维修",
        priority: 7,
        hint: "花洒故障通常是密封件或阀芯问题",
    },
    {
        id: "repair-floor-drain",
        name: "地漏维修",
        keywords: ["地漏堵了", "地漏反味", "地漏维修", "地漏坏了", "地漏不防臭"],
        products: ["地漏", "地漏芯", "存水弯", "玻璃胶", "下水管"],
        category: "维修",
        priority: 7,
        hint: "地漏问题多是防臭芯老化或堵塞",
    },
    {
        id: "repair-pipe-freeze",
        name: "水管冻裂",
        keywords: ["水管冻了", "管子冻裂", "水管冻住", "冬天管子破了", "冻了"],
        products: ["PPR管", "管箍", "保温管", "阀门", "生料带", "扳手"],
        category: "维修",
        priority: 9,
        hint: "冻裂管道需更换并做好保温",
    },
    {
        id: "repair-socket",
        name: "插座维修",
        keywords: ["插座坏了", "插座没电", "插座冒火花", "插座松了", "换插座"],
        products: ["插座", "电线", "绝缘胶带", "螺丝刀", "电笔", "底盒"],
        category: "维修",
        priority: 8,
        hint: "插座维修必须先断电",
    },
    {
        id: "repair-ceiling-leak",
        name: "天花板漏水",
        keywords: ["天花板漏水", "屋顶漏水", "楼上漏水", "顶棚渗水", "吊顶滴水"],
        products: ["防水涂料", "玻璃胶", "密封胶", "腻子粉", "乳胶漆"],
        category: "维修",
        priority: 8,
        hint: "天花板漏水需先找到渗水源头",
    },
    {
        id: "repair-door-handle",
        name: "门把手维修",
        keywords: ["门把手坏了", "门把手松了", "拉手掉了", "门把手维修"],
        products: ["拉手", "螺丝", "合页", "扳手", "螺丝刀"],
        category: "维修",
        priority: 6,
        hint: "门把手松动多是螺丝松脱",
    },
    {
        id: "repair-fan",
        name: "排风扇维修",
        keywords: ["排风扇坏了", "排气扇不转", "换气扇维修", "排风扇噪音大"],
        products: ["排气扇", "开关", "电线", "螺丝"],
        category: "维修",
        priority: 6,
        hint: "排风扇故障多是电机或轴承问题",
    },
    {
        id: "repair-water-heater",
        name: "热水器维修",
        keywords: ["热水器坏了", "热水器不热", "热水器漏水", "电热水器维修"],
        products: ["角阀", "软管", "加热管", "温控器", "镁棒", "扳手"],
        category: "维修",
        priority: 8,
        hint: "热水器维修注意断电操作",
    },
    // ════════════════════════════════════════════════════════════════════════════
    // 安装场景（12个）
    // ════════════════════════════════════════════════════════════════════════════
    {
        id: "install-light",
        name: "装灯",
        keywords: ["装灯", "安装灯", "装灯具", "装LED灯", "装射灯", "装筒灯", "灯具安装"],
        products: ["LED灯", "射灯", "筒灯", "灯泡", "灯管", "开关", "电线", "膨胀螺丝", "绝缘胶带"],
        category: "安装",
        priority: 8,
        hint: "装灯需要灯具、电线和固定件",
    },
    {
        id: "install-faucet",
        name: "装水龙头",
        keywords: ["装水龙头", "安装龙头", "换水龙头", "水龙头安装"],
        products: ["水龙头", "角阀", "软管", "生料带", "扳手"],
        category: "安装",
        priority: 8,
        hint: "水龙头安装需要配套角阀和软管",
    },
    {
        id: "install-switch",
        name: "装开关",
        keywords: ["装开关", "安装开关", "换开关", "开关安装", "装空气开关"],
        products: ["开关", "空气开关", "断路器", "电线", "绝缘胶带", "螺丝刀"],
        category: "安装",
        priority: 8,
        hint: "开关安装需要匹配额定电流",
    },
    {
        id: "install-socket",
        name: "装插座",
        keywords: ["装插座", "安装插座", "换插座", "插座安装", "装插排"],
        products: ["插座", "插排", "电线", "绝缘胶带", "底盒", "螺丝"],
        category: "安装",
        priority: 8,
        hint: "插座安装注意接地线",
    },
    {
        id: "install-shower",
        name: "装花洒",
        keywords: ["装花洒", "安装花洒", "换花洒", "花洒安装", "装淋浴"],
        products: ["花洒", "软管", "角阀", "生料带", "扳手", "密封圈"],
        category: "安装",
        priority: 7,
        hint: "花洒安装需要配套软管和角阀",
    },
    {
        id: "install-lock",
        name: "装门锁",
        keywords: ["装门锁", "安装门锁", "换门锁", "门锁安装", "装锁芯"],
        products: ["门锁", "锁芯", "合页", "螺丝", "电钻", "凿子"],
        category: "安装",
        priority: 7,
        hint: "门锁安装需要匹配门厚和锁体尺寸",
    },
    {
        id: "install-drain",
        name: "装地漏",
        keywords: ["装地漏", "安装地漏", "换地漏", "地漏安装"],
        products: ["地漏", "下水管", "PVC胶水", "玻璃胶", "存水弯"],
        category: "安装",
        priority: 7,
        hint: "地漏安装注意防臭和排水坡度",
    },
    {
        id: "install-toilet",
        name: "装马桶",
        keywords: ["装马桶", "安装马桶", "换马桶", "马桶安装"],
        products: ["马桶", "法兰圈", "角阀", "软管", "玻璃胶", "扳手"],
        category: "安装",
        priority: 8,
        hint: "马桶安装需要密封和固定",
    },
    {
        id: "install-curtain",
        name: "装窗帘杆",
        keywords: ["装窗帘杆", "装窗帘", "安装窗帘杆", "窗帘轨道"],
        products: ["窗帘杆", "窗帘轨道", "膨胀螺丝", "螺丝刀", "电钻"],
        category: "安装",
        priority: 5,
        hint: "窗帘安装需要固定件和工具",
    },
    {
        id: "install-shelf",
        name: "装置物架",
        keywords: ["装置物架", "装搁板", "安装架子", "装壁挂架"],
        products: ["膨胀螺丝", "螺丝", "电钻", "冲击钻头", "水平尺"],
        category: "安装",
        priority: 5,
        hint: "置物架安装需要找准墙体承重点",
    },
    {
        id: "install-cabinet",
        name: "装橱柜",
        keywords: ["装橱柜", "安装橱柜", "橱柜安装", "装吊柜"],
        products: ["螺丝", "膨胀螺丝", "合页", "拉手", "角码", "电钻"],
        category: "安装",
        priority: 7,
        hint: "橱柜安装需要多种五金配件",
    },
    {
        id: "install-water-heater",
        name: "装热水器",
        keywords: ["装热水器", "安装热水器", "热水器安装", "装电热水器"],
        products: ["角阀", "软管", "PPR管", "生料带", "膨胀螺丝", "扳手"],
        category: "安装",
        priority: 8,
        hint: "热水器安装需要水路和固定件",
    },
    // ════════════════════════════════════════════════════════════════════════════
    // 紧急场景（10个）
    // ════════════════════════════════════════════════════════════════════════════
    {
        id: "emergency-trip",
        name: "跳闸了",
        keywords: ["跳闸", "跳闸了", "断电了", "空气开关跳了", "电闸跳了", "总闸跳了"],
        products: ["空气开关", "断路器", "漏电保护器", "电线", "电笔"],
        category: "紧急",
        priority: 10,
        hint: "跳闸后先排查过载或短路原因，再合闸",
    },
    {
        id: "emergency-water-leak",
        name: "漏水了",
        keywords: ["漏水了", "水管爆了", "管子破了", "水漫金山", "跑水了", "喷水了"],
        products: ["阀门", "管箍", "PPR管", "堵漏王", "扳手", "生料带"],
        category: "紧急",
        priority: 10,
        hint: "紧急漏水先关总阀，再修复",
    },
    {
        id: "emergency-power-out",
        name: "停电了",
        keywords: ["停电了", "没电了", "断电了", "全屋没电", "停电维修"],
        products: ["空气开关", "断路器", "漏电保护器", "电线", "电笔", "万用表"],
        category: "紧急",
        priority: 10,
        hint: "先检查是否欠费，再排查电路",
    },
    {
        id: "emergency-fire",
        name: "着火了",
        keywords: ["着火了", "起火了", "电路着火", "电线冒烟", "短路起火"],
        products: ["灭火器", "绝缘手套", "绝缘胶带"],
        category: "紧急",
        priority: 10,
        hint: "电气火灾先断电，用干粉灭火器",
    },
    {
        id: "emergency-gas",
        name: "燃气泄漏",
        keywords: ["燃气漏了", "煤气漏了", "天然气漏", "燃气泄漏", "闻到煤气味"],
        products: ["阀门", "生料带", "扳手", "燃气报警器"],
        category: "紧急",
        priority: 10,
        hint: "燃气泄漏立即关阀、开窗、不要开灯",
    },
    {
        id: "emergency-pipe-burst",
        name: "水管爆裂",
        keywords: ["水管爆了", "管子炸了", "水管破裂", "管道爆裂"],
        products: ["阀门", "管箍", "PPR管", "PVC管", "扳手", "生料带"],
        category: "紧急",
        priority: 10,
        hint: "先关总阀止水，再更换管件",
    },
    {
        id: "emergency-door-stuck",
        name: "门打不开",
        keywords: ["门打不开", "锁住了", "被锁了", "钥匙丢了", "进不去门"],
        products: ["门锁", "锁芯", "螺丝刀", "钳子"],
        category: "紧急",
        priority: 9,
        hint: "可尝试拆锁芯或找开锁师傅",
    },
    {
        id: "emergency-flood",
        name: "水淹了",
        keywords: ["水淹了", "水漫出来了", "卫生间溢水", "厨房溢水", "下水反水"],
        products: ["地漏", "下水管", "存水弯", "管道疏通器", "PVC管"],
        category: "紧急",
        priority: 9,
        hint: "先止水再疏通排水",
    },
    {
        id: "emergency-electric-shock",
        name: "漏电了",
        keywords: ["漏电", "触电", "麻手", "电人", "漏电了"],
        products: ["漏电保护器", "空气开关", "电线", "绝缘胶带", "接地线"],
        category: "紧急",
        priority: 10,
        hint: "漏电非常危险，立即断电排查",
    },
    {
        id: "emergency-sewer-backup",
        name: "下水反味",
        keywords: ["下水反味", "下水臭", "地漏反味", "卫生间臭味", "管道臭"],
        products: ["地漏", "存水弯", "下水管", "密封圈", "玻璃胶"],
        category: "紧急",
        priority: 7,
        hint: "反味通常是存水弯干涸或地漏无防臭",
    },
    // ════════════════════════════════════════════════════════════════════════════
    // 购买场景（10个）
    // ════════════════════════════════════════════════════════════════════════════
    {
        id: "purchase-batch",
        name: "批量采购",
        keywords: ["批量采购", "大量购买", "批发", "整箱买", "批量进货", "大批量"],
        products: ["螺丝", "螺栓", "螺母", "电线", "PVC管", "开关", "插座"],
        category: "购买",
        priority: 8,
        hint: "批量采购可享受优惠价格",
    },
    {
        id: "purchase-replace-old",
        name: "替换旧件",
        keywords: ["替换", "旧了换新的", "老化了", "该换了", "以旧换新"],
        products: ["开关", "插座", "水龙头", "门锁", "灯泡", "阀门"],
        category: "购买",
        priority: 7,
        hint: "替换旧件注意匹配相同规格",
    },
    {
        id: "purchase-upgrade",
        name: "升级设备",
        keywords: ["升级", "换个好的", "高端的", "品质好的", "升级换代"],
        products: ["智能开关", "智能门锁", "LED灯", "恒温花洒", "品牌阀门"],
        category: "购买",
        priority: 6,
        hint: "升级设备推荐品牌产品",
    },
    {
        id: "purchase-daily",
        name: "日常采购",
        keywords: ["买点东西", "日常采购", "补点货", "常用的", "日常用的"],
        products: ["生料带", "玻璃胶", "螺丝", "膨胀螺丝", "绝缘胶带", "砂纸"],
        category: "购买",
        priority: 5,
        hint: "日常消耗品建议备货",
    },
    {
        id: "purchase-project",
        name: "工程采购",
        keywords: ["工程用", "工地用", "项目采购", "施工用", "工程材料"],
        products: ["电线", "电缆", "PVC管", "PPR管", "开关", "插座", "断路器"],
        category: "购买",
        priority: 9,
        hint: "工程采购注重质量和供货稳定性",
    },
    {
        id: "purchase-tools",
        name: "买工具",
        keywords: ["买工具", "工具", "需要工具", "工具有吗", "电动工具"],
        products: ["电钻", "扳手", "钳子", "螺丝刀", "切割机", "电笔", "万用表"],
        category: "购买",
        priority: 7,
        hint: "工具选择看使用频率和精度要求",
    },
    {
        id: "purchase-decorative",
        name: "装饰五金",
        keywords: ["装饰", "装饰五金", "好看的", "美观的", "装饰材料"],
        products: ["拉手", "门吸", "挂钩", "置物架", "窗帘杆"],
        category: "购买",
        priority: 5,
        hint: "装饰五金兼顾功能和美观",
    },
    {
        id: "purchase-seasonal",
        name: "季节性采购",
        keywords: ["夏天用的", "冬天用的", "季节", "防冻", "防暑"],
        products: ["保温管", "防冻阀门", "风扇", "排风扇", "止回阀"],
        category: "购买",
        priority: 6,
        hint: "季节性产品提前备货",
    },
    {
        id: "purchase-emergency-stock",
        name: "应急备货",
        keywords: ["备点", "备货", "以防万一", "应急", "备用的"],
        products: ["阀门", "管箍", "电线", "开关", "保险丝", "绝缘胶带", "生料带"],
        category: "购买",
        priority: 7,
        hint: "应急备货以常用易损件为主",
    },
    {
        id: "purchase-gift",
        name: "帮别人买",
        keywords: ["帮别人买", "替人买", "客户要", "师傅要", "帮朋友买"],
        products: ["水龙头", "花洒", "门锁", "开关", "插座", "LED灯"],
        category: "购买",
        priority: 6,
        hint: "帮别人买需确认具体规格和型号",
    },
];
// ─── 查询工具函数 ─────────────────────────────────────────────────────────────
/**
 * 根据用户消息匹配场景（可匹配多个）
 *
 * 匹配逻辑：消息中包含场景 keywords 中的任一关键词即命中。
 * 结果按 priority 降序排列。
 */
export function matchScenarios(message) {
    const lower = message.toLowerCase();
    const matched = [];
    for (const scenario of INTENT_SCENARIOS) {
        for (const kw of scenario.keywords) {
            if (lower.includes(kw.toLowerCase())) {
                matched.push(scenario);
                break; // 一个场景只匹配一次
            }
        }
    }
    // 按优先级降序
    return matched.sort((a, b) => b.priority - a.priority);
}
/**
 * 按类别获取所有场景
 */
export function getScenariosByCategory(category) {
    return INTENT_SCENARIOS.filter((s) => s.category === category);
}
/**
 * 按 ID 精确获取场景
 */
export function getScenarioById(id) {
    return INTENT_SCENARIOS.find((s) => s.id === id);
}
/**
 * 从匹配的场景中汇总推荐商品（去重，按出现频次排序）
 */
export function aggregateProducts(scenarios) {
    const freq = new Map();
    for (const s of scenarios) {
        for (const p of s.products) {
            freq.set(p, (freq.get(p) || 0) + 1);
        }
    }
    return [...freq.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([name]) => name);
}
/**
 * 获取所有类别
 */
export function getAllCategories() {
    return [...new Set(INTENT_SCENARIOS.map((s) => s.category))];
}
/**
 * 获取场景统计信息
 */
export function getScenarioStats() {
    const byCategory = {
        "装修": 0,
        "维修": 0,
        "安装": 0,
        "紧急": 0,
        "购买": 0,
    };
    for (const s of INTENT_SCENARIOS) {
        byCategory[s.category]++;
    }
    return { total: INTENT_SCENARIOS.length, byCategory };
}
//# sourceMappingURL=intent-map.js.map