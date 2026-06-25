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
declare const MetricTypeSchema: z.ZodEnum<["counter", "histogram", "gauge", "summary"]>;
type MetricType = z.infer<typeof MetricTypeSchema>;
/** 指标定义 */
interface MetricDefinition {
    readonly name: string;
    readonly help: string;
    readonly type: MetricType;
    readonly labels: ReadonlyArray<string>;
}
/** 单条指标值 */
interface MetricValue {
    readonly value: number;
    readonly labels: Readonly<Record<string, string>>;
    readonly timestamp: Date;
}
/** 标签键值对 */
type LabelValues = Readonly<Record<string, string>>;
/** 指标快照 — 采集时返回的聚合数据 */
interface MetricSnapshot {
    readonly name: string;
    readonly help: string;
    readonly type: MetricType;
    readonly values: ReadonlyArray<MetricValue>;
}
/** Histogram 的桶配置 */
interface HistogramConfig {
    readonly buckets: ReadonlyArray<number>;
}
/** Summary 的分位数配置 */
interface SummaryConfig {
    readonly percentiles: ReadonlyArray<number>;
    readonly maxAge: number;
    readonly ageBuckets: number;
}
/** Registry 导出格式 */
interface MetricsExport {
    readonly timestamp: Date;
    readonly metrics: ReadonlyArray<MetricSnapshot>;
}
/**
 * 将标签对象序列化为稳定的字符串键，用于 Map 查找。
 * 标签名按字典序排列以保证一致性。
 */
declare const labelKey: (labels: LabelValues) => string;
/**
 * 计数器 — 只增不减的单调递增指标。
 * 适用于请求数、错误数等场景。
 */
declare class Counter {
    readonly definition: MetricDefinition;
    private readonly store;
    constructor(name: string, help: string, labelNames?: ReadonlyArray<string>);
    /** 递增指定值（默认 1） */
    inc(labels?: LabelValues, value?: number): void;
    /** 获取指定标签的当前值 */
    get(labels?: LabelValues): number;
    /** 采集所有标签维度的值 */
    collect(): MetricSnapshot;
    /** 重置所有值 */
    reset(): void;
}
/** Histogram 单个标签桶的数据 */
interface HistogramBucketData {
    readonly upperBound: number;
    readonly count: number;
}
interface HistogramLabelData {
    readonly buckets: ReadonlyArray<HistogramBucketData>;
    readonly sum: number;
    readonly count: number;
}
/**
 * 直方图 — 统计值的分布。
 * 适用于响应时间分布等场景。
 */
declare class Histogram {
    readonly definition: MetricDefinition;
    readonly config: HistogramConfig;
    private readonly store;
    constructor(name: string, help: string, labelNames?: ReadonlyArray<string>, config?: Partial<HistogramConfig>);
    /** 观测一个值 */
    observe(labels: LabelValues | undefined, value: number): void;
    /** 获取指定标签的聚合数据 */
    get(labels?: LabelValues): HistogramLabelData;
    /** 采集 */
    collect(): MetricSnapshot;
    /** 重置 */
    reset(): void;
}
/**
 * 仪表盘 — 可增可减的瞬时值指标。
 * 适用于当前活跃连接数等场景。
 */
declare class Gauge {
    readonly definition: MetricDefinition;
    private readonly store;
    constructor(name: string, help: string, labelNames?: ReadonlyArray<string>);
    /** 设置为指定值 */
    set(labels: LabelValues | undefined, value: number): void;
    /** 递增 */
    inc(labels?: LabelValues, value?: number): void;
    /** 递减 */
    dec(labels?: LabelValues, value?: number): void;
    /** 设置为当前时间戳（毫秒） */
    setToCurrentTime(labels?: LabelValues): void;
    /** 获取当前值 */
    get(labels?: LabelValues): number;
    /** 采集 */
    collect(): MetricSnapshot;
    /** 重置 */
    reset(): void;
}
/** Summary 分位数结果 */
interface SummaryPercentile {
    readonly percentile: number;
    readonly value: number;
}
interface SummaryLabelData {
    readonly percentiles: ReadonlyArray<SummaryPercentile>;
    readonly sum: number;
    readonly count: number;
}
/**
 * 摘要 — 统计百分位数。
 * 适用于任务执行时间等需要精确分位数的场景。
 */
declare class Summary {
    readonly definition: MetricDefinition;
    readonly config: SummaryConfig;
    private readonly store;
    private readonly sumStore;
    constructor(name: string, help: string, labelNames?: ReadonlyArray<string>, config?: Partial<SummaryConfig>);
    /** 观测一个值 */
    observe(labels: LabelValues | undefined, value: number): void;
    /** 获取指定标签的百分位数 */
    get(labels?: LabelValues): SummaryLabelData;
    /** 计算分位数 */
    private calculatePercentile;
    /** 采集 */
    collect(): MetricSnapshot;
    /** 重置 */
    reset(): void;
}
/** 注册的指标联合类型 */
type Metric = Counter | Histogram | Gauge | Summary;
/**
 * 指标注册中心 — 管理所有指标的创建、查询和导出。
 */
declare class MetricsRegistry {
    private readonly metrics;
    /** 注册一个 Counter */
    createCounter(name: string, help: string, labelNames?: ReadonlyArray<string>): Counter;
    /** 注册一个 Histogram */
    createHistogram(name: string, help: string, labelNames?: ReadonlyArray<string>, config?: Partial<HistogramConfig>): Histogram;
    /** 注册一个 Gauge */
    createGauge(name: string, help: string, labelNames?: ReadonlyArray<string>): Gauge;
    /** 注册一个 Summary */
    createSummary(name: string, help: string, labelNames?: ReadonlyArray<string>, config?: Partial<SummaryConfig>): Summary;
    /** 断言名称不重复 */
    private assertNotDuplicate;
    /** 按名称获取指标 */
    get(name: string): Metric | undefined;
    /** 收集所有指标快照 */
    collect(): ReadonlyArray<MetricSnapshot>;
    /** 导出为 JSON 格式 */
    toJSON(): MetricsExport;
    /** 重置所有指标 */
    resetAll(): void;
    /** 移除指定指标 */
    remove(name: string): boolean;
    /** 获取已注册的指标名称列表 */
    getNames(): ReadonlyArray<string>;
}
/** 预定义指标集合 */
interface DefaultMetrics {
    readonly requestTotal: Counter;
    readonly requestDuration: Histogram;
    readonly activeConnections: Gauge;
    readonly errorTotal: Counter;
    readonly taskExecutionTime: Summary;
}
/**
 * 创建默认指标集。
 * 包含老王3.0系统所需的标准指标。
 */
declare const createDefaultMetrics: (registry: MetricsRegistry) => DefaultMetrics;
export { Counter, Histogram, Gauge, Summary, MetricsRegistry, createDefaultMetrics, MetricTypeSchema, labelKey, };
export type { MetricType, MetricDefinition, MetricValue, LabelValues, MetricSnapshot, HistogramConfig, HistogramBucketData, HistogramLabelData, SummaryConfig, SummaryPercentile, SummaryLabelData, MetricsExport, DefaultMetrics, Metric, };
//# sourceMappingURL=metrics.d.ts.map