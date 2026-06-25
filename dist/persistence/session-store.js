/**
 * 会话持久化模块
 *
 * 负责保存和恢复用户会话数据
 */
import { createContextLogger } from "../logger";
/**
 * 会话存储管理器
 */
export class SessionStore {
    db;
    logger = createContextLogger({ agentName: "session-store" });
    constructor(db) {
        this.db = db;
    }
    /**
     * 创建新会话
     */
    createSession(sessionId, metadata = {}) {
        this.logger.info({ sessionId }, "创建新会话");
        this.db.run(`INSERT INTO sessions (session_id, metadata) VALUES (?, ?)`, [sessionId, JSON.stringify(metadata)]);
        return this.getSession(sessionId);
    }
    /**
     * 获取会话
     */
    getSession(sessionId) {
        const results = this.db.query(`SELECT * FROM sessions WHERE session_id = ?`, [sessionId]);
        if (results.length === 0)
            return null;
        const row = results[0];
        return {
            sessionId: row.session_id,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            metadata: JSON.parse(row.metadata || "{}"),
        };
    }
    /**
     * 更新会话
     */
    updateSession(sessionId, metadata) {
        this.logger.debug({ sessionId }, "更新会话");
        this.db.run(`UPDATE sessions SET metadata = ?, updated_at = datetime('now') WHERE session_id = ?`, [JSON.stringify(metadata), sessionId]);
    }
    /**
     * 删除会话
     */
    deleteSession(sessionId) {
        this.logger.info({ sessionId }, "删除会话");
        // 先删除关联的消息
        this.db.run(`DELETE FROM conversation_messages WHERE session_id = ?`, [sessionId]);
        // 再删除会话
        this.db.run(`DELETE FROM sessions WHERE session_id = ?`, [sessionId]);
    }
    /**
     * 获取所有会话
     */
    getAllSessions() {
        const results = this.db.query(`SELECT * FROM sessions ORDER BY updated_at DESC`);
        return results.map((row) => ({
            sessionId: row.session_id,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            metadata: JSON.parse(row.metadata || "{}"),
        }));
    }
    /**
     * 保存对话消息
     */
    saveMessage(message) {
        this.db.run(`INSERT INTO conversation_messages (session_id, role, content) VALUES (?, ?, ?)`, [message.sessionId, message.role, message.content]);
        // 更新会话的updated_at
        this.db.run(`UPDATE sessions SET updated_at = datetime('now') WHERE session_id = ?`, [message.sessionId]);
    }
    /**
     * 获取会话的对话历史
     */
    getConversationHistory(sessionId, limit = 100) {
        const results = this.db.query(`SELECT * FROM conversation_messages WHERE session_id = ? ORDER BY created_at ASC LIMIT ?`, [sessionId, limit]);
        return results.map((row) => ({
            id: row.id,
            sessionId: row.session_id,
            role: row.role,
            content: row.content,
            createdAt: row.created_at,
        }));
    }
    /**
     * 清空会话的对话历史
     */
    clearConversationHistory(sessionId) {
        this.logger.info({ sessionId }, "清空对话历史");
        this.db.run(`DELETE FROM conversation_messages WHERE session_id = ?`, [sessionId]);
    }
    /**
     * 获取会话消息数量
     */
    getMessageCount(sessionId) {
        const results = this.db.query(`SELECT COUNT(*) as count FROM conversation_messages WHERE session_id = ?`, [sessionId]);
        return results[0]?.count ?? 0;
    }
    /**
     * 搜索消息内容
     */
    searchMessages(query, sessionId) {
        let sql = `SELECT * FROM conversation_messages WHERE content LIKE ?`;
        const params = [`%${query}%`];
        if (sessionId) {
            sql += ` AND session_id = ?`;
            params.push(sessionId);
        }
        sql += ` ORDER BY created_at DESC LIMIT 50`;
        const results = this.db.query(sql, params);
        return results.map((row) => ({
            id: row.id,
            sessionId: row.session_id,
            role: row.role,
            content: row.content,
            createdAt: row.created_at,
        }));
    }
}
/**
 * 创建会话存储实例
 */
export function createSessionStore(db) {
    return new SessionStore(db);
}
//# sourceMappingURL=session-store.js.map