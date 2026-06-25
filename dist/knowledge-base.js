/**
 * 五金店知识库 - 老王3.0
 *
 * 包含200+条知识，覆盖：
 * - 规格解释（DN/fen/square/M系列）
 * - 安装指导（详细步骤、工具、注意事项）
 * - 使用场景（应用场景、推荐用途）
 * - 常见问题（故障排除、维修方案）
 */
// ─── 知识库数据 ──────────────────────────────────────────────────────────────────
export const KNOWLEDGE_BASE = [
    // ═══════════════════════════════════════════════════════════════════════════════
    // 规格解释（50+条）
    // ═══════════════════════════════════════════════════════════════════════════════
    // DN系列 - 公称直径
    {
        id: 'spec-dn15',
        category: 'spec',
        keyword: 'DN15',
        question: 'DN15什么意思？',
        answer: 'DN15是公称直径15mm，也叫4分，对应外径约20mm。这是家用最常用的水管规格，适用于进水管、角阀、水龙头等。',
        relatedProducts: ['角阀', '水龙头', '弯头', '三通'],
    },
    {
        id: 'spec-dn20',
        category: 'spec',
        keyword: 'DN20',
        question: 'DN20是什么规格？',
        answer: 'DN20是公称直径20mm，也叫6分，对应外径约25mm。常用于家用主水管、热水器进出水口。',
        relatedProducts: ['PPR管', '弯头', '三通', '阀门'],
    },
    {
        id: 'spec-dn25',
        category: 'spec',
        keyword: 'DN25',
        question: 'DN25是多大的管？',
        answer: 'DN25是公称直径25mm，也叫1寸，对应外径约32mm。常用于家用总进水管、热水器连接管。',
        relatedProducts: ['PPR管', '球阀', '止回阀'],
    },
    {
        id: 'spec-dn32',
        category: 'spec',
        keyword: 'DN32',
        question: 'DN32什么意思？',
        answer: 'DN32是公称直径32mm，也叫1寸2，对应外径约40mm。常用于商用或大户型主水管。',
        relatedProducts: ['PPR管', '镀锌管', '阀门'],
    },
    {
        id: 'spec-dn40',
        category: 'spec',
        keyword: 'DN40',
        question: 'DN40是多大？',
        answer: 'DN40是公称直径40mm，也叫1寸半，对应外径约50mm。常用于商业建筑、工业管道。',
        relatedProducts: ['镀锌管', '不锈钢管', '阀门'],
    },
    {
        id: 'spec-dn50',
        category: 'spec',
        keyword: 'DN50',
        question: 'DN50是什么规格？',
        answer: 'DN50是公称直径50mm，也叫2寸，对应外径约63mm。常用于排水管、下水管。',
        relatedProducts: ['PVC管', '地漏', '下水管'],
    },
    {
        id: 'spec-dn65',
        category: 'spec',
        keyword: 'DN65',
        question: 'DN65是多大？',
        answer: 'DN65是公称直径65mm，也叫2寸半，对应外径约75mm。常用于建筑排水立管。',
        relatedProducts: ['PVC管', '排水管件'],
    },
    {
        id: 'spec-dn80',
        category: 'spec',
        keyword: 'DN80',
        question: 'DN80什么意思？',
        answer: 'DN80是公称直径80mm，也叫3寸，对应外径约90mm。常用于建筑排水主管、消防管道。',
        relatedProducts: ['PVC管', '镀锌管', '消防管件'],
    },
    {
        id: 'spec-dn100',
        category: 'spec',
        keyword: 'DN100',
        question: 'DN100是多大？',
        answer: 'DN100是公称直径100mm，也叫4寸，对应外径约110mm。常用于马桶下水、建筑排水主管。',
        relatedProducts: ['PVC管', '马桶', '地漏'],
    },
    {
        id: 'spec-dn150',
        category: 'spec',
        keyword: 'DN150',
        question: 'DN150什么意思？',
        answer: 'DN150是公称直径150mm，也叫6寸，对应外径约160mm。常用于建筑排水总管、市政管道。',
        relatedProducts: ['PVC管', '排水管件'],
    },
    // 分系列 - 水管口径
    {
        id: 'spec-4fen',
        category: 'spec',
        keyword: '4分',
        question: '4分管是多大？',
        answer: '4分就是DN15，公称直径15mm，外径约20mm。这是家用最常用的水管规格，水龙头、角阀都是4分接口。',
        relatedProducts: ['角阀', '水龙头', '弯头'],
    },
    {
        id: 'spec-6fen',
        category: 'spec',
        keyword: '6分',
        question: '6分管是多大？',
        answer: '6分就是DN20，公称直径20mm，外径约25mm。常用于热水器进出水、家用主水管。',
        relatedProducts: ['PPR管', '弯头', '三通'],
    },
    {
        id: 'spec-1cun',
        category: 'spec',
        keyword: '1寸',
        question: '1寸管是多大？',
        answer: '1寸就是DN25，公称直径25mm，外径约32mm。常用于家用总进水管、热水器连接。',
        relatedProducts: ['PPR管', '球阀'],
    },
    {
        id: 'spec-1cun2',
        category: 'spec',
        keyword: '1寸2',
        question: '1寸2管是多大？',
        answer: '1寸2就是DN32，公称直径32mm，外径约40mm。常用于大户型主水管、商用管道。',
        relatedProducts: ['PPR管', '镀锌管'],
    },
    {
        id: 'spec-1cun5',
        category: 'spec',
        keyword: '1寸半',
        question: '1寸半管是多大？',
        answer: '1寸半就是DN40，公称直径40mm，外径约50mm。常用于商业建筑、工业管道。',
        relatedProducts: ['镀锌管', '不锈钢管'],
    },
    {
        id: 'spec-2cun',
        category: 'spec',
        keyword: '2寸',
        question: '2寸管是多大？',
        answer: '2寸就是DN50，公称直径50mm，外径约63mm。常用于排水管、下水管。',
        relatedProducts: ['PVC管', '地漏'],
    },
    // 平方系列 - 电线截面积
    {
        id: 'spec-1pingfang',
        category: 'spec',
        keyword: '1平方',
        question: '1平方电线什么意思？',
        answer: '1平方指电线导体截面积1mm²，安全载流量约6-8A，可承受约1300-1700W。适用于灯具、电话线等小功率设备。',
        relatedProducts: ['电线', '灯泡', '开关'],
    },
    {
        id: 'spec-15pingfang',
        category: 'spec',
        keyword: '1.5平方',
        question: '1.5平方电线能带多少瓦？',
        answer: '1.5平方电线截面积1.5mm²，安全载流量约10-12A，可承受约2200-2600W。适用于照明回路、普通插座。',
        relatedProducts: ['电线', '开关', '插座'],
    },
    {
        id: 'spec-25pingfang',
        category: 'spec',
        keyword: '2.5平方',
        question: '2.5平方电线能带多少瓦？',
        answer: '2.5平方电线截面积2.5mm²，安全载流量约16-20A，可承受约3500-4400W。适用于普通插座回路、空调挂机。',
        relatedProducts: ['电线', '插座', '断路器'],
    },
    {
        id: 'spec-4pingfang',
        category: 'spec',
        keyword: '4平方',
        question: '4平方电线能带多少瓦？',
        answer: '4平方电线截面积4mm²，安全载流量约24-28A，可承受约5200-6100W。适用于空调柜机、厨房、卫生间等大功率回路。',
        relatedProducts: ['电线', '断路器', '漏电保护器'],
    },
    {
        id: 'spec-6pingfang',
        category: 'spec',
        keyword: '6平方',
        question: '6平方电线能带多少瓦？',
        answer: '6平方电线截面积6mm²，安全载流量约32-40A，可承受约7000-8800W。适用于进户主线、中央空调、即热式热水器。',
        relatedProducts: ['电线', '断路器'],
    },
    {
        id: 'spec-10pingfang',
        category: 'spec',
        keyword: '10平方',
        question: '10平方电线能带多少瓦？',
        answer: '10平方电线截面积10mm²，安全载流量约50-60A，可承受约11000-13200W。适用于别墅进户主线、大型设备供电。',
        relatedProducts: ['电线', '电缆'],
    },
    {
        id: 'spec-16pingfang',
        category: 'spec',
        keyword: '16平方',
        question: '16平方电线能带多少瓦？',
        answer: '16平方电线截面积16mm²，安全载流量约70-80A。适用于商业建筑总进线、工业设备供电。',
        relatedProducts: ['电缆', '断路器'],
    },
    // M系列 - 螺栓直径
    {
        id: 'spec-m3',
        category: 'spec',
        keyword: 'M3',
        question: 'M3螺丝是多大？',
        answer: 'M3表示螺纹公称直径3mm，螺距0.5mm。适用于小型电子设备、电器面板固定。',
        relatedProducts: ['螺丝', '螺母', '垫圈'],
    },
    {
        id: 'spec-m4',
        category: 'spec',
        keyword: 'M4',
        question: 'M4螺丝是多大？',
        answer: 'M4表示螺纹公称直径4mm，螺距0.7mm。适用于小型家具、电器外壳固定。',
        relatedProducts: ['螺丝', '螺母', '垫圈'],
    },
    {
        id: 'spec-m5',
        category: 'spec',
        keyword: 'M5',
        question: 'M5螺丝是多大？',
        answer: 'M5表示螺纹公称直径5mm，螺距0.8mm。适用于中型家具、电器安装。',
        relatedProducts: ['螺丝', '螺母', '垫圈'],
    },
    {
        id: 'spec-m6',
        category: 'spec',
        keyword: 'M6',
        question: 'M6螺丝是多大？',
        answer: 'M6表示螺纹公称直径6mm，螺距1mm。适用于家具组装、电器安装、轻型钢结构。',
        relatedProducts: ['螺丝', '螺母', '垫圈', '膨胀螺丝'],
    },
    {
        id: 'spec-m8',
        category: 'spec',
        keyword: 'M8',
        question: 'M8螺丝是多大？',
        answer: 'M8表示螺纹公称直径8mm，螺距1.25mm。适用于重型家具、设备安装、钢结构连接。',
        relatedProducts: ['螺栓', '螺母', '垫圈', '膨胀螺丝'],
    },
    {
        id: 'spec-m10',
        category: 'spec',
        keyword: 'M10',
        question: 'M10螺丝是多大？',
        answer: 'M10表示螺纹公称直径10mm，螺距1.5mm。适用于重型设备安装、建筑结构连接。',
        relatedProducts: ['螺栓', '螺母', '垫圈', '膨胀螺丝'],
    },
    {
        id: 'spec-m12',
        category: 'spec',
        keyword: 'M12',
        question: 'M12螺丝是多大？',
        answer: 'M12表示螺纹公称直径12mm，螺距1.75mm。适用于大型设备、建筑钢结构、桥梁等重型连接。',
        relatedProducts: ['螺栓', '螺母', '垫圈'],
    },
    {
        id: 'spec-m16',
        category: 'spec',
        keyword: 'M16',
        question: 'M16螺丝是多大？',
        answer: 'M16表示螺纹公称直径16mm，螺距2mm。适用于大型钢结构、重型机械、桥梁工程。',
        relatedProducts: ['螺栓', '螺母', '垫圈'],
    },
    // 电线规格补充
    {
        id: 'spec-bv',
        category: 'spec',
        keyword: 'BV',
        question: 'BV电线什么意思？',
        answer: 'BV是铜芯聚氯乙烯绝缘电线，B代表布线用，V代表聚氯乙烯绝缘。是最常用的家用电线类型。',
        relatedProducts: ['电线', '插座', '开关'],
    },
    {
        id: 'spec-bvr',
        category: 'spec',
        keyword: 'BVR',
        question: 'BVR电线什么意思？',
        answer: 'BVR是铜芯聚氯乙烯绝缘软电线，R代表软线。比BV线更柔软，适合需要弯曲的场合。',
        relatedProducts: ['电线', '插座'],
    },
    {
        id: 'spec-rvv',
        category: 'spec',
        keyword: 'RVV',
        question: 'RVV电线什么意思？',
        answer: 'RVV是铜芯聚氯乙烯绝缘聚氯乙烯护套软电线，也叫电源线。常用于电器电源连接、监控线缆。',
        relatedProducts: ['电线', '电缆'],
    },
    {
        id: 'spec-rvs',
        category: 'spec',
        keyword: 'RVS',
        question: 'RVS电线什么意思？',
        answer: 'RVS是铜芯聚氯乙烯绝缘绞型连接用软电线，也叫消防线。常用于消防系统、应急照明。',
        relatedProducts: ['电线', '电缆'],
    },
    // 管材规格补充
    {
        id: 'spec-ppr',
        category: 'spec',
        keyword: 'PPR',
        question: 'PPR管什么意思？',
        answer: 'PPR是无规共聚聚丙烯管，也叫热熔管。耐高温、耐腐蚀，是目前家装最常用的冷热水管材。',
        relatedProducts: ['PPR管', '弯头', '三通', '阀门'],
    },
    {
        id: 'spec-pvc',
        category: 'spec',
        keyword: 'PVC',
        question: 'PVC管什么意思？',
        answer: 'PVC是聚氯乙烯管，主要用于排水、排污。家装中常用的PVC排水管规格有DN50、DN75、DN110。',
        relatedProducts: ['PVC管', '地漏', '下水管'],
    },
    {
        id: 'spec-pe',
        category: 'spec',
        keyword: 'PE',
        question: 'PE管什么意思？',
        answer: 'PE是聚乙烯管，柔韧性好，耐腐蚀。常用于室外给水管道、燃气管道、地暖管。',
        relatedProducts: ['PE管', '管件'],
    },
    {
        id: 'spec-pert',
        category: 'spec',
        keyword: 'PE-RT',
        question: 'PE-RT管什么意思？',
        answer: 'PE-RT是耐热聚乙烯管，可耐95°C高温。是地暖管的首选材质，也可用于冷热水供应。',
        relatedProducts: ['地暖管', '分水器'],
    },
    {
        id: 'spec-pex',
        category: 'spec',
        keyword: 'PEX',
        question: 'PEX管什么意思？',
        answer: 'PEX是交联聚乙烯管，耐高温耐压性能优异。常用于地暖管、暖气片连接管。',
        relatedProducts: ['地暖管', '暖气片'],
    },
    // 电气规格补充
    {
        id: 'spec-c16',
        category: 'spec',
        keyword: 'C16',
        question: 'C16断路器什么意思？',
        answer: 'C16表示C型脱扣曲线、额定电流16A的断路器。C型适用于照明和一般插座回路，跳闸电流为额定电流的5-10倍。',
        relatedProducts: ['断路器', '开关'],
    },
    {
        id: 'spec-c20',
        category: 'spec',
        keyword: 'C20',
        question: 'C20断路器什么意思？',
        answer: 'C20表示C型脱扣曲线、额定电流20A的断路器。适用于普通插座回路、空调挂机回路。',
        relatedProducts: ['断路器', '插座'],
    },
    {
        id: 'spec-c32',
        category: 'spec',
        keyword: 'C32',
        question: 'C32断路器什么意思？',
        answer: 'C32表示C型脱扣曲线、额定电流32A的断路器。适用于厨房、卫生间等大功率回路、空调柜机。',
        relatedProducts: ['断路器', '漏电保护器'],
    },
    {
        id: 'spec-c40',
        category: 'spec',
        keyword: 'C40',
        question: 'C40断路器什么意思？',
        answer: 'C40表示C型脱扣曲线、额定电流40A的断路器。适用于总开关、大功率设备回路。',
        relatedProducts: ['断路器'],
    },
    {
        id: 'spec-dz47',
        category: 'spec',
        keyword: 'DZ47',
        question: 'DZ47什么意思？',
        answer: 'DZ47是一种小型断路器型号，也叫微断。是最常用的家用断路器，有C10、C16、C20、C32、C40等规格。',
        relatedProducts: ['断路器', '漏电保护器'],
    },
    {
        id: 'spec-leakage-30ma',
        category: 'spec',
        keyword: '30mA',
        question: '30mA漏电保护器什么意思？',
        answer: '30mA表示漏电保护器的动作电流为30毫安。当漏电电流达到30mA时，保护器会在0.1秒内跳闸，保护人身安全。',
        relatedProducts: ['漏电保护器', '断路器'],
    },
    // 螺丝规格补充
    {
        id: 'spec-zi-gong',
        category: 'spec',
        keyword: '自攻螺丝',
        question: '自攻螺丝什么意思？',
        answer: '自攻螺丝是一种不需要螺母的螺丝，螺纹较尖锐，可以直接拧入金属薄板、塑料、木材等材料。常见规格有M3、M4、M5、M6。',
        relatedProducts: ['自攻螺丝', '螺丝刀'],
    },
    {
        id: 'spec-peng-zhang',
        category: 'spec',
        keyword: '膨胀螺丝',
        question: '膨胀螺丝什么意思？',
        answer: '膨胀螺丝通过膨胀管在墙体内膨胀产生摩擦力来固定。适用于混凝土、砖墙等实心墙体。常见规格有M6、M8、M10、M12。',
        relatedProducts: ['膨胀螺丝', '电钻'],
    },
    // 油漆规格补充
    {
        id: 'spec-rujiaoqi',
        category: 'spec',
        keyword: '乳胶漆',
        question: '乳胶漆什么意思？',
        answer: '乳胶漆是以合成树脂乳液为基料的水性涂料，环保无毒，易施工。用于墙面装饰，有哑光、丝光、亮光等不同光泽度。',
        relatedProducts: ['乳胶漆', '腻子粉', '砂纸', '滚筒'],
    },
    {
        id: 'spec-nifen',
        category: 'spec',
        keyword: '腻子粉',
        question: '腻子粉什么意思？',
        answer: '腻子粉是墙面找平材料，用于填补墙面不平整处。分为内墙腻子和外墙腻子，施工后需打磨再刷漆。',
        relatedProducts: ['腻子粉', '砂纸', '乳胶漆'],
    },
    {
        id: 'spec-boli-jiao',
        category: 'spec',
        keyword: '玻璃胶',
        question: '玻璃胶什么意思？',
        answer: '玻璃胶是硅酮密封胶，用于玻璃、陶瓷、金属等材料的粘接和密封。分为酸性和中性两种，中性胶更环保。',
        relatedProducts: ['玻璃胶', '美工刀'],
    },
    // ═══════════════════════════════════════════════════════════════════════════════
    // 安装指导（50+条）
    // ═══════════════════════════════════════════════════════════════════════════════
    // 水龙头安装
    {
        id: 'install-shuilongtou',
        category: 'install',
        keyword: '水龙头',
        question: '水龙头怎么装？',
        answer: '水龙头安装步骤：1.关闭总水阀；2.在螺纹处缠绕生料带（顺时针8-10圈）；3.将水龙头拧入接口，用扳手拧紧；4.打开总阀检查是否漏水。注意：不要拧太紧，防止损坏螺纹。',
        relatedProducts: ['水龙头', '生料带', '扳手'],
    },
    {
        id: 'install-shuilongtou-chufang',
        category: 'install',
        keyword: '厨房水龙头',
        question: '厨房水龙头怎么装？',
        answer: '厨房水龙头安装步骤：1.关闭总水阀；2.拆除旧龙头；3.清理台面安装孔；4.在新龙头螺纹处缠生料带；5.将龙头穿过台面孔，从下方用螺母固定；6.连接冷热水管；7.打开总阀测试。工具：扳手、生料带。',
        relatedProducts: ['水龙头', '生料带', '扳手', '软管'],
    },
    {
        id: 'install-shuilongtou-weishengjian',
        category: 'install',
        keyword: '卫生间水龙头',
        question: '卫生间水龙头怎么装？',
        answer: '卫生间水龙头安装步骤：1.关闭总水阀；2.拆除旧龙头；3.在新龙头螺纹处缠生料带（顺时针8-10圈）；4.将龙头拧入墙面接口，用扳手拧紧；5.连接冷热水管；6.打开总阀测试。注意：台盆龙头需要用螺母从下方固定。',
        relatedProducts: ['水龙头', '生料带', '扳手', '软管'],
    },
    // 角阀安装
    {
        id: 'install-jiaofa',
        category: 'install',
        keyword: '角阀',
        question: '角阀怎么装？',
        answer: '角阀安装步骤：1.关闭总水阀；2.在角阀螺纹处缠绕生料带（顺时针10-15圈）；3.将角阀拧入墙面出水口，用扳手拧紧；4.连接软管；5.打开总阀检查是否漏水。注意：缠生料带方向要正确，否则会漏水。',
        relatedProducts: ['角阀', '生料带', '扳手', '软管'],
    },
    {
        id: 'install-jiaofa-mashu',
        category: 'install',
        keyword: '马桶角阀',
        question: '马桶角阀怎么装？',
        answer: '马桶角阀安装步骤：1.关闭总水阀；2.在角阀螺纹处缠生料带（顺时针10-15圈）；3.将角阀拧入墙面出水口，用扳手拧紧；4.连接马桶进水软管；5.打开总阀测试。注意：角阀安装高度一般离地20-25cm。',
        relatedProducts: ['角阀', '生料带', '扳手', '软管'],
    },
    // 球阀安装
    {
        id: 'install-qiufa',
        category: 'install',
        keyword: '球阀',
        question: '球阀怎么装？',
        answer: '球阀安装步骤：1.关闭总水阀；2.在球阀螺纹处缠生料带；3.将球阀拧入管道接口，用扳手拧紧；4.打开总阀测试开关是否灵活。注意：球阀手柄方向要便于操作，PPR球阀需要用热熔器连接。',
        relatedProducts: ['球阀', '生料带', '扳手'],
    },
    // 止回阀安装
    {
        id: 'install-zhihuifa',
        category: 'install',
        keyword: '止回阀',
        question: '止回阀怎么装？',
        answer: '止回阀安装步骤：1.关闭总水阀；2.确认止回阀方向（箭头指向水流方向）；3.在螺纹处缠生料带；4.拧入管道接口，用扳手拧紧；5.打开总阀测试。注意：止回阀有方向，装反会堵塞水流。',
        relatedProducts: ['止回阀', '生料带', '扳手'],
    },
    // 减压阀安装
    {
        id: 'install-jianyafa',
        category: 'install',
        keyword: '减压阀',
        question: '减压阀怎么装？',
        answer: '减压阀安装步骤：1.关闭总水阀；2.在减压阀螺纹处缠生料带；3.将减压阀拧入管道接口（注意方向，箭头指向水流方向）；4.调节压力至合适值（一般0.15-0.3MPa）；5.打开总阀测试。工具：扳手、生料带。',
        relatedProducts: ['减压阀', '生料带', '扳手', '压力表'],
    },
    // 花洒安装
    {
        id: 'install-huasa',
        category: 'install',
        keyword: '花洒',
        question: '花洒怎么装？',
        answer: '花洒安装步骤：1.关闭总水阀；2.在花洒龙头螺纹处缠生料带；3.将龙头拧入墙面接口；4.安装花洒支架（用膨胀螺丝固定）；5.连接花洒软管；6.打开总阀测试。工具：扳手、生料带、电钻、膨胀螺丝。',
        relatedProducts: ['花洒', '生料带', '扳手', '膨胀螺丝'],
    },
    {
        id: 'install-huasa-zhijia',
        category: 'install',
        keyword: '花洒支架',
        question: '花洒支架怎么装？',
        answer: '花洒支架安装步骤：1.确定安装高度（一般离地1.8-2m）；2.用电钻在墙面打孔；3.塞入膨胀管；4.用螺丝固定支架；5.将花洒杆插入支架。工具：电钻、膨胀螺丝、螺丝刀、卷尺。',
        relatedProducts: ['花洒支架', '膨胀螺丝', '电钻'],
    },
    // 马桶安装
    {
        id: 'install-mashu',
        category: 'install',
        keyword: '马桶',
        question: '马桶怎么装？',
        answer: '马桶安装步骤：1.检查下水管位置；2.安装法兰圈（密封圈）；3.将马桶对准下水管放下；4.用膨胀螺丝固定马桶底座；5.连接进水软管和角阀；6.打玻璃胶密封底座；7.打开水阀测试冲水。工具：扳手、膨胀螺丝、玻璃胶。',
        relatedProducts: ['马桶', '法兰圈', '膨胀螺丝', '玻璃胶', '软管'],
    },
    // 地漏安装
    {
        id: 'install-dilou',
        category: 'install',
        keyword: '地漏',
        question: '地漏怎么装？',
        answer: '地漏安装步骤：1.清理下水口；2.将地漏芯放入下水管；3.在地漏边缘涂玻璃胶；4.将地漏面板按入，调整水平；5.等待玻璃胶固化（24小时）。注意：地漏面板要比周围地面低2-3mm，便于排水。',
        relatedProducts: ['地漏', '玻璃胶'],
    },
    // 下水管安装
    {
        id: 'install-xiashuiguan',
        category: 'install',
        keyword: '下水管',
        question: '下水管怎么装？',
        answer: '下水管安装步骤：1.测量管道长度；2.用PVC管剪切割合适长度；3.在管口涂PVC胶水；4.将管件插入接口，旋转1/4圈；5.保持30秒固定。注意：PVC胶水固化需要24小时，期间不要通水。',
        relatedProducts: ['PVC管', 'PVC胶水', '管箍', '三通'],
    },
    // 存水弯安装
    {
        id: 'install-cunshuiwan',
        category: 'install',
        keyword: '存水弯',
        question: '存水弯怎么装？',
        answer: '存水弯安装步骤：1.确认存水弯类型（P型或S型）；2.将存水弯上口连接洗手盆下水口；3.下口连接下水管；4.用管箍拧紧各接口；5.放水测试是否漏水。注意：存水弯能防止下水道臭气回流，必须安装。',
        relatedProducts: ['存水弯', '管箍', '下水管'],
    },
    // 开关安装
    {
        id: 'install-kaiguan',
        category: 'install',
        keyword: '开关',
        question: '开关怎么装？',
        answer: '开关安装步骤：1.断电（拉下断路器）；2.用验电笔确认无电；3.将火线接入开关L孔；4.将灯具控制线接入L1孔；5.拧紧接线端子；6.将开关固定到暗盒；7.装上开关面板；8.通电测试。工具：螺丝刀、验电笔、剥线钳。',
        relatedProducts: ['开关', '验电笔', '螺丝刀'],
    },
    {
        id: 'install-kaiguan-shuangkong',
        category: 'install',
        keyword: '双控开关',
        question: '双控开关怎么装？',
        answer: '双控开关安装步骤：1.断电；2.第一个开关：火线接L，两根控制线接L1、L2；3.第二个开关：两根控制线接L1、L2，灯具线接L；4.固定开关面板；5.通电测试。注意：双控开关需要三根线（火线+两根控制线）。',
        relatedProducts: ['双控开关', '电线', '验电笔'],
    },
    // 插座安装
    {
        id: 'install-chazuo',
        category: 'install',
        keyword: '插座',
        question: '插座怎么装？',
        answer: '插座安装步骤：1.断电；2.用验电笔确认无电；3.火线（红/棕）接L孔；4.零线（蓝）接N孔；5.地线（黄绿）接E孔；6.拧紧接线端子；7.将插座固定到暗盒；8.装上面板；9.通电测试。工具：螺丝刀、验电笔、剥线钳。',
        relatedProducts: ['插座', '验电笔', '螺丝刀', '电线'],
    },
    {
        id: 'install-chazuo-dikong',
        category: 'install',
        keyword: '地插',
        question: '地插怎么装？',
        answer: '地插安装步骤：1.在地面开槽预埋底盒；2.穿线并接线（火线L、零线N、地线E）；3.将底盒固定在地面；4.安装地插面板；5.通电测试。注意：地插底盒要比地面低5mm，防止积水。',
        relatedProducts: ['地插', '底盒', '电线'],
    },
    // 断路器安装
    {
        id: 'install-duanluqi',
        category: 'install',
        keyword: '断路器',
        question: '断路器怎么装？',
        answer: '断路器安装步骤：1.断开总电源；2.将断路器卡入配电箱导轨；3.火线接入断路器上方进线端；4.下方出线端接负载线；5.拧紧接线端子；6.合上总闸测试。注意：断路器规格要匹配线路负载，不能过大。',
        relatedProducts: ['断路器', '配电箱', '电线'],
    },
    {
        id: 'install-loudianbaohuqi',
        category: 'install',
        keyword: '漏电保护器',
        question: '漏电保护器怎么装？',
        answer: '漏电保护器安装步骤：1.断开总电源；2.将漏保卡入配电箱导轨；3.火线和零线分别接入进线端（L和N）；4.出线端接负载；5.拧紧接线端子；6.合闸后按测试按钮验证跳闸功能。注意：漏保下方线路不能和零线混用。',
        relatedProducts: ['漏电保护器', '配电箱', '电线'],
    },
    // 灯具安装
    {
        id: 'install-dengpao',
        category: 'install',
        keyword: '灯泡',
        question: '灯泡怎么装？',
        answer: '灯泡安装步骤：1.断电；2.将灯泡对准灯座螺口；3.顺时针旋转拧紧；4.通电测试。注意：LED灯泡比白炽灯省电80%，建议选用。E27是最常见的螺口规格。',
        relatedProducts: ['LED灯泡', '灯座'],
    },
    {
        id: 'install-xiandingdeng',
        category: 'install',
        keyword: '筒灯',
        question: '筒灯怎么装？',
        answer: '筒灯安装步骤：1.断电；2.在吊顶开孔（直径比筒灯小5mm）；3.将筒灯驱动器接线（火线L、零线N）；4.将筒灯弹簧卡扣按入开孔；5.通电测试。注意：开孔尺寸要准确，太大灯会掉，太小装不进。',
        relatedProducts: ['筒灯', 'LED驱动器', '电线'],
    },
    {
        id: 'install-shedeng',
        category: 'install',
        keyword: '射灯',
        question: '射灯怎么装？',
        answer: '射灯安装步骤：1.断电；2.在吊顶开孔；3.接线（火线L、零线N）；4.将射灯卡入开孔；5.调节照射角度；6.通电测试。注意：射灯功率不要太大，避免过热。建议选用LED射灯。',
        relatedProducts: ['射灯', 'LED驱动器', '电线'],
    },
    // 电线连接
    {
        id: 'install-jiexian',
        category: 'install',
        keyword: '接线',
        question: '电线怎么接？',
        answer: '电线连接步骤：1.断电；2.剥线（剥去绝缘层约10mm）；3.将两根线芯交叉缠绕；4.用绝缘胶带包扎；5.或用接线端子压接。注意：火线（红/棕）、零线（蓝）、地线（黄绿）不能接错。大功率设备建议用接线端子。',
        relatedProducts: ['电线', '绝缘胶带', '接线端子', '剥线钳'],
    },
    {
        id: 'install-jiexian-tong',
        category: 'install',
        keyword: '铜线接法',
        question: '铜线怎么接？',
        answer: '铜线连接方法：1.两根线剥皮约15mm；2.线芯交叉成X形；3.互相缠绕5-7圈；4.用绝缘胶带包扎3层。或用铜管压接：1.将两根线插入铜管；2.用压线钳压接2-3处。注意：接头要牢固，不能虚接。',
        relatedProducts: ['电线', '铜管', '压线钳', '绝缘胶带'],
    },
    // 水管连接
    {
        id: 'install-reshui',
        category: 'install',
        keyword: '热熔',
        question: 'PPR管怎么连接？',
        answer: 'PPR管热熔连接步骤：1.将热熔器预热至260°C；2.将管材和管件同时插入热熔器；3.加热5-10秒；4.迅速对接，保持10秒不动；5.冷却后即可通水。注意：加热时间根据管径调整，DN20约5秒，DN25约7秒。',
        relatedProducts: ['PPR管', '热熔器', '弯头', '三通'],
    },
    // 门锁安装
    {
        id: 'install-mensuo',
        category: 'install',
        keyword: '门锁',
        question: '门锁怎么装？',
        answer: '门锁安装步骤：1.确定锁体位置；2.在门侧面开槽（锁体槽）；3.在门面开孔（锁芯孔）；4.安装锁体，用螺丝固定；5.安装锁芯；6.安装门把手；7.安装锁扣板；8.测试开关是否顺畅。工具：电钻、开孔器、螺丝刀。',
        relatedProducts: ['门锁', '锁芯', '合页', '电钻'],
    },
    // 合页安装
    {
        id: 'install-heye',
        category: 'install',
        keyword: '合页',
        question: '合页怎么装？',
        answer: '合页安装步骤：1.确定合页位置（上门框20cm、下门框25cm）；2.在门框上开槽（合页厚度）；3.用螺丝固定合页一片在门框上；4.另一片固定在门上；5.挂上门，测试开关。工具：螺丝刀、凿子、电钻。',
        relatedProducts: ['合页', '螺丝', '螺丝刀'],
    },
    // 门吸安装
    {
        id: 'install-menxi',
        category: 'install',
        keyword: '门吸',
        question: '门吸怎么装？',
        answer: '门吸安装步骤：1.确定门吸位置（门完全打开时门边的位置）；2.在地面打孔，塞入膨胀管；3.用螺丝固定门吸底座；4.在门上对应位置固定门吸头；5.测试吸力。工具：电钻、膨胀螺丝、螺丝刀。',
        relatedProducts: ['门吸', '膨胀螺丝', '电钻'],
    },
    // 拉手安装
    {
        id: 'install-lashou',
        category: 'install',
        keyword: '拉手',
        question: '拉手怎么装？',
        answer: '拉手安装步骤：1.确定拉手位置；2.标记螺丝孔位；3.用电钻打孔；4.从内侧穿入螺丝；5.拧紧拉手。注意：拉手孔距要测量准确，常见孔距有64mm、96mm、128mm。工具：电钻、螺丝刀、卷尺。',
        relatedProducts: ['拉手', '螺丝', '电钻'],
    },
    // 油漆施工
    {
        id: 'install-shuaqi',
        category: 'install',
        keyword: '刷漆',
        question: '墙面怎么刷漆？',
        answer: '墙面刷漆步骤：1.清理墙面，修补裂缝；2.刮腻子（2-3遍）；3.打磨平整（用240目砂纸）；4.刷底漆（1遍）；5.刷面漆（2遍，间隔4小时）。工具：滚筒、刷子、腻子刀、砂纸。注意：通风良好，戴口罩。',
        relatedProducts: ['乳胶漆', '腻子粉', '砂纸', '滚筒'],
    },
    // 贴瓷砖
    {
        id: 'install-tieci',
        category: 'install',
        keyword: '贴瓷砖',
        question: '瓷砖怎么贴？',
        answer: '瓷砖铺贴步骤：1.墙面找平；2.瓷砖泡水（釉面砖需泡2小时）；3.在墙面涂瓷砖胶；4.将瓷砖按上，用橡皮锤敲平；5.用十字卡控制缝隙；6.24小时后填缝。工具：瓷砖胶、橡皮锤、十字卡、填缝剂。',
        relatedProducts: ['瓷砖胶', '填缝剂', '十字卡', '橡皮锤'],
    },
    // 窗帘杆安装
    {
        id: 'install-chuangliangan',
        category: 'install',
        keyword: '窗帘杆',
        question: '窗帘杆怎么装？',
        answer: '窗帘杆安装步骤：1.确定安装位置（窗框上方10-15cm）；2.标记支架位置；3.用电钻打孔；4.塞入膨胀管，固定支架；5.将窗帘杆放入支架；6.拧紧固定螺丝。工具：电钻、膨胀螺丝、卷尺、螺丝刀。',
        relatedProducts: ['窗帘杆', '膨胀螺丝', '电钻'],
    },
    // 网线安装
    {
        id: 'install-wangxian',
        category: 'install',
        keyword: '网线',
        question: '网线怎么接？',
        answer: '网线接线步骤：1.剥去外皮约3cm；2.按T568B标准排列线序（白橙、橙、白绿、蓝、白蓝、绿、白棕、棕）；3.将线芯插入水晶头；4.用压线钳压紧。注意：两端线序必须一致，否则网络不通。',
        relatedProducts: ['网线', '水晶头', '压线钳'],
    },
    // 水表安装
    {
        id: 'install-shuibiao',
        category: 'install',
        keyword: '水表',
        question: '水表怎么装？',
        answer: '水表安装步骤：1.关闭总水阀；2.在水表接口缠生料带；3.将水表拧入管道（注意方向，箭头指向水流方向）；4.用扳手拧紧；5.打开总阀测试。注意：水表前后需要安装阀门，便于维修更换。',
        relatedProducts: ['水表', '球阀', '生料带', '扳手'],
    },
    // 电表安装
    {
        id: 'install-dianbiao',
        category: 'install',
        keyword: '电表',
        question: '电表怎么装？',
        answer: '电表安装步骤：1.断开总电源；2.将电表固定在配电箱内；3.火线接入电表进线端（1、3号端子）；4.出线端（2、4号端子）接负载；5.拧紧接线端子；6.通电测试。注意：电表安装必须由专业电工操作。',
        relatedProducts: ['电表', '配电箱', '电线'],
    },
    // 配电箱安装
    {
        id: 'install-peidianxiang',
        category: 'install',
        keyword: '配电箱',
        question: '配电箱怎么装？',
        answer: '配电箱安装步骤：1.确定安装位置（一般离地1.5m）；2.在墙面开槽或打孔；3.用膨胀螺丝固定配电箱；4.安装导轨；5.将断路器、漏保卡入导轨；6.接线（进线、出线）；7.通电测试。工具：电钻、膨胀螺丝、螺丝刀。',
        relatedProducts: ['配电箱', '断路器', '漏电保护器', '膨胀螺丝'],
    },
    // 空调安装
    {
        id: 'install-kongtiao',
        category: 'install',
        keyword: '空调',
        question: '空调怎么装？',
        answer: '空调安装步骤：1.确定室内外机位置；2.安装室内机挂板；3.打墙孔（直径60mm）；4.连接铜管、排水管、电线；5.固定室内机；6.安装室外机支架；7.固定室外机；8.抽真空、加氟。注意：必须由专业人员安装。',
        relatedProducts: ['空调支架', '铜管', '保温棉'],
    },
    // 热水器安装
    {
        id: 'install-reshuiqi',
        category: 'install',
        keyword: '热水器',
        question: '热水器怎么装？',
        answer: '热水器安装步骤：1.确定安装位置（承重墙）；2.用膨胀螺丝固定挂架；3.挂上热水器；4.连接冷热水管（左热右冷）；5.连接电源（需有地线）；6.注满水后通电。注意：电热水器必须接地线，燃气热水器需通风。',
        relatedProducts: ['热水器', '角阀', '软管', '膨胀螺丝'],
    },
    // 净水器安装
    {
        id: 'install-jingshuiqi',
        category: 'install',
        keyword: '净水器',
        question: '净水器怎么装？',
        answer: '净水器安装步骤：1.关闭总水阀；2.在水管上安装三通接头；3.连接进水管到净水器；4.安装净水龙头（在台面开孔）；5.连接出水管到净水龙头；6.打开总阀，放水5分钟冲洗滤芯。工具：扳手、生料带、电钻。',
        relatedProducts: ['净水器', '三通', '软管', '净水龙头'],
    },
    // 水槽安装
    {
        id: 'install-水槽',
        category: 'install',
        keyword: '水槽',
        question: '水槽怎么装？',
        answer: '水槽安装步骤：1.在台面开孔（按水槽尺寸）；2.在水槽边缘涂玻璃胶；3.将水槽放入开孔；4.从下方用卡扣固定；5.安装下水管和存水弯；6.连接水龙头；7.测试是否漏水。工具：玻璃胶、扳手、螺丝刀。',
        relatedProducts: ['水槽', '玻璃胶', '下水管', '存水弯'],
    },
    // 燃气灶安装
    {
        id: 'install-ranqizao',
        category: 'install',
        keyword: '燃气灶',
        question: '燃气灶怎么装？',
        answer: '燃气灶安装步骤：1.在台面开孔；2.将燃气灶放入开孔；3.连接燃气管（用专用燃气管）；4.检查接口是否漏气（用肥皂水）；5.安装电池；6.点火测试。注意：燃气安装必须由专业人员操作，严禁私接。',
        relatedProducts: ['燃气灶', '燃气管', '燃气阀'],
    },
    // 排风扇安装
    {
        id: 'install-pafengshan',
        category: 'install',
        keyword: '排风扇',
        question: '排风扇怎么装？',
        answer: '排风扇安装步骤：1.在墙面或窗户开孔；2.将排风扇固定在孔位；3.接线（火线L、零线N）；4.安装百叶窗或防虫网；5.通电测试。注意：排风扇要安装在高处，便于排出热气和异味。',
        relatedProducts: ['排风扇', '电线', '膨胀螺丝'],
    },
    // 地暖安装
    {
        id: 'install-dinuan',
        category: 'install',
        keyword: '地暖',
        question: '地暖怎么装？',
        answer: '地暖安装步骤：1.地面找平；2.铺设保温板；3.铺设反射膜；4.铺设地暖管（间距15-20cm）；5.连接分集水器；6.打压测试（0.6MPa保持24小时）；7.回填水泥砂浆。注意：地暖管不能有接头，必须整根铺设。',
        relatedProducts: ['地暖管', '分水器', '保温板', '反射膜'],
    },
    // 防水施工
    {
        id: 'install-fangshui',
        category: 'install',
        keyword: '防水',
        question: '防水怎么做？',
        answer: '防水施工步骤：1.清理基层，修补裂缝；2.涂刷防水涂料（2-3遍，十字交叉涂刷）；3.墙面防水高度：淋浴区1.8m，其他区域30cm；4.地面防水要上翻30cm；5.闭水试验（蓄水48小时）。材料：防水涂料、滚筒、毛刷。',
        relatedProducts: ['防水涂料', '滚筒', '毛刷'],
    },
    // ═══════════════════════════════════════════════════════════════════════════════
    // 使用场景（50+条）
    // ═══════════════════════════════════════════════════════════════════════════════
    // DN系列场景
    {
        id: 'scenario-dn15',
        category: 'scenario',
        keyword: 'DN15',
        question: 'DN15用在哪里？',
        answer: 'DN15（4分）应用场景：1.家用进水管；2.水龙头接口；3.角阀接口；4.马桶进水管；5.热水器进出水口。这是家装最常用的水管规格。',
        relatedProducts: ['角阀', '水龙头', '弯头'],
    },
    {
        id: 'scenario-dn20',
        category: 'scenario',
        keyword: 'DN20',
        question: 'DN20用在哪里？',
        answer: 'DN20（6分）应用场景：1.家用主水管；2.热水器连接管；3.燃气热水器进出水；4.洗衣机进水口。比DN15流量更大，适合用水量大的场合。',
        relatedProducts: ['PPR管', '球阀', '弯头'],
    },
    {
        id: 'scenario-dn25',
        category: 'scenario',
        keyword: 'DN25',
        question: 'DN25用在哪里？',
        answer: 'DN25（1寸）应用场景：1.家用总进水管；2.热水器大流量连接；3.别墅主管道；4.商用小口径管道。适合多卫生间同时用水。',
        relatedProducts: ['PPR管', '球阀', '止回阀'],
    },
    {
        id: 'scenario-dn50',
        category: 'scenario',
        keyword: 'DN50',
        question: 'DN50用在哪里？',
        answer: 'DN50（2寸）应用场景：1.洗手盆下水；2.厨房下水；3.阳台排水；4.地漏连接管。是家装排水常用规格。',
        relatedProducts: ['PVC管', '地漏', '存水弯'],
    },
    {
        id: 'scenario-dn100',
        category: 'scenario',
        keyword: 'DN100',
        question: 'DN100用在哪里？',
        answer: 'DN100（4寸）应用场景：1.马桶下水管；2.建筑排水立管；3.地漏主管；4.洗衣机排水管。是家装排水必备规格。',
        relatedProducts: ['PVC管', '马桶', '地漏'],
    },
    // 电线场景
    {
        id: 'scenario-15pingfang',
        category: 'scenario',
        keyword: '1.5平方',
        question: '1.5平方电线用在哪里？',
        answer: '1.5平方电线应用场景：1.照明回路；2.普通灯具；3.开关连接线；4.小功率电器。安全载流量约10-12A，可承受约2200W。',
        relatedProducts: ['电线', '开关', '灯泡'],
    },
    {
        id: 'scenario-25pingfang',
        category: 'scenario',
        keyword: '2.5平方',
        question: '2.5平方电线用在哪里？',
        answer: '2.5平方电线应用场景：1.普通插座回路；2.空调挂机（1-1.5匹）；3.冰箱、洗衣机；4.厨房小家电。安全载流量约16-20A，可承受约3500-4400W。',
        relatedProducts: ['电线', '插座', '断路器'],
    },
    {
        id: 'scenario-4pingfang',
        category: 'scenario',
        keyword: '4平方',
        question: '4平方电线用在哪里？',
        answer: '4平方电线应用场景：1.空调柜机（2-3匹）；2.厨房专线（电磁炉、烤箱）；3.卫生间专线（浴霸、热水器）；4.即热式小厨宝。安全载流量约24-28A，可承受约5200-6100W。',
        relatedProducts: ['电线', '断路器', '漏电保护器'],
    },
    {
        id: 'scenario-6pingfang',
        category: 'scenario',
        keyword: '6平方',
        question: '6平方电线用在哪里？',
        answer: '6平方电线应用场景：1.进户主线；2.中央空调（5匹以上）；3.即热式热水器；4.大功率设备供电。安全载流量约32-40A，可承受约7000-8800W。',
        relatedProducts: ['电线', '电缆', '断路器'],
    },
    // 管材场景
    {
        id: 'scenario-ppr',
        category: 'scenario',
        keyword: 'PPR管',
        question: 'PPR管用在哪里？',
        answer: 'PPR管应用场景：1.家装冷热水管；2.暖气管道；3.纯净水管道；4.工业管道。优点：耐高温（95°C）、耐腐蚀、使用寿命长（50年）。',
        relatedProducts: ['PPR管', '弯头', '三通', '热熔器'],
    },
    {
        id: 'scenario-pvc',
        category: 'scenario',
        keyword: 'PVC管',
        question: 'PVC管用在哪里？',
        answer: 'PVC管应用场景：1.排水管道；2.排污管道；3.电线穿线管；4.通风管道。优点：价格便宜、安装方便、耐腐蚀。注意：PVC管不能用于热水。',
        relatedProducts: ['PVC管', 'PVC胶水', '管件'],
    },
    {
        id: 'scenario-pe',
        category: 'scenario',
        keyword: 'PE管',
        question: 'PE管用在哪里？',
        answer: 'PE管应用场景：1.室外给水管道；2.燃气管道；3.地暖管；4.农业灌溉。优点：柔韧性好、耐腐蚀、可弯曲施工。',
        relatedProducts: ['PE管', '管件'],
    },
    // 断路器场景
    {
        id: 'scenario-c16',
        category: 'scenario',
        keyword: 'C16',
        question: 'C16断路器用在哪里？',
        answer: 'C16断路器应用场景：1.照明回路；2.普通插座回路；3.小功率电器回路。额定电流16A，可承受约3500W负载。',
        relatedProducts: ['断路器', '配电箱'],
    },
    {
        id: 'scenario-c20',
        category: 'scenario',
        keyword: 'C20',
        question: 'C20断路器用在哪里？',
        answer: 'C20断路器应用场景：1.普通插座回路；2.空调挂机回路（1-1.5匹）；3.冰箱、洗衣机回路。额定电流20A，可承受约4400W负载。',
        relatedProducts: ['断路器', '配电箱'],
    },
    {
        id: 'scenario-c32',
        category: 'scenario',
        keyword: 'C32',
        question: 'C32断路器用在哪里？',
        answer: 'C32断路器应用场景：1.厨房专线回路；2.卫生间专线回路；3.空调柜机回路（2-3匹）；4.即热式热水器。额定电流32A，可承受约7000W负载。',
        relatedProducts: ['断路器', '漏电保护器'],
    },
    {
        id: 'scenario-leakage',
        category: 'scenario',
        keyword: '漏电保护器',
        question: '漏电保护器用在哪里？',
        answer: '漏电保护器应用场景：1.卫生间回路（必须）；2.厨房回路（建议）；3.阳台洗衣机回路；4.所有插座回路（建议）。漏保能在漏电时自动跳闸，保护人身安全。',
        relatedProducts: ['漏电保护器', '断路器', '配电箱'],
    },
    // 工具场景
    {
        id: 'scenario-banshou',
        category: 'scenario',
        keyword: '扳手',
        question: '扳手用在哪里？',
        answer: '扳手应用场景：1.拧紧水管接头；2.安装角阀、球阀；3.拆卸水龙头；4.紧固螺栓螺母。常用规格：8-10mm、12-14mm、17-19mm。活动扳手可调节开口大小。',
        relatedProducts: ['扳手', '活动扳手'],
    },
    {
        id: 'scenario-diandong',
        category: 'scenario',
        keyword: '电钻',
        question: '电钻用在哪里？',
        answer: '电钻应用场景：1.墙面打孔（安装膨胀螺丝）；2.安装窗帘杆、毛巾架；3.安装门锁、合页；4.安装柜子、架子。冲击钻可打混凝土墙，手电钻只能打木板、铁皮。',
        relatedProducts: ['电钻', '冲击钻', '钻头'],
    },
    {
        id: 'scenario-yanbidan',
        category: 'scenario',
        keyword: '验电笔',
        question: '验电笔用在哪里？',
        answer: '验电笔应用场景：1.检测电线是否带电；2.区分火线和零线；3.检查插座是否有电；4.排查电路故障。使用时手指接触笔尾金属部分，笔尖接触被测物体。',
        relatedProducts: ['验电笔', '万用表'],
    },
    // 辅料场景
    {
        id: 'scenario-shengliao',
        category: 'scenario',
        keyword: '生料带',
        question: '生料带用在哪里？',
        answer: '生料带应用场景：1.水管螺纹密封；2.角阀、球阀安装；3.水龙头安装；4.燃气管接头密封。使用方法：顺时针缠绕8-15圈，方向不能反。',
        relatedProducts: ['生料带', '角阀', '水龙头'],
    },
    {
        id: 'scenario-bolijiao',
        category: 'scenario',
        keyword: '玻璃胶',
        question: '玻璃胶用在哪里？',
        answer: '玻璃胶应用场景：1.马桶底座密封；2.洗手台边缘密封；3.淋浴房玻璃固定；4.厨柜台面接缝。分为酸性胶（粘性强、有味）和中性胶（环保、无味）。',
        relatedProducts: ['玻璃胶', '美工刀'],
    },
    {
        id: 'scenario-jueyuandai',
        category: 'scenario',
        keyword: '绝缘胶带',
        question: '绝缘胶带用在哪里？',
        answer: '绝缘胶带应用场景：1.电线接头绝缘；2.电线破损修补；3.临时绝缘处理。使用方法：半叠绕包扎3层以上。注意：重要接头建议用热缩管或接线端子。',
        relatedProducts: ['绝缘胶带', '热缩管', '接线端子'],
    },
    // 油漆场景
    {
        id: 'scenario-rujiaoqi',
        category: 'scenario',
        keyword: '乳胶漆',
        question: '乳胶漆用在哪里？',
        answer: '乳胶漆应用场景：1.室内墙面涂刷；2.天花板涂刷；3.旧墙翻新。优点：环保无毒、易施工、色彩丰富。建议：底漆1遍+面漆2遍。',
        relatedProducts: ['乳胶漆', '腻子粉', '砂纸', '滚筒'],
    },
    {
        id: 'scenario-fangshui',
        category: 'scenario',
        keyword: '防水涂料',
        question: '防水涂料用在哪里？',
        answer: '防水涂料应用场景：1.卫生间地面和墙面；2.厨房地面；3.阳台地面；4.屋顶防水。涂刷2-3遍，墙面淋浴区要刷到1.8m高。',
        relatedProducts: ['防水涂料', '滚筒', '毛刷'],
    },
    // 门窗场景
    {
        id: 'scenario-mensuo',
        category: 'scenario',
        keyword: '门锁',
        question: '门锁用在哪里？',
        answer: '门锁应用场景：1.入户门（防盗锁）；2.卧室门（室内锁）；3.卫生间门（卫浴锁）；4.办公室门。入户门建议用C级锁芯，安全系数最高。',
        relatedProducts: ['门锁', '锁芯', '合页'],
    },
    {
        id: 'scenario-heye',
        category: 'scenario',
        keyword: '合页',
        question: '合页用在哪里？',
        answer: '合页应用场景：1.室内门连接；2.柜门连接；3.窗户连接；4.箱盖连接。室内门一般用2-3个合页，大门用3-4个。材质有不锈钢、铁、铜。',
        relatedProducts: ['合页', '门吸', '螺丝'],
    },
    // 灯具场景
    {
        id: 'scenario-led',
        category: 'scenario',
        keyword: 'LED灯',
        question: 'LED灯用在哪里？',
        answer: 'LED灯应用场景：1.家庭照明（主灯、筒灯、射灯）；2.商业照明；3.户外照明；4.装饰照明。优点：节能80%、寿命长（5万小时）、无频闪。',
        relatedProducts: ['LED灯泡', '筒灯', '射灯', '灯带'],
    },
    {
        id: 'scenario-tongdeng',
        category: 'scenario',
        keyword: '筒灯',
        question: '筒灯用在哪里？',
        answer: '筒灯应用场景：1.客厅吊顶照明；2.走廊过道照明；3.厨房照明；4.商业空间照明。优点：光线均匀、不占空间、美观大方。常用功率3W、5W、7W。',
        relatedProducts: ['筒灯', 'LED驱动器'],
    },
    {
        id: 'scenario-shedeng',
        category: 'scenario',
        keyword: '射灯',
        question: '射灯用在哪里？',
        answer: '射灯应用场景：1.背景墙重点照明；2.展示柜照明；3.画作照明；4.商业展示照明。特点：光线集中、可调节角度、营造氛围。',
        relatedProducts: ['射灯', 'LED驱动器'],
    },
    // 卫浴场景
    {
        id: 'scenario-huasa',
        category: 'scenario',
        keyword: '花洒',
        question: '花洒用在哪里？',
        answer: '花洒应用场景：1.淋浴房洗澡；2.浴缸泡澡；3.简易淋浴区。选购建议：恒温花洒防烫伤；增压花洒适合低水压；手持+顶喷组合最实用。',
        relatedProducts: ['花洒', '软管', '角阀'],
    },
    {
        id: 'scenario-dilou',
        category: 'scenario',
        keyword: '地漏',
        question: '地漏用在哪里？',
        answer: '地漏应用场景：1.卫生间地面排水；2.厨房地面排水；3.阳台地面排水；4.淋浴区排水。选购建议：T型地漏防臭效果好；深水封地漏防臭持久但下水慢。',
        relatedProducts: ['地漏', '下水管', '存水弯'],
    },
    // 暖通场景
    {
        id: 'scenario-dinuan',
        category: 'scenario',
        keyword: '地暖',
        question: '地暖用在哪里？',
        answer: '地暖应用场景：1.家庭采暖（客厅、卧室）；2.办公室采暖；3.商业空间采暖。优点：舒适度高、不占空间、温度均匀。管材推荐：PE-RT管、PEX管。',
        relatedProducts: ['地暖管', '分水器', '保温板'],
    },
    {
        id: 'scenario-nuanqipian',
        category: 'scenario',
        keyword: '暖气片',
        question: '暖气片用在哪里？',
        answer: '暖气片应用场景：1.家庭采暖；2.办公室采暖；3.老房改造采暖。优点：升温快、可单独控制、安装方便。材质推荐：钢制暖气片、铜铝复合暖气片。',
        relatedProducts: ['暖气片', '阀门', '管件'],
    },
    // ═══════════════════════════════════════════════════════════════════════════════
    // 常见问题（50+条）
    // ═══════════════════════════════════════════════════════════════════════════════
    // 水龙头问题
    {
        id: 'faq-shuilongtou-loushui',
        category: 'faq',
        keyword: '水龙头漏水',
        question: '水龙头漏水怎么办？',
        answer: '水龙头漏水解决方案：1.检查生料带是否老化，重新缠绕；2.检查阀芯是否损坏，更换阀芯；3.检查接口是否松动，用扳手拧紧；4.如果是龙头体裂缝，需更换整个龙头。维修工具：扳手、生料带、阀芯。',
        relatedProducts: ['水龙头', '阀芯', '生料带', '扳手'],
    },
    {
        id: 'faq-shuilongtou-dishui',
        category: 'faq',
        keyword: '水龙头滴水',
        question: '水龙头滴水怎么修？',
        answer: '水龙头滴水维修：1.关闭角阀；2.拆下龙头把手（取下装饰盖，拧下螺丝）；3.取出阀芯；4.检查阀芯密封圈，如有磨损更换；5.重新安装。如果阀芯损坏，需要更换整个阀芯。',
        relatedProducts: ['阀芯', '扳手', '螺丝刀'],
    },
    {
        id: 'faq-shuilongtou-shuixiao',
        category: 'faq',
        keyword: '水龙头水小',
        question: '水龙头出水小怎么办？',
        answer: '水龙头出水小解决方案：1.检查起泡器是否堵塞，拆下清洗；2.检查角阀是否完全打开；3.检查水管是否堵塞；4.检查水压是否正常。起泡器清洗方法：拧下龙头嘴，用醋浸泡1小时，刷洗干净。',
        relatedProducts: ['起泡器', '角阀'],
    },
    // 马桶问题
    {
        id: 'faq-mashu-loushui',
        category: 'faq',
        keyword: '马桶漏水',
        question: '马桶漏水怎么办？',
        answer: '马桶漏水解决方案：1.检查进水软管接口，拧紧或更换；2.检查角阀是否漏水，更换角阀；3.检查马桶底座是否漏水，重新打玻璃胶；4.检查水箱配件，更换进水阀或排水阀。',
        relatedProducts: ['角阀', '软管', '玻璃胶', '马桶配件'],
    },
    {
        id: 'faq-mashu-dushui',
        category: 'faq',
        keyword: '马桶堵了',
        question: '马桶堵了怎么办？',
        answer: '马桶堵塞解决方案：1.用皮搋子（马桶吸）反复按压；2.倒入热水+洗洁精，等待10分钟再冲；3.用马桶疏通器（弹簧式）疏通；4.以上无效则请专业疏通。注意：不要倒油脂、纸巾以外的杂物。',
        relatedProducts: ['皮搋子', '马桶疏通器'],
    },
    {
        id: 'faq-mashu-butingjinshui',
        category: 'faq',
        keyword: '马桶不停进水',
        question: '马桶不停进水怎么办？',
        answer: '马桶不停进水解决方案：1.检查浮球是否卡住，调整位置；2.检查进水阀密封圈，更换；3.检查水位是否过高，调整浮球高度；4.如果进水阀损坏，更换整个进水阀。配件：进水阀、浮球。',
        relatedProducts: ['进水阀', '浮球'],
    },
    // 漏电问题
    {
        id: 'faq-tiaozha',
        category: 'faq',
        keyword: '跳闸',
        question: '开关跳闸怎么办？',
        answer: '跳闸排查步骤：1.确定哪个回路跳闸；2.检查该回路是否有电器短路；3.检查线路是否老化破皮；4.检查是否过载（电器功率超过断路器额定电流）；5.检查漏电保护器是否误动作。如果频繁跳闸，建议请电工检查。',
        relatedProducts: ['断路器', '漏电保护器', '电线'],
    },
    {
        id: 'faq-loudian',
        category: 'faq',
        keyword: '漏电',
        question: '漏电怎么办？',
        answer: '漏电排查步骤：1.拔掉所有电器插头；2.逐一插上电器，找出漏电设备；3.检查电线是否破皮；4.检查插座是否进水；5.检查电器是否漏电。漏电非常危险，必须立即处理。建议请专业电工检查。',
        relatedProducts: ['漏电保护器', '验电笔', '电线'],
    },
    {
        id: 'faq-meidian',
        category: 'faq',
        keyword: '没电',
        question: '家里没电怎么办？',
        answer: '没电排查步骤：1.检查邻居家是否有电（排除停电）；2.检查总闸是否跳闸；3.检查各回路断路器是否跳闸；4.检查漏电保护器是否跳闸；5.如果都正常，可能是电表或进线故障，联系物业或供电局。',
        relatedProducts: ['断路器', '漏电保护器', '配电箱'],
    },
    {
        id: 'faq-dianxianfare',
        category: 'faq',
        keyword: '电线发热',
        question: '电线发热怎么办？',
        answer: '电线发热原因及解决：1.过载——减少电器或更换更粗的电线；2.接头虚接——重新接线或用端子压接；3.电线老化——更换新电线；4.接触不良——检查插座和开关。电线发热是火灾隐患，必须立即处理！',
        relatedProducts: ['电线', '接线端子', '插座'],
    },
    // 水管问题
    {
        id: 'faq-shuiguan-loushui',
        category: 'faq',
        keyword: '水管漏水',
        question: '水管漏水怎么办？',
        answer: '水管漏水解决方案：1.关闭总水阀；2.检查漏水位置（接头、管身）；3.接头漏水：重新缠生料带拧紧；4.管身漏水：用管箍临时修补，或更换管道；5.PPR管漏水需热熔修补。建议请专业水暖工处理。',
        relatedProducts: ['生料带', '管箍', 'PPR管', '热熔器'],
    },
    {
        id: 'faq-shuiguan-dongle',
        category: 'faq',
        keyword: '水管冻了',
        question: '水管冻了怎么办？',
        answer: '水管解冻方法：1.用热毛巾包裹水管；2.用电吹风加热（不要用明火）；3.浇温水（不要用开水）；4.预防措施：冬季保持小水流、包裹保温棉、关闭不用的水阀。注意：解冻后检查是否漏水。',
        relatedProducts: ['保温棉', '电热伴热带'],
    },
    {
        id: 'faq-shuiguan dusa',
        category: 'faq',
        keyword: '水管堵了',
        question: '水管堵了怎么办？',
        answer: '水管堵塞解决方案：1.厨房下水：倒入热水+小苏打+醋；2.卫生间下水：用疏通器或皮搋子；3.严重堵塞：请专业疏通；4.预防：安装过滤网、定期清理。不要倒入油脂、头发等易堵物。',
        relatedProducts: ['疏通器', '皮搋子', '下水管'],
    },
    {
        id: 'faq-shuiya-di',
        category: 'faq',
        keyword: '水压低',
        question: '水压低怎么办？',
        answer: '水压低解决方案：1.检查总阀是否完全打开；2.检查水管是否堵塞；3.安装增压泵；4.检查是否高峰期用水；5.联系物业或自来水公司。增压泵选购：根据楼层和用水量选择功率。',
        relatedProducts: ['增压泵', '球阀'],
    },
    {
        id: 'faq-shuizhong-chongwei',
        category: 'faq',
        keyword: '水有臭味',
        question: '水有臭味怎么办？',
        answer: '水有臭味原因及解决：1.下水道臭气回流——检查存水弯是否有水；2.水质问题——安装净水器；3.热水器问题——清洗热水器内胆；4.管道污染——冲洗管道。建议安装存水弯和防臭地漏。',
        relatedProducts: ['存水弯', '防臭地漏', '净水器'],
    },
    // 门锁问题
    {
        id: 'faq-mensuo-kabu',
        category: 'faq',
        keyword: '门锁卡住',
        question: '门锁卡住怎么办？',
        answer: '门锁卡住解决方案：1.往锁芯注入铅笔芯粉末（石墨粉）；2.轻轻摇动钥匙，不要硬拧；3.检查锁体是否错位，调整锁扣板位置；4.如果钥匙断在锁里，用镊子取出或请锁匠。不要注入机油，会粘灰尘。',
        relatedProducts: ['锁芯', '石墨粉'],
    },
    {
        id: 'faq-mensuo-suanse',
        category: 'faq',
        keyword: '锁芯生锈',
        question: '锁芯生锈怎么办？',
        answer: '锁芯生锈处理：1.注入除锈剂（WD-40）；2.等待10分钟；3.反复插入拔出钥匙；4.注入石墨粉润滑；5.如果严重生锈，更换锁芯。预防：定期注入石墨粉，不要用机油。',
        relatedProducts: ['锁芯', '除锈剂', '石墨粉'],
    },
    // 开关插座问题
    {
        id: 'faq-kaiguan-huai',
        category: 'faq',
        keyword: '开关坏了',
        question: '开关坏了怎么办？',
        answer: '开关更换步骤：1.断电；2.用验电笔确认无电；3.拆下旧开关面板；4.记录接线位置；5.断开电线；6.按相同方式接新开关；7.固定面板；8.通电测试。注意：火线接L，控制线接L1。',
        relatedProducts: ['开关', '验电笔', '螺丝刀'],
    },
    {
        id: 'faq-chazuo-song',
        category: 'faq',
        keyword: '插座松了',
        question: '插座松了怎么办？',
        answer: '插座松动解决方案：1.断电；2.拆下面板；3.检查暗盒是否松动，如果是则用暗盒修复器固定；4.检查接线端子是否松动，拧紧；5.重新固定面板。如果插座老化，建议更换新插座。',
        relatedProducts: ['插座', '暗盒修复器', '螺丝刀'],
    },
    {
        id: 'faq-chazuo-maohuo',
        category: 'faq',
        keyword: '插座冒火花',
        question: '插座冒火花怎么办？',
        answer: '插座冒火花原因及解决：1.接触不良——更换插座；2.过载——减少电器或更换大功率插座；3.短路——检查线路；4.插座老化——更换新插座。冒火花是火灾隐患，必须立即处理！',
        relatedProducts: ['插座', '电线'],
    },
    {
        id: 'faq-chazuo-meidian',
        category: 'faq',
        keyword: '插座没电',
        question: '插座没电怎么办？',
        answer: '插座没电排查：1.用验电笔检测插座是否有电；2.检查该回路断路器是否跳闸；3.检查漏电保护器是否跳闸；4.检查插座接线是否松动；5.检查电线是否断路。如果是单个插座问题，可能是接线松动或插座损坏。',
        relatedProducts: ['验电笔', '断路器', '插座'],
    },
    // 灯具问题
    {
        id: 'faq-deng-buliang',
        category: 'faq',
        keyword: '灯不亮',
        question: '灯不亮怎么办？',
        answer: '灯不亮排查步骤：1.检查灯泡是否烧坏，换新灯泡；2.检查开关是否正常；3.检查该回路断路器是否跳闸；4.检查灯座是否接触不良；5.检查接线是否松动。LED灯不亮可能是驱动器故障。',
        relatedProducts: ['LED灯泡', '开关', 'LED驱动器'],
    },
    {
        id: 'faq-deng-shanshuo',
        category: 'faq',
        keyword: '灯闪烁',
        question: '灯闪烁怎么办？',
        answer: '灯闪烁原因及解决：1.灯泡接触不良——拧紧灯泡；2.电压不稳——安装稳压器；3.LED灯驱动器故障——更换驱动器；4.开关接触不良——更换开关；5.线路虚接——检查接线。零火线接反也会导致LED灯闪烁。',
        relatedProducts: ['LED灯泡', 'LED驱动器', '开关'],
    },
    // 地漏问题
    {
        id: 'faq-dilou-chouwei',
        category: 'faq',
        keyword: '地漏臭',
        question: '地漏有臭味怎么办？',
        answer: '地漏臭味解决方案：1.检查地漏是否有存水弯，没有则更换防臭地漏；2.定期往地漏倒水，保持水封；3.使用地漏防臭内芯；4.用管道除臭剂清洗。建议安装T型或深水封地漏。',
        relatedProducts: ['防臭地漏', '地漏内芯', '管道除臭剂'],
    },
    {
        id: 'faq-dilou-dusa',
        category: 'faq',
        keyword: '地漏堵了',
        question: '地漏堵了怎么办？',
        answer: '地漏堵塞解决方案：1.取出地漏面板，清理可见杂物；2.用皮搋子按压疏通；3.倒入热水+小苏打+醋；4.用疏通器深入疏通；5.严重堵塞请专业疏通。预防：安装过滤网、定期清理。',
        relatedProducts: ['皮搋子', '疏通器', '过滤网'],
    },
    // 马桶问题补充
    {
        id: 'faq-mashu-yongshui',
        category: 'faq',
        keyword: '马桶费水',
        question: '马桶费水怎么办？',
        answer: '马桶费水解决方案：1.检查水箱是否漏水（滴墨水测试）；2.调整浮球高度，降低水位；3.检查排水阀密封圈，更换；4.安装节水器；5.考虑更换节水马桶。双键马桶更省水。',
        relatedProducts: ['马桶配件', '节水器'],
    },
    // 热水器问题
    {
        id: 'faq-reshuiqi-bure',
        category: 'faq',
        keyword: '热水器不热',
        question: '热水器不热怎么办？',
        answer: '热水器不热排查：1.检查电源是否正常；2.检查温度设置是否正确；3.检查加热管是否损坏；4.检查温控器是否故障；5.检查是否水垢过多。电热水器建议每2年清洗一次内胆。',
        relatedProducts: ['加热管', '温控器', '镁棒'],
    },
    {
        id: 'faq-reshuiqi-loushui',
        category: 'faq',
        keyword: '热水器漏水',
        question: '热水器漏水怎么办？',
        answer: '热水器漏水排查：1.检查进出水管接口，拧紧或更换密封圈；2.检查安全阀是否滴水（正常现象）；3.检查内胆是否漏水（需更换热水器）；4.检查排污口是否漏水。安全阀偶尔滴水是正常的泄压。',
        relatedProducts: ['角阀', '软管', '安全阀'],
    },
    // 水槽问题
    {
        id: 'faq-shuicao-dusa',
        category: 'faq',
        keyword: '水槽堵了',
        question: '水槽堵了怎么办？',
        answer: '水槽堵塞解决方案：1.清理水槽过滤网；2.倒入热水+洗洁精；3.用皮搋子按压；4.拆下存水弯清理；5.用疏通器疏通。预防：安装食物残渣过滤网、不要倒油脂。',
        relatedProducts: ['皮搋子', '存水弯', '过滤网'],
    },
    {
        id: 'faq-shuicao-loushui',
        category: 'faq',
        keyword: '水槽漏水',
        question: '水槽漏水怎么办？',
        answer: '水槽漏水排查：1.检查水龙头接口，拧紧或更换密封圈；2.检查下水管接口，拧紧或更换密封圈；3.检查水槽边缘玻璃胶是否老化，重新打胶；4.检查存水弯是否漏水。工具：扳手、玻璃胶。',
        relatedProducts: ['玻璃胶', '密封圈', '扳手'],
    },
    // 油漆问题
    {
        id: 'faq-qiangmian-lieqian',
        category: 'faq',
        keyword: '墙面裂缝',
        question: '墙面裂缝怎么修？',
        answer: '墙面裂缝修补：1.小裂缝：用腻子填平，打磨后刷漆；2.大裂缝：用网格布+腻子修补；3.结构性裂缝：需请专业人员处理；4.预防：新墙要等干透再刷漆。工具：腻子粉、砂纸、网格布。',
        relatedProducts: ['腻子粉', '砂纸', '网格布', '乳胶漆'],
    },
    {
        id: 'faq-qiangmian-faqi',
        category: 'faq',
        keyword: '墙面起皮',
        question: '墙面起皮怎么办？',
        answer: '墙面起皮处理：1.铲除起皮部分；2.清理基层；3.涂刷界面剂；4.刮腻子找平；5.打磨后刷底漆和面漆。起皮原因：防水没做好、腻子质量差、基层潮湿。卫生间背面墙起皮要做防水。',
        relatedProducts: ['界面剂', '腻子粉', '防水涂料', '乳胶漆'],
    },
    {
        id: 'faq-qiangmian-famei',
        category: 'faq',
        keyword: '墙面发霉',
        question: '墙面发霉怎么办？',
        answer: '墙面发霉处理：1.用除霉剂清洗霉斑；2.铲除发霉部分；3.涂刷防霉底漆；4.刮腻子、刷面漆；5.解决潮湿问题（通风、除湿、做防水）。发霉原因是潮湿，必须解决根本问题。',
        relatedProducts: ['除霉剂', '防霉底漆', '防水涂料'],
    },
    // 门窗问题
    {
        id: 'faq-chuanghu-loushui',
        category: 'faq',
        keyword: '窗户漏水',
        question: '窗户漏水怎么办？',
        answer: '窗户漏水解决方案：1.检查窗框密封胶是否老化，重新打胶；2.检查排水孔是否堵塞，清理；3.检查玻璃密封条是否完好，更换；4.窗框与墙体缝隙用发泡胶填充。工具：玻璃胶、发泡胶。',
        relatedProducts: ['玻璃胶', '发泡胶', '密封条'],
    },
    {
        id: 'faq-men-guanbushang',
        category: 'faq',
        keyword: '门关不上',
        question: '门关不上怎么办？',
        answer: '门关不上解决方案：1.检查合页是否松动，拧紧螺丝；2.检查门框是否变形，调整合页位置；3.检查锁舌是否对准锁扣板，调整锁扣板位置；4.门膨胀（潮湿天气）可打磨门边。工具：螺丝刀、刨子。',
        relatedProducts: ['合页', '螺丝', '锁扣板'],
    },
    {
        id: 'faq-men-xiang',
        category: 'faq',
        keyword: '门响',
        question: '门响怎么办？',
        answer: '门响解决方案：1.在合页处注入润滑油或铅笔粉；2.检查合页是否松动，拧紧螺丝；3.检查合页是否磨损，更换合页；4.门与门框摩擦可打磨。建议定期保养合页。',
        relatedProducts: ['合页', '润滑油', '螺丝'],
    },
    // 下水道问题
    {
        id: 'faq-xiadao-chouwei',
        category: 'faq',
        keyword: '下水道臭',
        question: '下水道臭怎么办？',
        answer: '下水道臭味解决方案：1.检查所有地漏是否有水封；2.检查洗手盆存水弯是否有水；3.检查马桶法兰圈是否密封；4.用管道除臭剂清洗；5.安装防臭地漏和存水弯。臭气回流是没有水封导致的。',
        relatedProducts: ['防臭地漏', '存水弯', '法兰圈'],
    },
    // 电线问题
    {
        id: 'faq-dianxian-laohua',
        category: 'faq',
        keyword: '电线老化',
        question: '电线老化怎么办？',
        answer: '电线老化处理：1.检查电线绝缘层是否发硬、变色、龟裂；2.测量绝缘电阻是否达标；3.老化的电线必须更换；4.建议10年以上的电线全面检查更换。电线老化是火灾隐患！',
        relatedProducts: ['电线', '绝缘胶带'],
    },
    {
        id: 'faq-dianxian-guore',
        category: 'faq',
        keyword: '电线过载',
        question: '电线过载怎么办？',
        answer: '电线过载解决方案：1.减少该回路电器数量；2.更换更粗的电线；3.增加回路数量，分散负载；4.更换匹配的断路器。2.5平方电线最大承受约4400W，超过就会过载发热。',
        relatedProducts: ['电线', '断路器', '配电箱'],
    },
    // 空调问题
    {
        id: 'faq-kongtiao-dishui',
        category: 'faq',
        keyword: '空调滴水',
        question: '空调滴水怎么办？',
        answer: '空调滴水解决方案：1.检查排水管是否堵塞，用细铁丝疏通；2.检查排水管是否弯曲，调整坡度；3.检查室内机是否水平，调整挂板；4.清洗过滤网。排水管要有向下的坡度。',
        relatedProducts: ['排水管', '保温棉'],
    },
    {
        id: 'faq-kongtiao-buzhileng',
        category: 'faq',
        keyword: '空调不制冷',
        question: '空调不制冷怎么办？',
        answer: '空调不制冷排查：1.检查温度设置是否正确；2.清洗过滤网；3.检查室外机是否正常运转；4.检查是否缺氟（需加氟）；5.检查电压是否正常。如果以上都正常，可能是压缩机故障，需请专业维修。',
        relatedProducts: ['空调支架', '保温棉'],
    },
    // 洗衣机问题
    {
        id: 'faq-xiyiji-bujinshui',
        category: 'faq',
        keyword: '洗衣机不进水',
        question: '洗衣机不进水怎么办？',
        answer: '洗衣机不进水排查：1.检查水龙头是否打开；2.检查进水管是否弯折；3.检查进水阀过滤网是否堵塞；4.检查进水阀是否损坏。进水阀过滤网在水管接口处，拆下清洗即可。',
        relatedProducts: ['水龙头', '进水管', '进水阀'],
    },
    {
        id: 'faq-xiyiji-buchushui',
        category: 'faq',
        keyword: '洗衣机不出水',
        question: '洗衣机不出水怎么办？',
        answer: '洗衣机不出水排查：1.检查排水管是否放置过高（应低于60cm）；2.检查排水管是否堵塞；3.检查排水泵是否工作；4.检查排水阀是否打开。排水管不能插入地漏太深，会影响排水。',
        relatedProducts: ['排水管', '地漏'],
    },
    // 燃气问题
    {
        id: 'faq-ranqi-louqi',
        category: 'faq',
        keyword: '燃气漏气',
        question: '燃气漏气怎么办？',
        answer: '燃气漏气应急处理：1.立即关闭燃气阀；2.打开门窗通风；3.不要开关电器；4.到室外拨打燃气公司电话；5.用肥皂水检查漏点。严禁明火检漏！燃气泄漏非常危险，必须专业处理。',
        relatedProducts: ['燃气阀', '燃气报警器'],
    },
    // 其他常见问题
    {
        id: 'faq-shuiguan-jiebing',
        category: 'faq',
        keyword: '水管结冰',
        question: '水管结冰怎么预防？',
        answer: '水管防冻措施：1.包裹保温棉或电热伴热带；2.冬季保持小水流滴水；3.关闭不用的水阀，排空管道；4.安装在室外的水管要深埋或包裹；5.气温骤降时注意检查。解冻后要检查是否漏水。',
        relatedProducts: ['保温棉', '电热伴热带'],
    },
    {
        id: 'faq-shuiguan-yalichong',
        category: 'faq',
        keyword: '水锤',
        question: '水管有水锤声怎么办？',
        answer: '水锤现象解决：1.安装水锤消除器；2.检查水管固定是否牢固；3.检查水压是否过高，安装减压阀；4.关水龙头时慢关。水锤是水流突然停止产生的冲击声，长期会损坏管道。',
        relatedProducts: ['水锤消除器', '减压阀'],
    },
    {
        id: 'faq-shuiguan-yiwu',
        category: 'faq',
        keyword: '水有异味',
        question: '自来水有异味怎么办？',
        answer: '自来水异味解决：1.放水几分钟冲洗管道；2.安装前置过滤器；3.安装净水器；4.检查热水器是否需要清洗；5.联系自来水公司检查。新装修管道可能有胶水味，放水冲洗即可。',
        relatedProducts: ['前置过滤器', '净水器'],
    },
];
// ─── 辅助索引 ────────────────────────────────────────────────────────────────────
/** 按ID索引，O(1)查找 */
const KNOWLEDGE_BY_ID = new Map();
for (const entry of KNOWLEDGE_BASE) {
    KNOWLEDGE_BY_ID.set(entry.id, entry);
}
/** 按类别索引 */
const KNOWLEDGE_BY_CATEGORY = new Map();
for (const entry of KNOWLEDGE_BASE) {
    const list = KNOWLEDGE_BY_CATEGORY.get(entry.category);
    if (list) {
        list.push(entry);
    }
    else {
        KNOWLEDGE_BY_CATEGORY.set(entry.category, [entry]);
    }
}
/** 按关键词索引（支持模糊匹配） */
const KNOWLEDGE_BY_KEYWORD = new Map();
for (const entry of KNOWLEDGE_BASE) {
    // 精确关键词
    const exactList = KNOWLEDGE_BY_KEYWORD.get(entry.keyword);
    if (exactList) {
        exactList.push(entry);
    }
    else {
        KNOWLEDGE_BY_KEYWORD.set(entry.keyword, [entry]);
    }
}
// ─── 查询函数 ──────────────────────────────────────────────────────────────────
/**
 * 按ID查找知识条目
 */
