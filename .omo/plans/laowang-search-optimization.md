# laowang-search-optimization - Work Plan

## TL;DR (For humans)

**What you'll get:** 老王AI店员助手成为"万事通" - 店员遇到任何问题都能问老王，从商品搜索到安装指导，从规格解释到价格估算，从库存查询到销售记账，老王都能专业解答，就像干了几十年的老店员一样。

**Why this approach:** 五金行业知识杂、品类多、店员专业度参差不齐，需要一个全能的"万事通"来解决营业过程中遇到的所有问题。

**What it will NOT do:** 不改动商品编码、进价、售价、库存等核心数据，不引入重型外部依赖。

**Effort:** XL
**Risk:** Medium - 持续迭代优化，每轮都有可衡量的改进

**Your next move:** approve 开始执行，系统将持续7x24小时自动测试和优化。

---

> TL;DR (machine): XL effort, Medium risk, 7x24持续迭代优化老王成为万事通

## 数据安全红线（不可触碰）

### 不可改动的数据
- **商品编码(barcode)** - 商品唯一标识
- **进价(cost_price)** - 成本信息
- **售价(sell_price)** - 定价信息  
- **库存数量(stock_qty)** - 库存数据
- **商品ID(id)** - 数据库主键

### 可优化的数据（用于提升搜索体验）
- 商品名称(name) - 可增加同义词索引
- 分类(category) - 可优化分类体系
- 描述(description) - 可丰富描述信息
- 拼音(pinyin) - 可优化拼音索引
- 首字母(initials) - 可优化首字母索引

## 调研发现（问题根因分析）

### 数据库现状
- 总商品数：11655个
- 所有商品spec字段为空（无规格信息）
- 品牌大多是"默认品牌"
- 分类：30+个类别（阀门管件、灯具照明、电气、电线电缆等）

### 搜索功能现状（mcp_server.py.full）
1. **7层降级链**：精确匹配 → LIKE模糊 → FTS5全文 → 向量语义 → 拼音全拼 → 拼音首字母 → 分类 → jieba分词
2. **意图映射**：仅13个场景（装修、修水管、接电线等）
3. **同义词支持**：几乎为零
4. **图片搜索**：依赖MiMo理解图片→文本→搜索，准确率低

### 核心问题
1. **同义词缺失**："阀门"搜不到"球阀"、"角阀"
2. **口语化不支持**："那个接水管的东西"搜不到任何结果
3. **拼音首字母不智能**："slt"搜不到"水龙头"
4. **图片描述转换差**：MiMo描述与商品名不匹配
5. **意图理解弱**：场景化需求无法理解
6. **响应速度慢** - 核心痛点
7. **知识能力弱** - 规格解释、安装指导不足
8. **推荐能力弱** - 搭配推荐、替代品推荐不智能
9. **记账估价缺失** - 无法帮助店员记账和估价

## Scope

### Must have（核心能力 - 最高优先级）

#### A. 搜索能力（准确性第一）
1. 同义词/别名搜索能力（阀门→球阀/角阀/止回阀）
2. 口语化表达理解（"管子"→PVC管/PPR管）
3. 拼音搜索优化（首字母/不完整拼音）
4. 图片描述智能转换（图片→关键词→商品）
5. 场景化意图理解（装修/维修/安装）
6. "不能说没有"增强 - 永远给用户结果
7. "一步到位"智能推荐 - 用途/场景直接给商品
8. 搜索纠错能力 - 打错字自动纠正
9. 搜索结果排序优化 - 按相关性排序

#### B. 响应速度（核心痛点）
10. **响应速度专项优化** - 目标<500ms
11. 缓存机制 - 热门搜索缓存
12. 查询优化 - SQL查询效率提升
13. 异步处理 - 非关键路径异步化

#### C. 知识能力
14. **规格解释增强** - DN15、4分、2.5平方等专业术语解释
15. **安装指导增强** - 详细安装步骤、注意事项、所需工具
16. **使用场景说明** - 什么情况下用这个产品
17. **常见问题解答** - 产品使用常见问题

#### D. 推荐能力
18. **搭配推荐增强** - 买A还需要什么B
19. **替代品推荐增强** - 换品牌/规格/档次
20. **场景推荐** - 根据使用场景推荐商品组合
21. **客户偏好学习** - 记住客户购买习惯

#### E. 记账估价能力
22. **批量报价增强** - 多商品一起报价
23. **估价功能** - 根据描述估算价格
24. **记账功能** - 记录销售、库存变动
25. **对账功能** - 日/周/月销售汇总

#### F. 持续优化
26. 持续自动测试框架
27. 测试报告自动生成
28. 7x24小时持续运行

