/**
 * 会话持久化模块
 *
 * 负责保存和恢复用户会话数据
 */
import type { DatabaseManager } from "./database";
export interface SessionData {
    sessionId: string;
    createdAt: string;
    updatedAt: string;
    metadata: Record<string, unknown>;
}
export interface ConversationMessage {
    id?: number | undefined;
    sessionId: string;
    role: "user" | "assistant";
    content: string;
    createdAt: string;
}
/**
 * 会话存储管理器
 */
export declare class SessionStore {
    private db;
    private logger;
    constructor(db: DatabaseManager);
    /**
     * 创建新会话
     */
    createSession(sessionId: string, metadata?: Record<string, unknown>): SessionData;
    /**
     * 获取会话
     */
    getSession(sessionId: string): SessionData | null;
    /**
     * 更新会话
     */
    updateSession(sessionId: string, metadata: Record<string, unknown>): void;
    /**
     * 删除会话
     */
    deleteSession(sessionId: string): void;
    /**
     * 获取所有会话
     */
    getAllSessions(): SessionData[];
    /**
     * 保存对话消息
     */
    saveMessage(message: ConversationMessage): void;
    /**
     * 获取会话的对话历史
     */
    getConversationHistory(sessionId: string, limit?: number): ConversationMessage[];
    /**
     * 清空会话的对话历史
     */
    clearConversationHistory(sessionId: string): void;
    /**
     * 获取会话消息数量
     */
    getMessageCount(sessionId: string): number;
    /**
     * 搜索消息内容
     */
    searchMessages(query: string, sessionId?: string): ConversationMessage[];
}
/**
 * 创建会话存储实例
 */
export declare function createSessionStore(db: DatabaseManager): SessionStore;
//# sourceMappingURL=session-store.d.ts.map