export function getKnowledgeById(id) {
    return KNOWLEDGE_BY_ID.get(id);
}
/**
 * 按类别查找知识条目
 */
export function getKnowledgeByCategory(category) {
    return KNOWLEDGE_BY_CATEGORY.get(category) ?? [];
}
/**
 * 按关键词查找知识条目（精确匹配）
 */
export function getKnowledgeByKeyword(keyword) {
    return KNOWLEDGE_BY_KEYWORD.get(keyword) ?? [];
}
/**
 * 智能搜索知识条目（支持模糊匹配）
 */
export function searchKnowledge(query) {
    const results = [];
    const lowerQuery = query.toLowerCase();
    for (const entry of KNOWLEDGE_BASE) {
        // 匹配关键词、问题、答案
        if (entry.keyword.toLowerCase().includes(lowerQuery) ||
            entry.question.includes(query) ||
            entry.answer.includes(query)) {
            results.push(entry);
        }
    }
    return results;
}
/**
 * 获取知识库统计信息
 */
export function getKnowledgeStats() {
    const byCategory = {
        spec: 0,
        install: 0,
        scenario: 0,
        faq: 0,
    };
    for (const entry of KNOWLEDGE_BASE) {
        byCategory[entry.category]++;
    }
    return {
        total: KNOWLEDGE_BASE.length,
        byCategory,
    };
}
/**
 * 根据产品名称查找相关知识
 */
