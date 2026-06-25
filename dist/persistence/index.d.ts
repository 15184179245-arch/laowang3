/**
 * 持久化模块索引
 *
 * 导出会话持久化相关的类和函数
 */
export { DatabaseManager, getDatabaseManager, initializeDatabase, closeDatabase } from "./database";
export type { DatabaseConfig } from "./database";
export { SessionStore, createSessionStore } from "./session-store";
export type { SessionData, ConversationMessage } from "./session-store";
export * from "./schema";
//# sourceMappingURL=index.d.ts.map