### Must NOT have (guardrails)
- **数据安全红线**：
  - 不可改动：商品编码(barcode)、进价(cost_price)、售价(sell_price)、库存数量(stock_qty)
  - 不可改动：任何商品的核心标识信息
- 不改变现有API接口
- 不影响现有功能稳定性
- 不引入重型外部依赖（如Elasticsearch）

## 验证策略
> Zero human intervention - all verification is agent-executed.
- Test decision: TDD + 持续回归测试
- Evidence: test/reports/ 目录下的测试报告

## 执行策略

### 并行执行波次
> 每波5-8个任务，持续迭代直到达到目标

### 依赖矩阵
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1. 测试框架搭建 | - | 2,3,4,5 | - |
| 2. 同义词库建设 | 1 | 9 | 3,4,5,6,7,8 |
| 3. 意图映射扩展 | 1 | 9 | 2,4,5,6,7,8 |
| 4. 图片搜索优化 | 1 | 9 | 2,3,5,6,7,8 |
| 5. 响应速度优化 | 1 | 9 | 2,3,4,6,7,8 |
| 6. 知识能力增强 | 1 | 9 | 2,3,4,5,7,8 |
| 7. 推荐能力增强 | 1 | 9 | 2,3,4,5,6,8 |
| 8. 记账估价能力 | 1 | 9 | 2,3,4,5,6,7 |
| 9. 集成测试验证 | 2,3,4,5,6,7,8 | 10 | - |
| 10. 持续优化循环 | 9 | - | - |

## Todos
> Implementation + Test = ONE todo. Never separate.
<!-- APPEND TASK BATCHES BELOW THIS LINE WITH edit/apply_patch - never rewrite the headers above. -->

### Wave 1: 基础设施建设（核心能力）

- [ ] 1. 搭建自动化测试框架
  What to do / Must NOT do: 
    - 创建测试用例集（100+覆盖所有场景）
    - 实现自动测试执行器
    - 生成测试报告（JSON格式，便于分析）
    - 不修改生产代码
  Parallelization: Wave 1 | Blocked by: - | Blocks: 2,3,4,5,6,7,8
  References: 
    - mcp_client.ts:345-362 (searchProducts, searchByImage方法)
    - mcp_server.py.full:338-384 (_search_single 7层降级链)
    - mcp_server.py.full:443-448 (search_products)
    - mcp_server.py.full:799-844 (search_by_image)
  Acceptance criteria: 
    - 测试框架能自动执行100+测试用例
    - 生成包含成功率、响应时间、失败详情的报告
    - 报告保存到 test/reports/ 目录
  QA scenarios: 
    - happy: 执行测试套件，生成报告
    - failure: 空输入、超长输入、特殊字符
  Commit: Y | test(search): 搭建自动化测试框架

- [ ] 2. 建立五金行业同义词库（200+组）
  What to do / Must NOT do:
    - 收集五金行业常见同义词/别名（200+组）
    - 包含：阀门类、管件类、电气类、工具类、灯具类
    - 支持双向映射（阀门→球阀，球阀→阀门）
    - 包含口语化表达（"管子"→PVC管，"龙头"→水龙头）
    - 不影响现有搜索逻辑
  Parallelization: Wave 1 | Blocked by: 1 | Blocks: 9
  References:
    - mcp_server.py.full:78-93 (INTENT_MAP 现有意图映射)
    - input-processor.ts:26-45 (HARDWARE_PRODUCT_NAMES)
    - 数据库商品名称（SELECT DISTINCT name FROM products）
  Acceptance criteria:
    - 同义词库包含200+组映射
    - 搜索"阀门"能找到"球阀"、"角阀"等
    - 搜索"管子"能找到"PVC管"、"PPR管"等
    - 搜索"龙头"能找到"水龙头"
  QA scenarios:
    - happy: 搜索"龙头"→找到"水龙头"
    - failure: 搜索不存在的词→返回空
  Commit: Y | feat(search): 建立五金行业同义词库

- [ ] 3. 扩展意图映射（50+场景）
  What to do / Must NOT do:
    - 从13个扩展到50+个场景
    - 包含：装修、维修、安装、紧急情况、购买场景等
    - 每个场景关联相关商品类别和具体商品
    - 支持复合场景（"装修水电"同时包含水和电）
    - 不改变意图检测逻辑
  Parallelization: Wave 1 | Blocked by: 1 | Blocks: 9
  References:
    - mcp_server.py.full:78-93 (INTENT_MAP)
    - mcp_server.py.full:94-127 (INSTALL_TIPS)
    - 真实五金店场景（装修、维修、安装）
  Acceptance criteria:
    - 意图映射扩展到50+个场景
    - "装修房子需要什么"→返回装修相关商品
    - "水管漏水"→返回维修相关商品
    - "跳闸了"→返回空气开关/断路器
  QA scenarios:
    - happy: "跳闸了"→找到"空气开关"
    - failure: 无关输入→返回提示
  Commit: Y | feat(search): 扩展意图映射到50+场景

