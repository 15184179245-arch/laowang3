/**
 * 老王3.0 健康检查器实现
 *
 * 内置检查器：系统资源、运行时间、版本信息、外部服务。
 */
import { HealthStatus as Status } from "./health";
export class SystemResourceChecker {
    name = "system-resources";
    async check() {
        const startTime = Date.now();
        try {
            const resourceUsage = this.getResourceUsage();
            const status = this.evaluateStatus(resourceUsage);
            return {
                name: this.name,
                status,
                message: `CPU: ${resourceUsage.cpuPercent.toFixed(1)}%, 内存: ${resourceUsage.memoryPercent.toFixed(1)}%`,
                duration: Date.now() - startTime,
                timestamp: new Date(),
                metadata: { resourceUsage },
            };
        }
        catch (error) {
            return {
                name: this.name,
                status: Status.UNHEALTHY,
                message: `资源检查失败: ${error instanceof Error ? error.message : "未知错误"}`,
                duration: Date.now() - startTime,
                timestamp: new Date(),
            };
        }
    }
    getResourceUsage() {
        const memUsage = process.memoryUsage();
        return {
            cpuPercent: this.getCpuUsage(),
            memoryPercent: (memUsage.heapUsed / memUsage.heapTotal) * 100,
            memoryUsedMB: Math.round(memUsage.heapUsed / 1024 / 1024),
            memoryTotalMB: Math.round(memUsage.heapTotal / 1024 / 1024),
        };
    }
    getCpuUsage() {
        const cpuUsage = process.cpuUsage();
        const totalCpu = cpuUsage.user + cpuUsage.system;
        return Math.min(100, (totalCpu / 1000000) * 100);
    }
    evaluateStatus(usage) {
        if (usage.cpuPercent > 90 || usage.memoryPercent > 90) {
            return Status.UNHEALTHY;
        }
        if (usage.cpuPercent > 70 || usage.memoryPercent > 70) {
            return Status.DEGRADED;
        }
        return Status.HEALTHY;
    }
}
// ── 系统运行时间检查器 ────────────────────────────────────────
export class UptimeChecker {
    name = "uptime";
    async check() {
        const startTime = Date.now();
        const uptimeSeconds = process.uptime();
        return {
            name: this.name,
            status: Status.HEALTHY,
            message: `系统运行时间: ${this.formatUptime(uptimeSeconds)}`,
            duration: Date.now() - startTime,
            timestamp: new Date(),
            metadata: { uptimeSeconds },
        };
    }
    formatUptime(seconds) {
        const days = Math.floor(seconds / 86400);
        const hours = Math.floor((seconds % 86400) / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);
        const parts = [];
        if (days > 0)
            parts.push(`${days}天`);
        if (hours > 0)
            parts.push(`${hours}小时`);
        if (minutes > 0)
            parts.push(`${minutes}分钟`);
        if (secs > 0 || parts.length === 0)
            parts.push(`${secs}秒`);
        return parts.join(" ");
    }
}
// ── 版本信息检查器 ────────────────────────────────────────────
export class VersionChecker {
    name = "version";
    version;
    constructor(version) {
        this.version = version;
    }
    async check() {
        return {
            name: this.name,
            status: Status.HEALTHY,
            message: `版本: ${this.version}`,
            duration: 0,
            timestamp: new Date(),
            metadata: { version: this.version },
        };
    }
}
// ── 外部服务检查器 ────────────────────────────────────────────
export class ExternalServiceChecker {
    name;
    url;
    timeoutMs;
    constructor(name, url, timeoutMs = 5000) {
        this.name = name;
        this.url = url;
        this.timeoutMs = timeoutMs;
    }
    async check() {
        const startTime = Date.now();
        try {
            const response = await fetch(this.url, {
                method: "HEAD",
                signal: AbortSignal.timeout(this.timeoutMs),
            });
            const duration = Date.now() - startTime;
            if (response.ok) {
                return {
                    name: this.name,
                    status: Status.HEALTHY,
                    message: `服务可用 (${response.status})`,
                    duration,
                    timestamp: new Date(),
                    metadata: { statusCode: response.status },
                };
            }
            return {
                name: this.name,
                status: Status.DEGRADED,
                message: `服务响应异常: HTTP ${response.status}`,
                duration,
                timestamp: new Date(),
                metadata: { statusCode: response.status },
            };
        }
        catch (error) {
            return {
                name: this.name,
                status: Status.UNHEALTHY,
                message: `服务不可用: ${error instanceof Error ? error.message : "未知错误"}`,
                duration: Date.now() - startTime,
                timestamp: new Date(),
            };
        }
    }
}
//# sourceMappingURL=health-checkers.js.map