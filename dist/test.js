/**
 * 接待员Agent测试文件 - 五金店AI店员助手
 */
import { createReceptionistSystem } from "./index";
async function testReceptionist() {
    console.log("=== 老王五金AI助手测试 ===\n");
    const system = createReceptionistSystem();
    const testCases = [
        {
            name: "库存查询",
            input: "有没有4分的弯头？",
        },
        {
            name: "价格查询",
            input: "2.5平方电线多少钱一卷？",
        },
        {
            name: "产品搜索",
            input: "帮我找PVC管",
        },
        {
            name: "位置查询",
            input: "水龙头在哪个货架？",
        },
        {
            name: "安装指导",
            input: "角阀怎么装？",
        },
        {
            name: "搭配推荐",
            input: "买水龙头还要什么？",
        },
        {
            name: "替代品",
            input: "有没有别的牌子的弯头？",
        },
        {
            name: "规格解释",
            input: "DN15是什么意思？",
        },
        {
            name: "批量报价",
            input: "20个4分弯头和10米PVC管一共多少钱？",
        },
        {
            name: "记忆存储",
            input: "记住张先生要100个M8螺丝",
        },
        {
            name: "打招呼",
            input: "你好",
        },
    ];
    for (const testCase of testCases) {
        console.log(`\n测试: ${testCase.name}`);
        console.log(`输入: ${testCase.input}`);
        try {
            const result = await system.processRequest(testCase.input);
            console.log(`意图: ${result.response.intent}`);
            console.log(`响应: ${result.response.message}`);
            console.log(`执行时间: ${result.executionTime}ms`);
            if (result.response.suggestions?.length) {
                console.log(`建议: ${result.response.suggestions.join(" | ")}`);
            }
        }
        catch (error) {
            console.error(`错误: ${error}`);
        }
        console.log("---");
    }
    console.log("\n=== 系统状态 ===");
    const status = system.getSystemStatus();
    console.log(`系统名称: ${status.name}`);
    console.log(`总请求数: ${status.metrics.totalRequests}`);
    console.log(`成功请求数: ${status.metrics.successfulRequests}`);
    console.log(`失败请求数: ${status.metrics.failedRequests}`);
    console.log(`平均响应时间: ${status.metrics.averageResponseTime.toFixed(2)}ms`);
    console.log("\n=== 测试完成 ===");
}
if (require.main === module) {
    testReceptionist().catch(console.error);
}
export { testReceptionist };
//# sourceMappingURL=test.js.map