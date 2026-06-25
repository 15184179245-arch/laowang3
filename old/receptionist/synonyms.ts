/**
 * 五金行业同义词库
 * 覆盖：阀门类、管件类、电气类、工具类、灯具类、建材类、口语化表达
 * 支持双向映射：canonical ↔ synonym
 */

// ─── 类型定义 ──────────────────────────────────────────────────────────────────

export interface SynonymGroup {
  /** 标准名称（用于数据库查询） */
  canonical: string
  /** 同义词列表（用户可能输入的变体） */
  synonyms: string[]
  /** 所属类别 */
  category: SynonymCategory
}

export type SynonymCategory =
  | "阀门类"
  | "管件类"
  | "电气类"
  | "工具类"
  | "灯具类"
  | "建材类"
  | "卫浴类"
  | "五金配件类"
  | "口语化"

// ─── 同义词组数据 ──────────────────────────────────────────────────────────────

export const SYNONYM_GROUPS: readonly SynonymGroup[] = [
  // ═══════════════════════════════════════════════════════════════════════════════
  // 阀门类（35组）
  // ═══════════════════════════════════════════════════════════════════════════════

  { canonical: "球阀", synonyms: ["球形阀", "球心阀", "法兰球阀", "丝口球阀", "铜球阀", "不锈钢球阀", "ppr球阀"], category: "阀门类" },
  { canonical: "角阀", synonyms: ["三角阀", "角形阀", "八字阀", "截止角阀", "快开角阀", "铜角阀"], category: "阀门类" },
  { canonical: "止回阀", synonyms: ["逆止阀", "单向阀", "回流阀", "防回流阀", "止逆阀"], category: "阀门类" },
  { canonical: "减压阀", synonyms: ["调压阀", "稳压阀", "压力调节阀", "气体减压阀", "水减压阀"], category: "阀门类" },
  { canonical: "安全阀", synonyms: ["泄压阀", "溢流阀", "安全泄压阀", "弹簧安全阀"], category: "阀门类" },
  { canonical: "闸阀", synonyms: ["闸板阀", "闸门阀", "明杆闸阀", "暗杆闸阀"], category: "阀门类" },
  { canonical: "蝶阀", synonyms: ["蝴蝶阀", "对夹蝶阀", "法兰蝶阀", "手动蝶阀"], category: "阀门类" },
  { canonical: "截止阀", synonyms: ["截门", "截止阀", "节流阀", "J41截止阀"], category: "阀门类" },
  { canonical: "电磁阀", synonyms: ["电磁控制阀", "电动阀", "脉冲电磁阀", "常开电磁阀", "常闭电磁阀"], category: "阀门类" },
  { canonical: "疏水阀", synonyms: ["疏水器", "排水阀", "蒸汽疏水阀", "浮球式疏水阀"], category: "阀门类" },
  { canonical: "排污阀", synonyms: ["排泥阀", "放水阀", "排水阀", "泄水阀"], category: "阀门类" },
  { canonical: "调节阀", synonyms: ["控制阀", "流量调节阀", "温度调节阀", "电动调节阀"], category: "阀门类" },
  { canonical: "针阀", synonyms: ["针形阀", "微量调节阀", "精密针阀"], category: "阀门类" },
  { canonical: "隔膜阀", synonyms: ["膜片阀", "衬胶隔膜阀"], category: "阀门类" },
  { canonical: "旋塞阀", synonyms: ["考克", "旋塞", "旋塞阀", "润滑旋塞阀"], category: "阀门类" },
  { canonical: "底阀", synonyms: ["底阀", "井底阀", "水泵底阀", "滤网底阀"], category: "阀门类" },
  { canonical: "浮球阀", synonyms: ["浮球", "浮球开关阀", "水箱浮球阀", "液压浮球阀"], category: "阀门类" },
  { canonical: "排气阀", synonyms: ["自动排气阀", "放气阀", "暖气排气阀", "快速排气阀"], category: "阀门类" },
  { canonical: "平衡阀", synonyms: ["流量平衡阀", "静态平衡阀", "动态平衡阀"], category: "阀门类" },
  { canonical: "Y型过滤器", synonyms: ["Y型过滤阀", "管道过滤器", "Y型除污器"], category: "阀门类" },
  { canonical: "铜阀门", synonyms: ["铜阀", "全铜阀门", "黄铜阀门"], category: "阀门类" },
  { canonical: "不锈钢阀门", synonyms: ["不锈阀", "304不锈钢阀", "316不锈钢阀"], category: "阀门类" },
  { canonical: "PPR阀门", synonyms: ["PPR阀", "ppr球阀", "PPR截止阀"], category: "阀门类" },
  { canonical: "PVC阀门", synonyms: ["PVC阀", "塑料阀", "PVC蝶阀"], category: "阀门类" },
  { canonical: "阀门手轮", synonyms: ["手轮", "阀门手柄", "阀轮"], category: "阀门类" },
  { canonical: "阀门配件", synonyms: ["阀体", "阀芯", "阀杆", "阀盖"], category: "阀门类" },
  { canonical: "温控阀", synonyms: ["恒温阀", "温度控制阀", "散热器温控阀"], category: "阀门类" },
  { canonical: "比例阀", synonyms: ["比例控制阀", "电液比例阀"], category: "阀门类" },
  { canonical: "换向阀", synonyms: ["方向阀", "换向阀", "电磁换向阀"], category: "阀门类" },
  { canonical: "节流阀", synonyms: ["节流阀", "流量控制阀", "可调节流阀"], category: "阀门类" },
  { canonical: "膨胀阀", synonyms: ["热力膨胀阀", "电子膨胀阀"], category: "阀门类" },
  { canonical: "进水阀", synonyms: ["进水阀", "水箱进水阀", "马桶进水阀"], category: "阀门类" },
  { canonical: "水龙头阀芯", synonyms: ["阀芯", "陶瓷阀芯", "龙头阀芯"], category: "阀门类" },
  { canonical: "燃气阀", synonyms: ["煤气阀", "天然气阀", "燃气球阀", "燃气电磁阀"], category: "阀门类" },
  { canonical: "液压阀", synonyms: ["液压控制阀", "液压溢流阀", "液压单向阀"], category: "阀门类" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 管件类（35组）
  // ═══════════════════════════════════════════════════════════════════════════════

  { canonical: "PVC管", synonyms: ["PVC排水管", "PVC给水管", "PVC线管", "塑料管", "pvc管材"], category: "管件类" },
  { canonical: "PPR管", synonyms: ["PPR给水管", "PPR热水管", "PPR冷水管", "ppr管材", "热熔管"], category: "管件类" },
  { canonical: "镀锌管", synonyms: ["镀锌钢管", "白铁管", "镀锌水管", "热镀锌管"], category: "管件类" },
  { canonical: "不锈钢管", synonyms: ["不锈钢水管", "304不锈钢管", "316不锈钢管", "薄壁不锈钢管"], category: "管件类" },
  { canonical: "波纹管", synonyms: ["波纹软管", "PE波纹管", "PP波纹管", "双壁波纹管"], category: "管件类" },
  { canonical: "铝塑管", synonyms: ["铝塑复合管", "铝塑管材", "铝塑热水管"], category: "管件类" },
  { canonical: "PE管", synonyms: ["PE给水管", "PE燃气管", "pe管材", "聚乙烯管"], category: "管件类" },
  { canonical: "铜管", synonyms: ["紫铜管", "铜水管", "空调铜管", "制冷铜管"], category: "管件类" },
  { canonical: "弯头", synonyms: ["90度弯头", "45度弯头", "PVC弯头", "PPR弯头", "不锈钢弯头"], category: "管件类" },
  { canonical: "三通", synonyms: ["三通接头", "PVC三通", "PPR三通", "等径三通", "异径三通"], category: "管件类" },
  { canonical: "直接", synonyms: ["直接头", "管接头", "PVC直接", "PPR直接", "套管"], category: "管件类" },
  { canonical: "大小头", synonyms: ["变径", "异径接头", "变径接头", "异径管"], category: "管件类" },
  { canonical: "管箍", synonyms: ["卡箍", "管卡", "管夹", "不锈钢管箍"], category: "管件类" },
  { canonical: "法兰", synonyms: ["法兰盘", "法兰片", "法兰接头", "平焊法兰", "对焊法兰"], category: "管件类" },
  { canonical: "丝堵", synonyms: ["管堵", "丝头堵", "封头", "管帽", "不锈钢丝堵"], category: "管件类" },
  { canonical: "活接", synonyms: ["活接头", "由任", "油任", "活接头"], category: "管件类" },
  { canonical: "补芯", synonyms: ["内外丝", "变径补芯", "管子补芯"], category: "管件类" },
  { canonical: "管件", synonyms: ["管接头", "管材配件", "水管配件", "管道配件"], category: "管件类" },
  { canonical: "水龙头", synonyms: ["龙头", "水嘴", "水阀", "菜盆龙头", "面盆龙头", "冷热水龙头"], category: "管件类" },
  { canonical: "花洒", synonyms: ["花洒头", "淋浴花洒", "手持花洒", "顶喷花洒", "淋浴头"], category: "管件类" },
  { canonical: "地漏", synonyms: ["地漏芯", "防臭地漏", "T型地漏", "深水封地漏"], category: "管件类" },
  { canonical: "下水管", synonyms: ["下水道管", "排水管", "下水配件", "洗手池下水"], category: "管件类" },
  { canonical: "存水弯", synonyms: ["S弯", "P弯", "U型弯", "下水弯管"], category: "管件类" },
  { canonical: "软管", synonyms: ["不锈钢软管", "编织软管", "进水软管", "热水器软管"], category: "管件类" },
  { canonical: "伸缩节", synonyms: ["伸缩器", "补偿器", "管道伸缩节", "波纹补偿器"], category: "管件类" },
  { canonical: "管卡", synonyms: ["管夹", "管码", "水管卡", "管子固定卡"], category: "管件类" },
  { canonical: "生料带", synonyms: ["生胶带", "水胶带", "密封带", "PTFE带"], category: "管件类" },
  { canonical: "玻璃胶", synonyms: ["硅酮胶", "密封胶", "玻璃密封胶", "酸性玻璃胶"], category: "管件类" },
  { canonical: "PPR管件", synonyms: ["ppr接头", "PPR弯头", "PPR三通", "热熔管件"], category: "管件类" },
  { canonical: "PVC管件", synonyms: ["pvc接头", "PVC胶水接头", "排水管件"], category: "管件类" },
  { canonical: "穿线管", synonyms: ["线管", "电工套管", "PVC穿线管", "KBG管"], category: "管件类" },
  { canonical: "保温管", synonyms: ["保温套管", "管道保温", "橡塑保温管"], category: "管件类" },
  { canonical: "淋浴软管", synonyms: ["花洒软管", "淋浴管", "不锈钢淋浴管"], category: "管件类" },
  { canonical: "洗衣机水嘴", synonyms: ["洗衣机龙头", "洗衣机阀", "洗衣机接头"], category: "管件类" },
  { canonical: "水箱", synonyms: ["马桶水箱", "蹲便水箱", "水箱配件"], category: "管件类" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 电气类（35组）
  // ═══════════════════════════════════════════════════════════════════════════════

  { canonical: "空气开关", synonyms: ["空开", "空气断路器", "微型断路器", "小型断路器"], category: "电气类" },
  { canonical: "漏电保护器", synonyms: ["漏保", "漏电开关", "漏电断路器", "漏电保护开关"], category: "电气类" },
  { canonical: "断路器", synonyms: ["空气开关", "塑壳断路器", "万能式断路器"], category: "电气类" },
  { canonical: "倒顺开关", synonyms: ["正反转开关", "换向开关", "倒顺转换开关"], category: "电气类" },
  { canonical: "行程开关", synonyms: ["限位开关", "位置开关", "微动开关"], category: "电气类" },
  { canonical: "接触器", synonyms: ["交流接触器", "直流接触器", "真空接触器"], category: "电气类" },
  { canonical: "继电器", synonyms: ["中间继电器", "时间继电器", "热继电器", "小型继电器"], category: "电气类" },
  { canonical: "按钮开关", synonyms: ["按钮", "启动按钮", "停止按钮", "急停按钮"], category: "电气类" },
  { canonical: "旋钮开关", synonyms: ["旋钮", "选择开关", "转换开关"], category: "电气类" },
  { canonical: "光电开关", synonyms: ["光电传感器", "光幕", "对射光电"], category: "电气类" },
  { canonical: "脚踏开关", synonyms: ["脚踏", "脚踏开关", "脚踏控制器"], category: "电气类" },
  { canonical: "时控开关", synonyms: ["定时开关", "时间控制器", "定时器"], category: "电气类" },
  { canonical: "开关电源", synonyms: ["电源", "AC/DC电源", "直流电源", "稳压电源"], category: "电气类" },
  { canonical: "配电箱", synonyms: ["配电柜", "配电箱体", "强电箱", "弱电箱"], category: "电气类" },
  { canonical: "熔断器", synonyms: ["保险丝", "熔芯", "熔断器底座"], category: "电气类" },
  { canonical: "电流互感器", synonyms: ["互感器", "CT", "电流互感器"], category: "电气类" },
  { canonical: "指示灯", synonyms: ["信号灯", "报警灯", "LED指示灯"], category: "电气类" },
  { canonical: "电表", synonyms: ["电能表", "电度表", "单项电表", "三项电表", "三相电表"], category: "电气类" },
  { canonical: "变压器", synonyms: ["电源变压器", "控制变压器", "隔离变压器"], category: "电气类" },
  { canonical: "电线", synonyms: ["电缆线", "护套线", "铜芯线", "铝芯线", "BVR线"], category: "电气类" },
  { canonical: "电缆", synonyms: ["电力电缆", "控制电缆", "通讯电缆"], category: "电气类" },
  { canonical: "插座", synonyms: ["电源插座", "五孔插座", "16A插座", "工业插座"], category: "电气类" },
  { canonical: "插排", synonyms: ["排插", "插线板", "接线板", "拖线板", "多功能插排"], category: "电气类" },
  { canonical: "插头", synonyms: ["电源插头", "三插头", "两插头", "工业插头"], category: "电气类" },
  { canonical: "转换插头", synonyms: ["转换器", "三转二", "插头转换器"], category: "电气类" },
  { canonical: "接线端子", synonyms: ["端子", "接线座", "接线排", "端子排"], category: "电气类" },
  { canonical: "电缆接头", synonyms: ["电缆头", "电缆终端头", "防水接头", "电缆防水接头"], category: "电气类" },
  { canonical: "线槽", synonyms: ["走线槽", "电缆槽", "PVC线槽", "铝合金线槽"], category: "电气类" },
  { canonical: "桥架", synonyms: ["电缆桥架", "槽式桥架", "托盘式桥架"], category: "电气类" },
  { canonical: "按钮盒", synonyms: ["控制盒", "按钮站", "按钮箱"], category: "电气类" },
  { canonical: "热继电器", synonyms: ["热过载继电器", "过载保护器", "热保护器"], category: "电气类" },
  { canonical: "稳压器", synonyms: ["稳压电源", "交流稳压器", "电力稳压器"], category: "电气类" },
  { canonical: "整流器", synonyms: ["整流模块", "可控硅整流器"], category: "电气类" },
  { canonical: "电阻丝", synonyms: ["电热丝", "发热丝", "加热丝"], category: "电气类" },
  { canonical: "电容", synonyms: ["电容器", "补偿电容", "启动电容", "CBB电容"], category: "电气类" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 工具类（35组）
  // ═══════════════════════════════════════════════════════════════════════════════

  { canonical: "扳手", synonyms: ["活动扳手", "开口扳手", "梅花扳手", "套筒扳手", "扭力扳手"], category: "工具类" },
  { canonical: "螺丝刀", synonyms: ["起子", "改锥", "一字螺丝刀", "十字螺丝刀", "电动螺丝刀"], category: "工具类" },
  { canonical: "钳子", synonyms: ["尖嘴钳", "钢丝钳", "斜口钳", "剥线钳", "水泵钳"], category: "工具类" },
  { canonical: "电钻", synonyms: ["手电钻", "冲击钻", "充电钻", "电锤"], category: "工具类" },
  { canonical: "切割机", synonyms: ["角磨机", "砂轮切割机", "型材切割机", "无齿锯"], category: "工具类" },
  { canonical: "电焊机", synonyms: ["焊机", "电弧焊机", "二保焊机", "氩弧焊机"], category: "工具类" },
  { canonical: "锤子", synonyms: ["铁锤", "羊角锤", "橡胶锤", "大锤", "八角锤"], category: "工具类" },
  { canonical: "锯子", synonyms: ["手锯", "钢锯", "木工锯", "曲线锯"], category: "工具类" },
  { canonical: "卷尺", synonyms: ["钢卷尺", "皮尺", "测量尺", "鲁班尺"], category: "工具类" },
  { canonical: "水平尺", synonyms: ["水平仪", "水准仪", "水平管"], category: "工具类" },
  { canonical: "热熔器", synonyms: ["热熔机", "PPR热熔器", "热熔焊机", "塑料焊枪"], category: "工具类" },
  { canonical: "管钳", synonyms: ["管子钳", "链钳", "水管钳"], category: "工具类" },
  { canonical: "套丝机", synonyms: ["套丝机", "切管套丝机", "电动套丝机"], category: "工具类" },
  { canonical: "切管器", synonyms: ["管子割刀", "PVC管剪", "铜管割刀"], category: "工具类" },
  { canonical: "万用表", synonyms: ["万能表", "数字万用表", "指针万用表"], category: "工具类" },
  { canonical: "试电笔", synonyms: ["电笔", "测电笔", "感应电笔", "氖泡电笔"], category: "工具类" },
  { canonical: "绝缘胶带", synonyms: ["电工胶带", "PVC胶带", "高压自粘带"], category: "工具类" },
  { canonical: "砂纸", synonyms: ["砂布", "水磨砂纸", "干磨砂纸", "砂纸片"], category: "工具类" },
  { canonical: "刷子", synonyms: ["油漆刷", "排刷", "毛刷", "钢丝刷"], category: "工具类" },
  { canonical: "滚筒", synonyms: ["油漆滚筒", "滚筒刷", "短毛滚筒", "长毛滚筒"], category: "工具类" },
  { canonical: "喷枪", synonyms: ["油漆喷枪", "喷漆枪", "气动喷枪"], category: "工具类" },
  { canonical: "气泵", synonyms: ["空气压缩机", "气泵", "空压机"], category: "工具类" },
  { canonical: "切割片", synonyms: ["砂轮片", "切割砂轮", "角磨机切割片"], category: "工具类" },
  { canonical: "钻头", synonyms: ["麻花钻头", "冲击钻头", "木工钻头", "合金钻头"], category: "工具类" },
  { canonical: "开孔器", synonyms: ["开孔钻", "开孔器头", "合金开孔器"], category: "工具类" },
  { canonical: "梯子", synonyms: ["人字梯", "伸缩梯", "铝合金梯", "竹梯"], category: "工具类" },
  { canonical: "工具箱", synonyms: ["工具包", "工具柜", "工具车"], category: "工具类" },
  { canonical: "手动工具", synonyms: ["手工具", "手工工具", "五金工具"], category: "工具类" },
  { canonical: "电动工具", synonyms: ["电工具", "电动五金工具"], category: "工具类" },
  { canonical: "气动工具", synonyms: ["风动工具", "气工具", "风批"], category: "工具类" },
  { canonical: "量具", synonyms: ["测量工具", "卡尺", "千分尺", "游标卡尺"], category: "工具类" },
  { canonical: "焊条", synonyms: ["电焊条", "焊丝", "氩弧焊丝", "不锈钢焊条"], category: "工具类" },
  { canonical: "焊锡", synonyms: ["焊锡丝", "焊锡条", "松香焊锡"], category: "工具类" },
  { canonical: "AB胶", synonyms: ["AB胶水", "环氧树脂胶", "双组份胶"], category: "工具类" },
  { canonical: "万能胶", synonyms: ["瞬间胶", "502胶", "氰基丙烯酸酯胶"], category: "工具类" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 灯具类（35组）
  // ═══════════════════════════════════════════════════════════════════════════════

  { canonical: "吸顶灯", synonyms: ["吸顶", "LED吸顶灯", "卧室吸顶灯", "客厅吸顶灯"], category: "灯具类" },
  { canonical: "LED灯泡", synonyms: ["LED球泡", "LED球泡灯", "节能灯泡", "LED灯珠"], category: "灯具类" },
  { canonical: "灯管", synonyms: ["日光灯管", "LED灯管", "T8灯管", "T5灯管", "一体化灯管"], category: "灯具类" },
  { canonical: "筒灯", synonyms: ["LED筒灯", "嵌入式筒灯", "防雾筒灯", "天花筒灯"], category: "灯具类" },
  { canonical: "射灯", synonyms: ["LED射灯", "轨道射灯", "COB射灯", "导轨射灯"], category: "灯具类" },
  { canonical: "投光灯", synonyms: ["LED投光灯", "泛光灯", "户外投光灯", "太阳能投光灯"], category: "灯具类" },
  { canonical: "灯带", synonyms: ["LED灯带", "灯条", "软灯带", "硬灯条", "彩光灯带"], category: "灯具类" },
  { canonical: "平板灯", synonyms: ["LED面板灯", "集成吊顶灯", "厨卫平板灯"], category: "灯具类" },
  { canonical: "吊灯", synonyms: ["吊装灯", "餐厅吊灯", "客厅吊灯", "水晶吊灯"], category: "灯具类" },
  { canonical: "壁灯", synonyms: ["墙壁灯", "LED壁灯", "户外壁灯"], category: "灯具类" },
  { canonical: "台灯", synonyms: ["台灯", "LED台灯", "护眼台灯", "学习台灯"], category: "灯具类" },
  { canonical: "落地灯", synonyms: ["立灯", "落地式灯", "LED落地灯"], category: "灯具类" },
  { canonical: "浴霸", synonyms: ["浴霸灯", "风暖浴霸", "灯暖浴霸", "集成吊顶浴霸"], category: "灯具类" },
  { canonical: "应急灯", synonyms: ["消防应急灯", "停电应急灯", "LED应急灯"], category: "灯具类" },
  { canonical: "路灯", synonyms: ["LED路灯", "太阳能路灯", "庭院灯"], category: "灯具类" },
  { canonical: "灯头", synonyms: ["灯座", "E27灯头", "E14灯头", "灯口", "螺口灯头"], category: "灯具类" },
  { canonical: "灯泡", synonyms: ["白炽灯泡", "LED灯泡", "节能灯", "钨丝灯泡"], category: "灯具类" },
  { canonical: "碘钨灯", synonyms: ["碘钨灯管", "卤素灯", "卤钨灯"], category: "灯具类" },
  { canonical: "工矿灯", synonyms: ["LED工矿灯", "厂房灯", "高棚灯"], category: "灯具类" },
  { canonical: "防爆灯", synonyms: ["LED防爆灯", "隔爆灯", "防爆照明灯"], category: "灯具类" },
  { canonical: "防水灯", synonyms: ["防潮灯", "防水防尘灯", "IP65灯"], category: "灯具类" },
  { canonical: "人体感应灯", synonyms: ["感应灯", "雷达感应灯", "红外感应灯", "声控灯"], category: "灯具类" },
  { canonical: "太阳能灯", synonyms: ["太阳能庭院灯", "太阳能草坪灯", "太阳能壁灯"], category: "灯具类" },
  { canonical: "手电", synonyms: ["手电筒", "强光手电", "LED手电", "充电手电"], category: "灯具类" },
  { canonical: "头灯", synonyms: ["LED头灯", "强光头灯", "充电头灯"], category: "灯具类" },
  { canonical: "马灯", synonyms: ["应急马灯", "露营灯", "LED马灯"], category: "灯具类" },
  { canonical: "灯箱", synonyms: ["广告灯箱", "超薄灯箱", "LED灯箱"], category: "灯具类" },
  { canonical: "镇流器", synonyms: ["电子镇流器", "电感镇流器", "日光灯镇流器"], category: "灯具类" },
  { canonical: "灯脚", synonyms: ["灯座脚", "灯管脚", "日光灯脚"], category: "灯具类" },
  { canonical: "驱动电源", synonyms: ["LED驱动", "灯驱动", "恒流驱动", "LED电源"], category: "灯具类" },
  { canonical: "灯串", synonyms: ["彩灯串", "LED灯串", "节日灯串", "装饰灯串"], category: "灯具类" },
  { canonical: "灭蚊灯", synonyms: ["紫外线灭蚊灯", "电子灭蚊灯", "光触媒灭蚊灯"], category: "灯具类" },
  { canonical: "充电灯泡", synonyms: ["应急灯泡", "停电宝", "充电LED灯泡"], category: "灯具类" },
  { canonical: "线条灯", synonyms: ["线条灯卡槽", "铝槽灯", "线性灯"], category: "灯具类" },
  { canonical: "模组", synonyms: ["LED模组", "亚明模组", "亮嘉模组", "户外模组"], category: "灯具类" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 建材类（35组）
  // ═══════════════════════════════════════════════════════════════════════════════

  { canonical: "膨胀螺丝", synonyms: ["膨胀螺栓", "膨胀管", "化学锚栓", "拉爆螺丝"], category: "建材类" },
  { canonical: "自攻螺丝", synonyms: ["自攻钉", "自钻螺丝", "自钻自攻钉", "干壁钉"], category: "建材类" },
  { canonical: "螺丝", synonyms: ["螺钉", "螺栓", "机螺丝", "内六角螺丝", "外六角螺丝"], category: "建材类" },
  { canonical: "螺母", synonyms: ["螺帽", "六角螺母", "锁紧螺母", "防松螺母"], category: "建材类" },
  { canonical: "垫圈", synonyms: ["垫片", "弹垫", "平垫", "弹簧垫圈"], category: "建材类" },
  { canonical: "铆钉", synonyms: ["抽芯铆钉", "拉铆钉", "击芯铆钉", "铝铆钉"], category: "建材类" },
  { canonical: "铁丝", synonyms: ["钢丝", "扎丝", "绑丝", "镀锌铁丝"], category: "建材类" },
  { canonical: "钢钉", synonyms: ["水泥钉", "射钉", "地板钉", "排钉"], category: "建材类" },
  { canonical: "门锁", synonyms: ["门锁芯", "球形锁", "执手锁", "防盗门锁", "智能锁"], category: "建材类" },
  { canonical: "合页", synonyms: ["铰链", "门合页", "不锈钢合页", "轴承合页"], category: "建材类" },
  { canonical: "门吸", synonyms: ["门碰", "地吸", "墙吸", "门挡"], category: "建材类" },
  { canonical: "拉手", synonyms: ["门拉手", "柜门拉手", "抽屉拉手", "不锈钢拉手"], category: "建材类" },
  { canonical: "锁具", synonyms: ["锁", "挂锁", "密码锁", "链锁", "U型锁"], category: "建材类" },
  { canonical: "油漆", synonyms: ["涂料", "乳胶漆", "墙面漆", "木器漆", "防锈漆"], category: "建材类" },
  { canonical: "腻子粉", synonyms: ["腻子", "墙面腻子", "耐水腻子", "内墙腻子"], category: "建材类" },
  { canonical: "水泥", synonyms: ["硅酸盐水泥", "普通水泥", "快干水泥", "白水泥"], category: "建材类" },
  { canonical: "沙子", synonyms: ["河沙", "海沙", "中沙", "细沙"], category: "建材类" },
  { canonical: "砖", synonyms: ["红砖", "空心砖", "水泥砖", "透水砖"], category: "建材类" },
  { canonical: "瓷砖", synonyms: ["地砖", "墙砖", "抛光砖", "仿古砖", "玻化砖"], category: "建材类" },
  { canonical: "地板", synonyms: ["木地板", "瓷砖地板", "强化地板", "复合地板"], category: "建材类" },
  { canonical: "石膏板", synonyms: ["纸面石膏板", "吊顶石膏板", "防水石膏板"], category: "建材类" },
  { canonical: "铝扣板", synonyms: ["扣板", "集成吊顶扣板", "铝天花"], category: "建材类" },
  { canonical: "龙骨", synonyms: ["轻钢龙骨", "木龙骨", "吊顶龙骨", "隔墙龙骨"], category: "建材类" },
  { canonical: "角铁", synonyms: ["角钢", "L型钢", "等边角钢", "不等边角钢"], category: "建材类" },
  { canonical: "不锈钢丝", synonyms: ["不锈钢线", "304不锈钢丝", "不锈钢扎带"], category: "建材类" },
  { canonical: "防水涂料", synonyms: ["防水材料", "防水卷材", "防水胶", "JS防水涂料"], category: "建材类" },
  { canonical: "密封条", synonyms: ["门封条", "窗户密封条", "橡胶密封条", "自粘密封条"], category: "建材类" },
  { canonical: "滑轮", synonyms: ["门窗滑轮", "推拉门滑轮", "窗帘滑轮"], category: "建材类" },
  { canonical: "锁芯", synonyms: ["门锁芯", "防盗锁芯", "超B级锁芯", "C级锁芯"], category: "建材类" },
  { canonical: "铰链", synonyms: ["合页", "门铰链", "柜铰链", "阻尼铰链"], category: "建材类" },
  { canonical: "木螺丝", synonyms: ["木螺钉", "木工螺丝", "纤维板螺钉"], category: "建材类" },
  { canonical: "吊筋", synonyms: ["吊顶丝杆", "丝杆", "膨胀吊筋"], category: "建材类" },
  { canonical: "PPR管卡", synonyms: ["管卡", "管码", "PPR管码", "水管卡子"], category: "建材类" },
  { canonical: "铁丝网", synonyms: ["钢丝网", "铁网", "焊接钢丝网"], category: "建材类" },
  { canonical: "发泡胶", synonyms: ["聚氨酯发泡胶", "泡沫填缝剂", "发泡剂"], category: "建材类" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 卫浴类（30组）
  // ═══════════════════════════════════════════════════════════════════════════════

  { canonical: "马桶", synonyms: ["坐便器", "抽水马桶", "虹吸马桶", "直冲马桶", "智能马桶"], category: "卫浴类" },
  { canonical: "蹲便器", synonyms: ["蹲坑", "蹲式马桶", "蹲便池"], category: "卫浴类" },
  { canonical: "小便斗", synonyms: ["小便器", "挂墙小便斗", "落地小便斗"], category: "卫浴类" },
  { canonical: "洗手盆", synonyms: ["面盆", "洗脸盆", "台盆", "洗面器", "陶瓷面盆"], category: "卫浴类" },
  { canonical: "浴室柜", synonyms: ["卫浴柜", "洗脸柜", "洗手台柜", "PVC浴室柜"], category: "卫浴类" },
  { canonical: "淋浴房", synonyms: ["淋浴隔断", "玻璃淋浴房", "整体淋浴房", "简易淋浴房"], category: "卫浴类" },
  { canonical: "浴缸", synonyms: ["浴盆", "泡澡桶", "亚克力浴缸", "铸铁浴缸"], category: "卫浴类" },
  { canonical: "毛巾架", synonyms: ["毛巾杆", "浴巾架", "卫浴挂件", "毛巾环"], category: "卫浴类" },
  { canonical: "置物架", synonyms: ["卫浴架", "三角架", "浴室置物架", "太空铝置物架"], category: "卫浴类" },
  { canonical: "角篮", synonyms: ["转角架", "三角篮", "浴室角篮", "不锈钢角篮"], category: "卫浴类" },
  { canonical: "马桶盖", synonyms: ["坐便盖", "马桶坐垫", "缓降马桶盖", "智能马桶盖"], category: "卫浴类" },
  { canonical: "法兰圈", synonyms: ["马桶密封圈", "坐便器密封圈", "法兰密封圈"], category: "卫浴类" },
  { canonical: "进水阀", synonyms: ["马桶进水阀", "水箱进水阀", "浮球进水阀"], category: "卫浴类" },
  { canonical: "排水阀", synonyms: ["马桶排水阀", "水箱排水阀", "按钮排水阀"], category: "卫浴类" },
  { canonical: "下水器", synonyms: ["面盆下水", "台盆下水", "翻板下水", "弹跳下水"], category: "卫浴类" },
  { canonical: "皂液器", synonyms: ["洗手液器", "按压皂液器", "壁挂皂液器"], category: "卫浴类" },
  { canonical: "镜子", synonyms: ["卫浴镜", "浴室镜", "防雾镜", "LED智能镜"], category: "卫浴类" },
  { canonical: "水箱配件", synonyms: ["马桶配件", "水箱内胆", "进水排水组件"], category: "卫浴类" },
  { canonical: "挡水条", synonyms: ["淋浴挡水条", "防水条", "PVC挡水条", "大理石挡水条"], category: "卫浴类" },
  { canonical: "花洒支架", synonyms: ["花洒座", "花洒固定座", "升降杆花洒", "滑座"], category: "卫浴类" },
  { canonical: "皂碟", synonyms: ["肥皂盒", "香皂架", "壁挂皂碟", "吸盘皂碟"], category: "卫浴类" },
  { canonical: "纸巾架", synonyms: ["纸巾盒", "卷纸架", "厕纸架", "壁挂纸巾架"], category: "卫浴类" },
  { canonical: "挂衣钩", synonyms: ["挂钩", "浴室挂钩", "门后挂钩", "免打孔挂钩"], category: "卫浴类" },
  { canonical: "浴帘", synonyms: ["浴帘杆", "浴帘架", "防水浴帘", "浴帘挂钩"], category: "卫浴类" },
  { canonical: "排气扇", synonyms: ["换气扇", "排风扇", "卫生间排气扇", "百叶排气扇"], category: "卫浴类" },
  { canonical: "烘干架", synonyms: ["电热毛巾架", "毛巾烘干架", "卫浴烘干架"], category: "卫浴类" },
  { canonical: "妇洗器", synonyms: ["妇洗盆", "净身盆", "智能妇洗器"], category: "卫浴类" },
  { canonical: "小便器感应器", synonyms: ["感应冲水器", "小便斗感应器", "自动冲水器"], category: "卫浴类" },
  { canonical: "蹲便冲水阀", synonyms: ["蹲便器冲水阀", "脚踏冲水阀", "延时冲水阀"], category: "卫浴类" },
  { canonical: "地漏盖", synonyms: ["地漏面板", "地漏盖板", "不锈钢地漏盖", "铜地漏盖"], category: "卫浴类" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 五金配件类（35组）
  // ═══════════════════════════════════════════════════════════════════════════════

  { canonical: "挂锁", synonyms: ["铁锁", "铜挂锁", "密码挂锁", "大锁头"], category: "五金配件类" },
  { canonical: "抽屉锁", synonyms: ["柜锁", "家具锁", "连锁"], category: "五金配件类" },
  { canonical: "闭门器", synonyms: ["门闭门器", "液压闭门器", "自动关门器"], category: "五金配件类" },
  { canonical: "猫眼", synonyms: ["门镜", "防盗猫眼", "电子猫眼", "可视门铃"], category: "五金配件类" },
  { canonical: "门牌", synonyms: ["门牌号", "房号牌", "不锈钢门牌"], category: "五金配件类" },
  { canonical: "滑轨", synonyms: ["抽屉滑轨", "导轨", "三节滑轨", "阻尼滑轨"], category: "五金配件类" },
  { canonical: "气撑", synonyms: ["气弹簧", "橱柜气撑", "上翻门气撑", "随意停"], category: "五金配件类" },
  { canonical: "把手", synonyms: ["柜门把手", "拉手", "隐形把手", "嵌入式把手"], category: "五金配件类" },
  { canonical: "角码", synonyms: ["L型角码", "直角码", "三角码", "加固角码"], category: "五金配件类" },
  { canonical: "层板托", synonyms: ["隔板托", "层板钉", "搁板托"], category: "五金配件类" },
  { canonical: "挂钩", synonyms: ["S钩", "J型钩", "免打孔挂钩", "强力挂钩"], category: "五金配件类" },
  { canonical: "扎带", synonyms: ["尼龙扎带", "线束扎带", "不锈钢扎带", "扎丝"], category: "五金配件类" },
  { canonical: "喉箍", synonyms: ["卡箍", "管卡箍", "蜗轮蜗杆卡箍", "弹簧卡箍"], category: "五金配件类" },
  { canonical: "焊条", synonyms: ["电焊条", "J422焊条", "不锈钢焊条", "铸铁焊条"], category: "五金配件类" },
  { canonical: "焊锡丝", synonyms: ["焊锡", "含锡焊丝", "松香焊锡丝", "无铅焊锡"], category: "五金配件类" },
  { canonical: "轴承", synonyms: ["滚动轴承", "深沟球轴承", "滚珠轴承"], category: "五金配件类" },
  { canonical: "弹簧", synonyms: ["压缩弹簧", "拉伸弹簧", "扭簧", "碟形弹簧"], category: "五金配件类" },
  { canonical: "链轮", synonyms: ["链条", "传动链", "滚子链"], category: "五金配件类" },
  { canonical: "皮带", synonyms: ["传动皮带", "三角带", "同步带", "V型带"], category: "五金配件类" },
  { canonical: "万向轮", synonyms: ["脚轮", "轮子", "工业脚轮", "刹车脚轮"], category: "五金配件类" },
  { canonical: "地弹簧", synonyms: ["地龙", "地龙弹簧", "玻璃门地弹簧"], category: "五金配件类" },
  { canonical: "门夹", synonyms: ["玻璃门夹", "曲夹", "直夹", "顶夹"], category: "五金配件类" },
  { canonical: "把手锁", synonyms: ["门把手锁", "通道锁", "管井锁"], category: "五金配件类" },
  { canonical: "合页铰链", synonyms: ["阻尼铰链", "缓冲铰链", "液压铰链"], category: "五金配件类" },
  { canonical: "支撑杆", synonyms: ["撑杆", "上翻门支撑", "气动支撑杆"], category: "五金配件类" },
  { canonical: "锁扣", synonyms: ["箱扣", "搭扣", "蝴蝶锁扣", "平面锁扣"], category: "五金配件类" },
  { canonical: "磁吸", synonyms: ["磁碰", "门磁吸", "柜门磁吸", "强磁吸"], category: "五金配件类" },
  { canonical: "护角", synonyms: ["防撞角", "墙角护角", "家具护角", "金属护角"], category: "五金配件类" },
  { canonical: "紧线器", synonyms: ["棘轮紧线器", "手扳葫芦", "拉紧器"], category: "五金配件类" },
  { canonical: "钢丝绳", synonyms: ["钢丝绳索", "不锈钢钢丝绳", "镀锌钢丝绳"], category: "五金配件类" },
  { canonical: "花篮螺丝", synonyms: ["花兰螺丝", "索具螺旋扣", "开体花兰"], category: "五金配件类" },
  { canonical: "管码", synonyms: ["管夹", "U型管码", "管子固定码", "PPR管码"], category: "五金配件类" },
  { canonical: "马车螺栓", synonyms: ["圆头马车螺栓", "方颈螺栓", "半圆头螺栓"], category: "五金配件类" },
  { canonical: "六角螺栓", synonyms: ["外六角螺栓", "高强度螺栓", "8.8级螺栓"], category: "五金配件类" },
  { canonical: "地脚螺栓", synonyms: ["预埋螺栓", "锚栓", "化学锚栓", "机械锚栓"], category: "五金配件类" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 口语化表达（30组）
  // ═══════════════════════════════════════════════════════════════════════════════

  { canonical: "水龙头", synonyms: ["龙头", "水阀", "水嘴", "菜盆龙头", "面盆龙头", "单冷水龙头", "冷热水龙头"], category: "口语化" },
  { canonical: "PVC管", synonyms: ["管子", "塑料管", "下水管", "排水管子"], category: "口语化" },
  { canonical: "PPR管", synonyms: ["热水管", "冷水管", "水管", "给水管"], category: "口语化" },
  { canonical: "空气开关", synonyms: ["开关", "空开", "电闸"], category: "口语化" },
  { canonical: "螺丝刀", synonyms: ["起子", "改锥", "螺丝批"], category: "口语化" },
  { canonical: "扳手", synonyms: ["扳子", "活口", "活动扳子"], category: "口语化" },
  { canonical: "钳子", synonyms: ["钳", "老虎钳", "尖嘴"], category: "口语化" },
  { canonical: "电钻", synonyms: ["钻", "手钻", "冲击钻"], category: "口语化" },
  { canonical: "灯泡", synonyms: ["灯", "电灯", "灯珠"], category: "口语化" },
  { canonical: "灯管", synonyms: ["日光灯", "灯棍", "灯条"], category: "口语化" },
  { canonical: "LED灯", synonyms: ["LED", "节能灯", "led灯"], category: "口语化" },
  { canonical: "电线", synonyms: ["线", "电线", "铜线"], category: "口语化" },
  { canonical: "插座", synonyms: ["插排", "插线板", "排插"], category: "口语化" },
  { canonical: "阀门", synonyms: ["阀", "水阀", "开关阀"], category: "口语化" },
  { canonical: "花洒", synonyms: ["喷头", "淋浴头", "洒水头"], category: "口语化" },
  { canonical: "地漏", synonyms: ["地漏盖", "下水口", "排水口"], category: "口语化" },
  { canonical: "膨胀螺丝", synonyms: ["膨胀", "涨塞", "塑料涨塞"], category: "口语化" },
  { canonical: "自攻螺丝", synonyms: ["自攻钉", "自攻", "螺丝钉"], category: "口语化" },
  { canonical: "玻璃胶", synonyms: ["胶", "硅胶", "密封胶"], category: "口语化" },
  { canonical: "生料带", synonyms: ["水胶带", "胶带", "缠绕带"], category: "口语化" },
  { canonical: "油漆", synonyms: ["漆", "涂料", "刷墙的漆"], category: "口语化" },
  { canonical: "卷尺", synonyms: ["尺", "米尺", "量尺"], category: "口语化" },
  { canonical: "锤子", synonyms: ["锤", "榔头", "铁锤头"], category: "口语化" },
  { canonical: "梯子", synonyms: ["梯", "人字梯", "高凳"], category: "口语化" },
  { canonical: "门锁", synonyms: ["锁", "锁头", "门锁头"], category: "口语化" },
  { canonical: "合页", synonyms: ["折页", "门折页", "活页"], category: "口语化" },
  { canonical: "水表", synonyms: ["水度表", "水的表"], category: "口语化" },
  { canonical: "电表", synonyms: ["电度表", "电的表", "火表"], category: "口语化" },
  { canonical: "断路器", synonyms: ["保险", "空气开关", "电闸"], category: "口语化" },
  { canonical: "防水胶布", synonyms: ["防水胶带", "黑胶布", "绝缘胶布"], category: "口语化" },

  // ═══════════════════════════════════════════════════════════════════════════════
  // 更多口语化表达（20组）—— 常见口语、功能描述、场景描述
  // ═══════════════════════════════════════════════════════════════════════════════

  { canonical: "灯管", synonyms: ["灯棍", "光管", "日光灯管", "荧光灯管", "T8管", "T5管"], category: "口语化" },
  { canonical: "扳手", synonyms: ["扳子", "活口扳手", "活动扳手", "开口扳手", "呆扳手", "两用扳手"], category: "口语化" },
  { canonical: "螺丝刀", synonyms: ["起子", "改锥", "螺丝批", "十字起", "一字起", "电批"], category: "口语化" },
  { canonical: "钳子", synonyms: ["老虎钳", "尖嘴钳", "钢丝钳", "斜口钳", "剥线钳", "水泵钳"], category: "口语化" },
  { canonical: "电钻", synonyms: ["手钻", "冲击钻", "充电钻", "电锤", "起子机", "电批"], category: "口语化" },
  { canonical: "切割机", synonyms: ["角磨机", "磨光机", "无齿锯", "云石机", "切墙机"], category: "口语化" },
  { canonical: "水管", synonyms: ["水管子", "给水管", "上水管", "下水管", "排水管"], category: "口语化" },
  { canonical: "电线", synonyms: ["电缆", "护套线", "铜线", "铝线", "家用电线", "硬线", "软线"], category: "口语化" },
  { canonical: "开关", synonyms: ["电灯开关", "墙壁开关", "面板开关", "单控开关", "双控开关"], category: "口语化" },
  { canonical: "插座", synonyms: ["电源插座", "面板插座", "五孔", "16A插座", "空调插座"], category: "口语化" },
  { canonical: "灯泡", synonyms: ["电灯泡", "节能灯", "LED球泡", "螺口灯泡", "卡口灯泡"], category: "口语化" },
  { canonical: "吸顶灯", synonyms: ["吸顶", "顶灯", "天花板灯", "厨卫灯", "卧室灯"], category: "口语化" },
  { canonical: "门锁", synonyms: ["室内门锁", "房门锁", "球形锁", "执手锁", "卧室锁"], category: "口语化" },
  { canonical: "合页", synonyms: ["铰链", "折页", "门铰链", "不锈钢合页", "轴承合页"], category: "口语化" },
  { canonical: "角阀", synonyms: ["三角阀", "八字阀", "马桶角阀", "厨房角阀", "热水器角阀"], category: "口语化" },
  { canonical: "软管", synonyms: ["不锈钢软管", "编织管", "进水管", "马桶软管", "龙头软管"], category: "口语化" },
  { canonical: "生料带", synonyms: ["水胶带", "生胶带", "密封带", "缠绕带", "水管胶带"], category: "口语化" },
  { canonical: "膨胀螺丝", synonyms: ["膨胀螺栓", "涨栓", "涨塞", "塑料膨胀", "化学锚栓"], category: "口语化" },
  { canonical: "灭火器", synonyms: ["干粉灭火器", "CO2灭火器", "消防灭火器", "手提灭火器"], category: "口语化" },
  { canonical: "安全帽", synonyms: ["工地帽", "施工帽", "劳保帽", "黄色安全帽"], category: "口语化" },
] as const

// ─── 双向映射构建 ──────────────────────────────────────────────────────────────

/**
 * 同义词双向映射表
 * key: 任意一个同义词 → value: 该组所有相关词（含canonical）
 * 
 * 示例：
 * - "阀门" → ["球阀", "角阀", "止回阀", ...]
 * - "球阀" → ["阀门", "角阀", "止回阀", ...]
 */
export const SYNONYM_MAP: Map<string, string[]> = buildSynonymMap()

function buildSynonymMap(): Map<string, string[]> {
  const map = new Map<string, string[]>()

  for (const group of SYNONYM_GROUPS) {
    const allTerms = [group.canonical, ...group.synonyms]

    // 为组内每个词建立到所有其他词的映射
    for (const term of allTerms) {
      const normalizedTerm = term.toLowerCase()
      const existing = map.get(normalizedTerm) || []

      // 合并去重
      const merged = Array.from(new Set([...existing, ...allTerms]))
      map.set(normalizedTerm, merged)
    }
  }

  return map
}

// ─── 查询工具函数 ──────────────────────────────────────────────────────────────

/**
 * 查询一个词的所有同义词
 * @param term 查询词
 * @returns 相关词列表（含canonical和所有synonyms），未找到返回空数组
 */
export function getSynonyms(term: string): string[] {
  return SYNONYM_MAP.get(term.toLowerCase()) || []
}

/**
 * 查询一个词的canonical（标准名称）
 * @param term 查询词
 * @returns 标准名称，未找到返回原词
 */
export function getCanonical(term: string): string {
  const synonyms = getSynonyms(term)
  if (synonyms.length === 0) return term

  // 从SYNONYM_GROUPS中找到匹配的组，返回其canonical
  const normalizedTerm = term.toLowerCase()
  for (const group of SYNONYM_GROUPS) {
    if (
      group.canonical.toLowerCase() === normalizedTerm ||
      group.synonyms.some(s => s.toLowerCase() === normalizedTerm)
    ) {
      return group.canonical
    }
  }
  return term
}

/**
 * 获取词所属的类别
 * @param term 查询词
 * @returns 类别名称，未找到返回null
 */
export function getCategory(term: string): SynonymCategory | null {
  const normalizedTerm = term.toLowerCase()
  for (const group of SYNONYM_GROUPS) {
    if (
      group.canonical.toLowerCase() === normalizedTerm ||
      group.synonyms.some(s => s.toLowerCase() === normalizedTerm)
    ) {
      return group.category
    }
  }
  return null
}

/**
 * 检查两个词是否是同义词（属于同一组）
 * @param term1 词1
 * @param term2 词2
 * @returns 是否同义
 */
export function areSynonyms(term1: string, term2: string): boolean {
  const synonyms1 = getSynonyms(term1)
  return synonyms1.some(s => s.toLowerCase() === term2.toLowerCase())
}

/**
 * 搜索包含关键词的所有同义词组
 * @param keyword 关键词
 * @returns 匹配的同义词组列表
 */
export function searchSynonymGroups(keyword: string): SynonymGroup[] {
  const normalizedKeyword = keyword.toLowerCase()
  return SYNONYM_GROUPS.filter(
    group =>
      group.canonical.toLowerCase().includes(normalizedKeyword) ||
      group.synonyms.some(s => s.toLowerCase().includes(normalizedKeyword))
  )
}

/**
 * 统计同义词库大小
 */
export function getSynonymStats(): { totalGroups: number; totalTerms: number; categories: Record<string, number> } {
  const uniqueTerms = new Set<string>()
  const categories: Record<string, number> = {}

  for (const group of SYNONYM_GROUPS) {
    uniqueTerms.add(group.canonical.toLowerCase())
    for (const s of group.synonyms) {
      uniqueTerms.add(s.toLowerCase())
    }
    categories[group.category] = (categories[group.category] || 0) + 1
  }

  return {
    totalGroups: SYNONYM_GROUPS.length,
    totalTerms: uniqueTerms.size,
    categories,
  }
}