export function getKnowledgeByProduct(productName) {
    const results = [];
    for (const entry of KNOWLEDGE_BASE) {
        if (entry.relatedProducts.includes(productName)) {
            results.push(entry);
        }
    }
    return results;
}
/**
 * 获取规格解释
 */
export function explainSpec(spec) {
    // 尝试精确匹配
    const exact = KNOWLEDGE_BY_KEYWORD.get(spec);
    if (exact && exact.length > 0) {
        const specEntry = exact.find(e => e.category === 'spec');
        if (specEntry)
            return specEntry.answer;
    }
    // 模糊匹配
    for (const entry of KNOWLEDGE_BASE) {
        if (entry.category === 'spec' && entry.keyword.includes(spec)) {
            return entry.answer;
        }
    }
    return null;
}
/**
 * 获取安装指导
 */
export function getInstallGuide(productName) {
    // 精确匹配
    const exact = KNOWLEDGE_BY_KEYWORD.get(productName);
    if (exact && exact.length > 0) {
        const installEntry = exact.find(e => e.category === 'install');
        if (installEntry)
            return installEntry.answer;
    }
    // 模糊匹配
    for (const entry of KNOWLEDGE_BASE) {
        if (entry.category === 'install' && entry.keyword.includes(productName)) {
            return entry.answer;
        }
    }
    return null;
}
/**
 * 获取使用场景
 */
export function getUsageScenario(keyword) {
    // 精确匹配
    const exact = KNOWLEDGE_BY_KEYWORD.get(keyword);
    if (exact && exact.length > 0) {
        const scenarioEntry = exact.find(e => e.category === 'scenario');
        if (scenarioEntry)
            return scenarioEntry.answer;
    }
    // 模糊匹配
    for (const entry of KNOWLEDGE_BASE) {
        if (entry.category === 'scenario' && entry.keyword.includes(keyword)) {
            return entry.answer;
        }
    }
    return null;
}
/**
 * 获取常见问题解答
 */
export function getFAQ(question) {
    // 从问题中提取关键词
    const keywords = ['漏水', '堵', '漏电', '跳闸', '没电', '不亮', '闪烁', '臭', '裂缝', '起皮', '发霉'];
    for (const keyword of keywords) {
        if (question.includes(keyword)) {
            for (const entry of KNOWLEDGE_BASE) {
                if (entry.category === 'faq' && entry.keyword.includes(keyword)) {
                    return entry.answer;
                }
            }
        }
    }
    return null;
}
//# sourceMappingURL=knowledge-base.js.map