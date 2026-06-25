/**
 * 性能指标收集模块
 *
 * 提供类型安全的指标收集、存储和查询功能。
 * 支持 Counter、Histogram、Gauge、Summary 四种指标类型，
 * 以及标签维度和指标聚合导出。
 *
 * allow: SIZE_OK — 四种指标类型共享标签序列化和采集模式，拆分会损害内聚性
 */
import { z } from "zod";
// ── 指标类型枚举 ──────────────────────────────────────────────
const MetricTypeSchema = z.enum(["counter", "histogram", "gauge", "summary"]);
// ── 标签工具函数 ──────────────────────────────────────────────
/**
 * 将标签对象序列化为稳定的字符串键，用于 Map 查找。
 * 标签名按字典序排列以保证一致性。
 */
const labelKey = (labels) => {
    const entries = Object.entries(labels).sort(([a], [b]) => a.localeCompare(b));
    return entries.map(([k, v]) => `${k}=${v}`).join(",");
};
// ── Counter 实现 ──────────────────────────────────────────────
/**
 * 计数器 — 只增不减的单调递增指标。
 * 适用于请求数、错误数等场景。
 */
class Counter {
    definition;
    store = new Map();
    constructor(name, help, labelNames = []) {
        this.definition = {
            name,
            help,
            type: "counter",
            labels: labelNames,
        };
    }
    /** 递增指定值（默认 1） */
    inc(labels = {}, value = 1) {
        if (value < 0) {
            throw new Error(`Counter "${this.definition.name}" 不能递减，收到 ${value}`);
        }
        const key = labelKey(labels);
        const current = this.store.get(key) ?? 0;
        this.store.set(key, current + value);
    }
    /** 获取指定标签的当前值 */
    get(labels = {}) {
        return this.store.get(labelKey(labels)) ?? 0;
    }
    /** 采集所有标签维度的值 */
    collect() {
        const values = [];
        const labelNames = this.definition.labels;
        for (const [key, value] of this.store.entries()) {
            const labels = {};
            if (key !== "") {
                for (const pair of key.split(",")) {
                    const eqIdx = pair.indexOf("=");
                    if (eqIdx > 0) {
                        labels[pair.slice(0, eqIdx)] = pair.slice(eqIdx + 1);
                    }
                }
            }
            // 补全标签名
            const namedLabels = {};
            for (const name of labelNames) {
                namedLabels[name] = labels[name] ?? "";
            }
            values.push({ value, labels: namedLabels, timestamp: new Date() });
        }
        return {
            name: this.definition.name,
            help: this.definition.help,
            type: this.definition.type,
            values,
        };
    }
    /** 重置所有值 */
    reset() {
        this.store.clear();
    }
}
/**
 * 直方图 — 统计值的分布。
 * 适用于响应时间分布等场景。
 */