- [ ] 4. 优化图片描述搜索
  What to do / Must NOT do:
    - 建立图片描述→商品关键词的映射规则（100+规则）
    - 处理MiMo输出的各种描述格式
    - 增加关键词提取的容错能力
    - 支持形状、颜色、材质、用途等多维度描述
    - 不改变search_by_image接口
  Parallelization: Wave 1 | Blocked by: 1 | Blocks: 9
  References:
    - mcp_server.py.full:799-844 (search_by_image)
    - mcp_server.py.full:338-384 (_search_single)
    - 图片搜索最佳实践（CLIP向量搜索）
  Acceptance criteria:
    - "圆形吸顶灯"→找到"吸顶灯"
    - "不锈钢水龙头"→找到"水龙头"
    - "红色电线"→找到"电线"
    - 图片搜索成功率提升到60%+
  QA scenarios:
    - happy: "LED灯泡"→找到"灯泡"
    - failure: 无法识别的描述→返回提示
  Commit: Y | feat(search): 优化图片描述搜索

- [ ] 5. 响应速度专项优化
  What to do / Must NOT do:
    - 分析当前响应时间瓶颈
    - 实现热门搜索缓存（LRU缓存）
    - 优化SQL查询（添加索引、优化查询）
    - 非关键路径异步化
    - 不改变API接口
  Parallelization: Wave 1 | Blocked by: 1 | Blocks: 9
  References:
    - mcp_server.py.full:338-384 (_search_single)
    - mcp_server.py.full:255-285 (_vector_search)
    - 数据库索引
  Acceptance criteria:
    - 平均响应时间<500ms
    - 热门搜索响应时间<200ms
    - 缓存命中率>80%
  QA scenarios:
    - happy: 搜索"水龙头"<500ms
    - failure: 缓存失效→回源查询
  Commit: Y | perf(search): 响应速度专项优化

- [ ] 6. 知识能力增强
  What to do / Must NOT do:
    - 增强规格解释（DN15、4分、2.5平方等）
    - 增强安装指导（详细步骤、注意事项、所需工具）
    - 增加使用场景说明
    - 增加常见问题解答
    - 不改变现有API
  Parallelization: Wave 1 | Blocked by: 1 | Blocks: 9
  References:
    - mcp_server.py.full:94-127 (INSTALL_TIPS)
    - mcp_server.py.full:128-150 (SPEC_EXPLANATIONS)
    - 五金行业知识库
  Acceptance criteria:
    - "DN15什么意思"→返回详细解释
    - "角阀怎么装"→返回安装步骤
    - 知识覆盖率达到80%+
  QA scenarios:
    - happy: "DN15什么意思"→返回解释
    - failure: 无相关知识→返回提示
  Commit: Y | feat(knowledge): 知识能力增强

- [ ] 7. 推荐能力增强
  What to do / Must NOT do:
    - 增强搭配推荐（买A还需要什么B）
    - 增强替代品推荐（换品牌/规格/档次）
    - 增加场景推荐（根据使用场景推荐商品组合）
    - 支持客户偏好学习
    - 不改变现有API
  Parallelization: Wave 1 | Blocked by: 1 | Blocks: 9
  References:
    - mcp_server.py.full:402-419 (_get_cross_sell_for)
    - mcp_server.py.full:420-440 (_get_alternatives_for)
    - 推荐算法
  Acceptance criteria:
    - "买水龙头还需要什么"→返回搭配商品
    - "有没有便宜点的"→返回替代品
    - 推荐准确率70%+
  QA scenarios:
    - happy: "买水龙头还需要什么"→返回搭配商品
    - failure: 无推荐→返回提示
  Commit: Y | feat(recommend): 推荐能力增强

- [ ] 8. 记账估价能力
  What to do / Must NOT do:
    - 增强批量报价（多商品一起报价）
    - 增加估价功能（根据描述估算价格）
    - 增加记账功能（记录销售、库存变动）
    - 增加对账功能（日/周/月销售汇总）
    - 不改变现有API
  Parallelization: Wave 1 | Blocked by: 1 | Blocks: 9
  References:
    - mcp_client.ts:425-446 (calculatePrice, batchPrice)
    - 记账功能需求
  Acceptance criteria:
    - "20个弯头+10米管子多少钱"→返回报价
    - "帮我记一笔"→记录销售
    - "今天卖了多少"→返回汇总
  QA scenarios:
    - happy: "20个弯头多少钱"→返回报价
    - failure: 无法计算→返回提示
  Commit: Y | feat(accounting): 记账估价能力

