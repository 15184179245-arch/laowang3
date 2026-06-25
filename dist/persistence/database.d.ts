/**
 * 数据库连接和初始化模块
 *
 * 使用sql.js提供SQLite持久化能力
 */
import { type Database } from "sql.js";
export interface DatabaseConfig {
    /** 数据库文件路径 */
    dbPath: string;
    /** 是否自动保存（默认true） */
    autoSave?: boolean | undefined;
    /** 自动保存间隔（毫秒，默认5000） */
    autoSaveIntervalMs?: number | undefined;
}
/**
 * 数据库管理器
 */
export declare class DatabaseManager {
    private db;
    private config;
    private logger;
    private autoSaveTimer;
    private initialized;
    constructor(config?: Partial<DatabaseConfig>);
    /**
     * 初始化数据库
     */
    initialize(): Promise<void>;
    /**
     * 初始化表结构
     */
    private initializeTables;
    /**
     * 启动自动保存
     */
    private startAutoSave;
    /**
     * 停止自动保存
     */
    private stopAutoSave;
    /**
     * 保存数据库到文件
     */
    save(): Promise<void>;
    /**
     * 执行SQL查询
     */
    query(sql: string, params?: unknown[]): unknown[];
    /**
     * 执行SQL语句（INSERT, UPDATE, DELETE等）
     */
    run(sql: string, params?: unknown[]): void;
    /**
     * 获取数据库实例
     */
    getDatabase(): Database;
    /**
     * 关闭数据库
     */
    close(): Promise<void>;
    /**
     * 检查是否已初始化
     */
    isInitialized(): boolean;
}
/**
 * 获取全局数据库管理器
 */
export declare function getDatabaseManager(config?: Partial<DatabaseConfig>): DatabaseManager;
/**
 * 初始化全局数据库
 */
export declare function initializeDatabase(config?: Partial<DatabaseConfig>): Promise<DatabaseManager>;
/**
 * 关闭全局数据库
 */
export declare function closeDatabase(): Promise<void>;
//# sourceMappingURL=database.d.ts.map