class Histogram {
    definition;
    config;
    store = new Map();
    constructor(name, help, labelNames = [], config = {}) {
        this.definition = {
            name,
            help,
            type: "histogram",
            labels: labelNames,
        };
        this.config = {
            buckets: config.buckets ?? [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
        };
    }
    /** 观测一个值 */
    observe(labels = {}, value) {
        const key = labelKey(labels);
        let data = this.store.get(key);
        if (!data) {
            data = { buckets: new Map(), sum: 0, count: 0 };
            this.store.set(key, data);
        }
        data.sum += value;
        data.count += 1;
        // 落入所有 >= value 的桶
        for (const bound of this.config.buckets) {
            if (value <= bound) {
                data.buckets.set(bound, (data.buckets.get(bound) ?? 0) + 1);
            }
        }
    }
    /** 获取指定标签的聚合数据 */
    get(labels = {}) {
        const key = labelKey(labels);
        const data = this.store.get(key);
        if (!data) {
            return {
                buckets: this.config.buckets.map((b) => ({ upperBound: b, count: 0 })),
                sum: 0,
                count: 0,
            };
        }
        return {
            buckets: this.config.buckets.map((b) => ({
                upperBound: b,
                count: data.buckets.get(b) ?? 0,
            })),
            sum: data.sum,
            count: data.count,
        };
    }
    /** 采集 */
    collect() {
        const values = [];
        const labelNames = this.definition.labels;
        for (const [key, data] of this.store.entries()) {
            const labels = {};
            if (key !== "") {
                for (const pair of key.split(",")) {
                    const eqIdx = pair.indexOf("=");
                    if (eqIdx > 0) {
                        labels[pair.slice(0, eqIdx)] = pair.slice(eqIdx + 1);
                    }
                }
            }
            const namedLabels = {};
            for (const name of labelNames) {
                namedLabels[name] = labels[name] ?? "";
            }
            // 用 sum 作为主 value，count 存在 labels 里
            // 实际使用中通过 get() 获取完整桶分布
            values.push({
                value: data.count > 0 ? data.sum / data.count : 0,
                labels: namedLabels,
                timestamp: new Date(),
            });
        }
        return {
            name: this.definition.name,
            help: this.definition.help,
            type: this.definition.type,
            values,
        };
    }
    /** 重置 */
    reset() {
        this.store.clear();
    }
}
// ── Gauge 实现 ────────────────────────────────────────────────
/**
 * 仪表盘 — 可增可减的瞬时值指标。
 * 适用于当前活跃连接数等场景。
 */
class Gauge {
    definition;
    store = new Map();
    constructor(name, help, labelNames = []) {
        this.definition = {
            name,
            help,
            type: "gauge",
            labels: labelNames,
        };
    }
    /** 设置为指定值 */
    set(labels = {}, value) {
        this.store.set(labelKey(labels), value);
    }
    /** 递增 */
    inc(labels = {}, value = 1) {
        const key = labelKey(labels);
        const current = this.store.get(key) ?? 0;
        this.store.set(key, current + value);
    }
    /** 递减 */
    dec(labels = {}, value = 1) {
        const key = labelKey(labels);
        const current = this.store.get(key) ?? 0;
        this.store.set(key, current - value);
    }
    /** 设置为当前时间戳（毫秒） */
    setToCurrentTime(labels = {}) {
        this.store.set(labelKey(labels), Date.now());
    }
    /** 获取当前值 */
    get(labels = {}) {
        return this.store.get(labelKey(labels)) ?? 0;
    }
    /** 采集 */
    collect() {
        const values = [];
        const labelNames = this.definition.labels;
        for (const [key, value] of this.store.entries()) {
            const labels = {};
            if (key !== "") {
                for (const pair of key.split(",")) {
                    const eqIdx = pair.indexOf("=");
                    if (eqIdx > 0) {
                        labels[pair.slice(0, eqIdx)] = pair.slice(eqIdx + 1);
                    }
                }
            }
            const namedLabels = {};
            for (const name of labelNames) {
                namedLabels[name] = labels[name] ?? "";
            }
            values.push({ value, labels: namedLabels, timestamp: new Date() });
        }
        return {
            name: this.definition.name,
            help: this.definition.help,
            type: this.definition.type,
            values,
        };
    }
    /** 重置 */
    reset() {
        this.store.clear();
    }
}
/**
 * 摘要 — 统计百分位数。
 * 适用于任务执行时间等需要精确分位数的场景。
 */
class Summary {
    definition;
    config;
    store = new Map();
    sumStore = new Map();
    constructor(name, help, labelNames = [], config = {}) {
        this.definition = {
            name,
            help,
            type: "summary",
            labels: labelNames,
        };
        this.config = {
            percentiles: config.percentiles ?? [0.5, 0.9, 0.95, 0.99],
            maxAge: config.maxAge ?? 60000,
            ageBuckets: config.ageBuckets ?? 5,
        };
    }
    /** 观测一个值 */
    observe(labels = {}, value) {
        const key = labelKey(labels);
        let values = this.store.get(key);
        if (!values) {
            values = [];
            this.store.set(key, values);
        }
        values.push(value);
        let sumData = this.sumStore.get(key);
        if (!sumData) {
            sumData = { sum: 0, count: 0 };
            this.sumStore.set(key, sumData);
        }
        sumData.sum += value;
        sumData.count += 1;
    }
    /** 获取指定标签的百分位数 */
    get(labels = {}) {
        const key = labelKey(labels);
        const values = this.store.get(key);
        const sumData = this.sumStore.get(key);
        if (!values || values.length === 0) {
            return {
                percentiles: this.config.percentiles.map((p) => ({ percentile: p, value: 0 })),
                sum: 0,
                count: 0,
            };
        }
        // 排序后计算分位数
        const sorted = [...values].sort((a, b) => a - b);
        const percentiles = this.config.percentiles.map((p) => ({
            percentile: p,
            value: this.calculatePercentile(sorted, p),
        }));
        return {
            percentiles,
            sum: sumData?.sum ?? 0,
            count: sumData?.count ?? 0,
        };
    }
    /** 计算分位数 */
    calculatePercentile(sorted, p) {
        if (sorted.length === 0)
            return 0;
        const idx = Math.ceil(sorted.length * p) - 1;
        return sorted[Math.max(0, idx)] ?? 0;
    }
    /** 采集 */
    collect() {
        const values = [];
        const labelNames = this.definition.labels;
        for (const [key] of this.store.entries()) {
            const labels = {};
            if (key !== "") {
                for (const pair of key.split(",")) {
                    const eqIdx = pair.indexOf("=");
                    if (eqIdx > 0) {
                        labels[pair.slice(0, eqIdx)] = pair.slice(eqIdx + 1);
                    }
                }
            }
            const namedLabels = {};
            for (const name of labelNames) {
                namedLabels[name] = labels[name] ?? "";
            }
            const summaryData = this.get(namedLabels);
            values.push({
                value: summaryData.count > 0 ? summaryData.sum / summaryData.count : 0,
                labels: namedLabels,
                timestamp: new Date(),
            });
        }
        return {
            name: this.definition.name,
            help: this.definition.help,
            type: this.definition.type,
            values,
        };
    }
    /** 重置 */
    reset() {
        this.store.clear();
        this.sumStore.clear();
    }
}
/**
 * 指标注册中心 — 管理所有指标的创建、查询和导出。
 */
class MetricsRegistry {
    metrics = new Map();
    /** 注册一个 Counter */
    createCounter(name, help, labelNames = []) {
        this.assertNotDuplicate(name);
        const counter = new Counter(name, help, labelNames);
        this.metrics.set(name, counter);
        return counter;
    }
    /** 注册一个 Histogram */
    createHistogram(name, help, labelNames = [], config = {}) {
        this.assertNotDuplicate(name);
        const histogram = new Histogram(name, help, labelNames, config);
        this.metrics.set(name, histogram);
        return histogram;
    }
    /** 注册一个 Gauge */
    createGauge(name, help, labelNames = []) {
        this.assertNotDuplicate(name);
        const gauge = new Gauge(name, help, labelNames);
        this.metrics.set(name, gauge);
        return gauge;
    }
    /** 注册一个 Summary */
    createSummary(name, help, labelNames = [], config = {}) {
        this.assertNotDuplicate(name);
        const summary = new Summary(name, help, labelNames, config);
        this.metrics.set(name, summary);
        return summary;
    }
    /** 断言名称不重复 */
    assertNotDuplicate(name) {
        if (this.metrics.has(name)) {
            throw new Error(`指标 "${name}" 已存在`);
        }
    }
    /** 按名称获取指标 */
    get(name) {
        return this.metrics.get(name);
    }
    /** 收集所有指标快照 */
    collect() {
        const snapshots = [];
        for (const metric of this.metrics.values()) {
            snapshots.push(metric.collect());
        }
        return snapshots;
    }
    /** 导出为 JSON 格式 */
    toJSON() {
        return {
            timestamp: new Date(),
            metrics: this.collect(),
        };
    }
    /** 重置所有指标 */
    resetAll() {
        for (const metric of this.metrics.values()) {
            metric.reset();
        }
    }
    /** 移除指定指标 */
    remove(name) {
        return this.metrics.delete(name);
    }
    /** 获取已注册的指标名称列表 */
    getNames() {
        return Array.from(this.metrics.keys());
    }
}
/**
 * 创建默认指标集。
 * 包含老王3.0系统所需的标准指标。
 */
const createDefaultMetrics = (registry) => ({
    requestTotal: registry.createCounter("request_total", "总请求数", ["method", "path", "status"]),
    requestDuration: registry.createHistogram("request_duration_seconds", "请求耗时分布（秒）", ["method", "path"], { buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10] }),
    activeConnections: registry.createGauge("active_connections", "当前活跃连接数"),
    errorTotal: registry.createCounter("error_total", "错误总数", ["type", "code"]),
    taskExecutionTime: registry.createSummary("task_execution_time", "任务执行时间（秒）", ["agent", "status"], { percentiles: [0.5, 0.9, 0.95, 0.99] }),
});
// ── 导出 ──────────────────────────────────────────────────────
export { 
// 类
Counter, Histogram, Gauge, Summary, MetricsRegistry, 
// 工厂函数
createDefaultMetrics, 
// Schema
MetricTypeSchema, 
// 工具函数
labelKey, };
//# sourceMappingURL=metrics.js.map