### Wave 2: 集成测试与优化

- [ ] 9. 集成测试验证
  What to do / Must NOT do:
    - 执行完整测试套件（100+用例）
    - 对比优化前后的成功率
    - 识别剩余问题
    - 不跳过任何测试用例
  Parallelization: Wave 2 | Blocked by: 2,3,4,5,6,7,8 | Blocks: 10
  References:
    - test/reports/ 目录下的测试报告
    - 测试用例集（100+用例）
  Acceptance criteria:
    - 文本搜索成功率从当前水平提升到85%+
    - 图片搜索成功率提升到60%+
    - 响应时间<500ms
    - 生成对比报告
  QA scenarios:
    - happy: 执行全部测试，生成报告
    - failure: 部分测试失败→分析原因
  Commit: Y | test(search): 集成测试验证

- [ ] 10. 持续优化循环（7x24自动运行）
  What to do / Must NOT do:
    - 分析失败的测试用例
    - 针对性优化搜索算法
    - 扩充同义词库和意图映射
    - 每轮优化后重新测试
    - 不停止迭代，直到用户喊停
  Parallelization: Wave 2 | Blocked by: 9 | Blocks: -
  References:
    - 失败的测试用例分析
    - 搜索算法代码
  Acceptance criteria:
    - 每轮迭代成功率有可衡量的提升
    - 最终达到：文本搜索90%+，图片搜索70%+
    - 测试报告自动保存
  QA scenarios:
    - happy: 持续迭代直到达标
    - failure: 某轮优化无提升→分析原因调整策略
  Commit: Y | perf(search): 持续优化搜索能力

## Final verification wave
> Runs in parallel after ALL todos. ALL must APPROVE.
- [ ] F1. 计划合规审计 - 所有Must have都已实现
- [ ] F2. 代码质量审查 - 无引入重型依赖
- [ ] F3. 真实场景QA - 模拟真实用户测试
- [ ] F4. 范围保真度 - 未超出Must NOT have范围

## Commit策略
- 每个Todo完成后提交一次
- commit message格式：type(scope): description
- type: feat/test/perf/fix

## 成功标准
1. **文本搜索成功率**：90%+（当前估计50%）
2. **图片搜索成功率**：70%+（当前估计20%）
3. **平均响应时间**：<500ms（核心痛点）
4. **同义词覆盖**：200+组
5. **意图场景覆盖**：50+个
6. **知识覆盖率**：80%+
7. **推荐准确率**：70%+
8. **测试用例覆盖**：100+个场景

## 持续迭代机制
1. 每轮执行：运行测试套件 → 分析失败 → 优化代码 → 重新测试
2. 报告留存：test/reports/ 目录下，按时间戳命名
3. 迭代记录：记录每轮优化的改进点和效果
4. 7x24运行：不中断，直到用户喊停或达到目标
5. 后台稳定运行：不受控制台影响，服务器资源最大化利用

## 专项优化计划

### 响应速度专项（核心痛点）
1. **缓存层**：热门搜索LRU缓存（1000个查询，命中率>80%）
2. **索引优化**：为name、category、pinyin、initials添加索引
3. **查询优化**：避免全表扫描，使用覆盖索引
4. **异步处理**：非关键路径（如日志、统计）异步化
5. **连接池**：数据库连接复用

### 搜索准确性专项（最高优先级）
1. **同义词库**：200+组映射，覆盖所有五金品类
2. **意图理解**：50+场景，支持复合场景
3. **纠错能力**：常见错别字、同音字、拼音错误
4. **排序算法**：相关性评分，最相关的排前面
5. **降级策略**：永远给用户结果，不返回空

### 知识能力专项
1. **规格解释**：DN系列、分系列、平方系列、M系列
2. **安装指导**：每种产品的安装步骤、注意事项、所需工具
3. **使用场景**：什么情况下用这个产品
4. **常见问题**：产品使用常见问题解答

### 推荐能力专项
1. **搭配推荐**：基于购买历史和产品关联
2. **替代品推荐**：基于价格、品牌、规格相似度
3. **场景推荐**：基于使用场景的商品组合
4. **客户偏好**：记住客户购买习惯

### 记账估价专项
1. **批量报价**：多商品一起报价，支持复杂组合
2. **估价功能**：根据描述估算价格范围
3. **记账功能**：记录销售、库存变动
4. **对账功能**：日/周/月销售汇总
