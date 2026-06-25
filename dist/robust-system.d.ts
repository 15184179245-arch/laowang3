/**
 * 老王3.0 自驱动鲁棒性系统
 *
 * 自动集成日志、指标、健康检查、告警和容错机制。
 * 所有鲁棒性功能在系统启动时自动启用，无需手动调用，后台持续运行。
 *
 * allow: SIZE_OK — 集成5个子系统的编排层，拆分将破坏自驱动一致性
 */
import type { SystemHealth } from "./health";
import type { Alert } from "./alerts";
import type { ResilienceConfig, ResilienceStats } from "./resilience";
import type { ReceptionistSystemConfig } from "./index";
import type { MetricsExport } from "./metrics";
import { ReceptionistSystem } from "./index";
declare const SystemState: {
    readonly RUNNING: "running";
    readonly STOPPED: "stopped";
};
type SystemState = (typeof SystemState)[keyof typeof SystemState];
interface RobustSystemConfig {
    readonly receptionist?: Partial<ReceptionistSystemConfig> | undefined;
    readonly healthCheckIntervalMs?: number | undefined;
    readonly alertEvaluationIntervalMs?: number | undefined;
    readonly metricsExportIntervalMs?: number | undefined;
    readonly resilience?: Partial<ResilienceConfig> | undefined;
    readonly autoStart?: boolean | undefined;
}
interface RobustSystemStatus {
    readonly state: SystemState;
    readonly uptimeMs: number;
    readonly receptionist: ReturnType<ReceptionistSystem["getSystemStatus"]>;
    readonly resilience: ResilienceStats;
}
declare class RobustReceptionistSystem {
    private readonly system;
    private readonly logger;
    private readonly metricsRegistry;
    private readonly defaultMetrics;
    private readonly healthManager;
    private readonly alertManager;
    private readonly resilienceExecutor;
    private readonly timers;
    private readonly config;
    private state;
    private readonly startedAt;
    private lastHealth;
    private requestCount;
    private successCount;
    private failureCount;
    private totalResponseTime;
    constructor(config?: RobustSystemConfig);
    /** 启动所有自动监控功能 */
    start(): void;
    /** 停止所有自动监控功能 */
    stop(): void;
    /** 优雅关闭系统 */
    shutdown(): Promise<void>;
    processRequest(message: string): Promise<{
        readonly response: import("./receptionist").ReceptionistResponse;
        readonly processedInput: import("./input-processor").ProcessedInput;
        readonly taskResults: import("./task-dispatcher").IntegratedResult | undefined;
        readonly executionTime: number;
    }>;
    /** 获取系统整体状态 */
    getStatus(): RobustSystemStatus;
    /** 获取健康状态（执行一次完整健康检查） */
    getHealth(): Promise<SystemHealth>;
    /** 获取最近一次健康检查结果（缓存） */
    getLastHealth(): SystemHealth | null;
    /** 获取性能指标 */
    getMetrics(): MetricsExport;
    /** 获取容错统计 */
    getResilienceStats(): ResilienceStats;
    /** 获取告警信息（活跃 + 历史） */
    getAlerts(): {
        readonly active: ReadonlyArray<Alert>;
        readonly history: ReadonlyArray<Alert>;
    };
    /** 构建告警系统所需的指标快照 */
    private buildAlertMetricsSnapshot;
    /** 评估告警规则 */
    private evaluateAlerts;
}
declare const createRobustReceptionistSystem: (config?: RobustSystemConfig) => RobustReceptionistSystem;
export { RobustReceptionistSystem, SystemState, createRobustReceptionistSystem };
export type { RobustSystemConfig, RobustSystemStatus };
//# sourceMappingURL=robust-system.d.ts.map