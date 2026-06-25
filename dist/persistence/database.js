/**
 * 数据库连接和初始化模块
 *
 * 使用sql.js提供SQLite持久化能力
 */
import initSqlJs, {} from "sql.js";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { createContextLogger } from "../logger";
import { INIT_SQL } from "./schema";
// 默认配置
const DEFAULT_CONFIG = {
    dbPath: "./data/laowang.db",
    autoSave: true,
    autoSaveIntervalMs: 5000,
};
/**
 * 数据库管理器
 */
export class DatabaseManager {
    db = null;
    config;
    logger = createContextLogger({ agentName: "database" });
    autoSaveTimer = null;
    initialized = false;
    constructor(config = {}) {
        this.config = { ...DEFAULT_CONFIG, ...config };
    }
    /**
     * 初始化数据库
     */
    async initialize() {
        if (this.initialized) {
            this.logger.warn("数据库已初始化，跳过");
            return;
        }
        this.logger.info({ dbPath: this.config.dbPath }, "开始初始化数据库");
        try {
            // 确保目录存在
            const dir = dirname(this.config.dbPath);
            await mkdir(dir, { recursive: true });
            // 初始化sql.js
            const SQL = await initSqlJs();
            // 尝试加载现有数据库文件
            let data;
            try {
                const buffer = await readFile(this.config.dbPath);
                data = new Uint8Array(buffer);
                this.logger.info("加载现有数据库文件");
            }
            catch {
                this.logger.info("创建新数据库文件");
            }
            // 创建数据库实例
            this.db = data ? new SQL.Database(data) : new SQL.Database();
            // 初始化表结构
            this.initializeTables();
            // 启动自动保存
            if (this.config.autoSave) {
                this.startAutoSave();
            }
            this.initialized = true;
            this.logger.info("数据库初始化完成");
        }
        catch (error) {
            this.logger.error({ error: error instanceof Error ? error.message : "未知错误" }, "数据库初始化失败");
            throw error;
        }
    }
    /**
     * 初始化表结构
     */
    initializeTables() {
        if (!this.db)
            throw new Error("数据库未初始化");
        for (const sql of INIT_SQL) {
            try {
                this.db.run(sql);
            }
            catch (error) {
                this.logger.error({ sql: sql.substring(0, 100), error: error instanceof Error ? error.message : "未知错误" }, "执行SQL失败");
                throw error;
            }
        }
        this.logger.info("表结构初始化完成");
    }
    /**
     * 启动自动保存
     */
    startAutoSave() {
        if (this.autoSaveTimer) {
            clearInterval(this.autoSaveTimer);
        }
        this.autoSaveTimer = setInterval(() => {
            void this.save();
        }, this.config.autoSaveIntervalMs);
        this.logger.debug({ intervalMs: this.config.autoSaveIntervalMs }, "自动保存已启动");
    }
    /**
     * 停止自动保存
     */
    stopAutoSave() {
        if (this.autoSaveTimer) {
            clearInterval(this.autoSaveTimer);
            this.autoSaveTimer = null;
        }
    }
    /**
     * 保存数据库到文件
     */
    async save() {
        if (!this.db)
            return;
        try {
            const data = this.db.export();
            await writeFile(this.config.dbPath, data);
            this.logger.debug("数据库已保存");
        }
        catch (error) {
            this.logger.error({ error: error instanceof Error ? error.message : "未知错误" }, "数据库保存失败");
        }
    }
    /**
     * 执行SQL查询
     */
    query(sql, params = []) {
        if (!this.db)
            throw new Error("数据库未初始化");
        try {
            const stmt = this.db.prepare(sql);
            stmt.bind(params);
            const results = [];
            while (stmt.step()) {
                results.push(stmt.getAsObject());
            }
            stmt.free();
            return results;
        }
        catch (error) {
            this.logger.error({ sql: sql.substring(0, 100), error: error instanceof Error ? error.message : "未知错误" }, "查询执行失败");
            throw error;
        }
    }
    /**
     * 执行SQL语句（INSERT, UPDATE, DELETE等）
     */
    run(sql, params = []) {
        if (!this.db)
            throw new Error("数据库未初始化");
        try {
            this.db.run(sql, params);
        }
        catch (error) {
            this.logger.error({ sql: sql.substring(0, 100), error: error instanceof Error ? error.message : "未知错误" }, "SQL执行失败");
            throw error;
        }
    }
    /**
     * 获取数据库实例
     */
    getDatabase() {
        if (!this.db)
            throw new Error("数据库未初始化");
        return this.db;
    }
    /**
     * 关闭数据库
     */
    async close() {
        this.logger.info("开始关闭数据库");
        this.stopAutoSave();
        // 最后保存一次
        await this.save();
        if (this.db) {
            this.db.close();
            this.db = null;
        }
        this.initialized = false;
        this.logger.info("数据库已关闭");
    }
    /**
     * 检查是否已初始化
     */
    isInitialized() {
        return this.initialized;
    }
}
// 全局数据库管理器实例
let globalDbManager = null;
/**
 * 获取全局数据库管理器
 */
export function getDatabaseManager(config) {
    if (!globalDbManager) {
        globalDbManager = new DatabaseManager(config);
    }
    return globalDbManager;
}
/**
 * 初始化全局数据库
 */
export async function initializeDatabase(config) {
    const manager = getDatabaseManager(config);
    await manager.initialize();
    return manager;
}
/**
 * 关闭全局数据库
 */
export async function closeDatabase() {
    if (globalDbManager) {
        await globalDbManager.close();
        globalDbManager = null;
    }
}
//# sourceMappingURL=database.js.map