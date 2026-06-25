/**
 * 老王3.0 健康检查器实现
 *
 * 内置检查器：系统资源、运行时间、版本信息、外部服务。
 */
import type { HealthCheckResult } from "./health";
export interface HealthChecker {
    readonly name: string;
    check(): Promise<HealthCheckResult>;
}
export declare class SystemResourceChecker implements HealthChecker {
    readonly name: "system-resources";
    check(): Promise<HealthCheckResult>;
    private getResourceUsage;
    private getCpuUsage;
    private evaluateStatus;
}
export declare class UptimeChecker implements HealthChecker {
    readonly name: "uptime";
    check(): Promise<HealthCheckResult>;
    private formatUptime;
}
export declare class VersionChecker implements HealthChecker {
    readonly name: "version";
    private readonly version;
    constructor(version: string);
    check(): Promise<HealthCheckResult>;
}
export declare class ExternalServiceChecker implements HealthChecker {
    readonly name: string;
    private readonly url;
    private readonly timeoutMs;
    constructor(name: string, url: string, timeoutMs?: number);
    check(): Promise<HealthCheckResult>;
}
//# sourceMappingURL=health-checkers.d.ts.map