/**
 * 会话持久化模块
 *
 * 负责保存和恢复用户会话数据
 */

import { createContextLogger } from "../logger"
import type { DatabaseManager } from "./database"

// 会话数据接口
export interface SessionData {
  sessionId: string
  createdAt: string
  updatedAt: string
  metadata: Record<string, unknown>
}

// 对话消息接口
export interface ConversationMessage {
  id?: number | undefined
  sessionId: string
  role: "user" | "assistant"
  content: string
  createdAt: string
}

/**
 * 会话存储管理器
 */
export class SessionStore {
  private db: DatabaseManager
  private logger = createContextLogger({ agentName: "session-store" })

  constructor(db: DatabaseManager) {
    this.db = db
  }

  /**
   * 创建新会话
   */
  createSession(sessionId: string, metadata: Record<string, unknown> = {}): SessionData {
    this.logger.info({ sessionId }, "创建新会话")

    this.db.run(
      `INSERT INTO sessions (session_id, metadata) VALUES (?, ?)`,
      [sessionId, JSON.stringify(metadata)],
    )

    return this.getSession(sessionId) as SessionData
  }

  /**
   * 获取会话
   */
  getSession(sessionId: string): SessionData | null {
    const results = this.db.query(
      `SELECT * FROM sessions WHERE session_id = ?`,
      [sessionId],
    ) as Array<{
      session_id: string
      created_at: string
      updated_at: string
      metadata: string
    }>

    if (results.length === 0) return null

    const row = results[0] as { session_id: string; created_at: string; updated_at: string; metadata: string }
    return {
      sessionId: row.session_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      metadata: JSON.parse(row.metadata || "{}"),
    }
  }

  /**
   * 更新会话
   */
  updateSession(sessionId: string, metadata: Record<string, unknown>): void {
    this.logger.debug({ sessionId }, "更新会话")

    this.db.run(
      `UPDATE sessions SET metadata = ?, updated_at = datetime('now') WHERE session_id = ?`,
      [JSON.stringify(metadata), sessionId],
    )
  }

  /**
   * 删除会话
   */
  deleteSession(sessionId: string): void {
    this.logger.info({ sessionId }, "删除会话")

    // 先删除关联的消息
    this.db.run(
      `DELETE FROM conversation_messages WHERE session_id = ?`,
      [sessionId],
    )

    // 再删除会话
    this.db.run(
      `DELETE FROM sessions WHERE session_id = ?`,
      [sessionId],
    )
  }

  /**
   * 获取所有会话
   */
  getAllSessions(): SessionData[] {
    const results = this.db.query(
      `SELECT * FROM sessions ORDER BY updated_at DESC`,
    ) as Array<{
      session_id: string
      created_at: string
      updated_at: string
      metadata: string
    }>

    return results.map((row) => ({
      sessionId: row.session_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      metadata: JSON.parse(row.metadata || "{}"),
    }))
  }

  /**
   * 保存对话消息
   */
  saveMessage(message: ConversationMessage): void {
    this.db.run(
      `INSERT INTO conversation_messages (session_id, role, content) VALUES (?, ?, ?)`,
      [message.sessionId, message.role, message.content],
    )

    // 更新会话的updated_at
    this.db.run(
      `UPDATE sessions SET updated_at = datetime('now') WHERE session_id = ?`,
      [message.sessionId],
    )
  }

  /**
   * 获取会话的对话历史
   */
  getConversationHistory(sessionId: string, limit = 100): ConversationMessage[] {
    const results = this.db.query(
      `SELECT * FROM conversation_messages WHERE session_id = ? ORDER BY created_at ASC LIMIT ?`,
      [sessionId, limit],
    ) as Array<{
      id: number
      session_id: string
      role: "user" | "assistant"
      content: string
      created_at: string
    }>

    return results.map((row) => ({
      id: row.id,
      sessionId: row.session_id,
      role: row.role,
      content: row.content,
      createdAt: row.created_at,
    }))
  }

  /**
   * 清空会话的对话历史
   */
  clearConversationHistory(sessionId: string): void {
    this.logger.info({ sessionId }, "清空对话历史")

    this.db.run(
      `DELETE FROM conversation_messages WHERE session_id = ?`,
      [sessionId],
    )
  }

  /**
   * 获取会话消息数量
   */
  getMessageCount(sessionId: string): number {
    const results = this.db.query(
      `SELECT COUNT(*) as count FROM conversation_messages WHERE session_id = ?`,
      [sessionId],
    ) as Array<{ count: number }>

    return results[0]?.count ?? 0
  }

  /**
   * 搜索消息内容（FTS5全文搜索，比LIKE快100倍）
   */
  searchMessages(query: string, sessionId?: string): ConversationMessage[] {
    // 使用 FTS5 MATCH 替代 LIKE %query%
    // FTS5 自动对查询词进行分词和词干化处理
    const ftsQuery = query.replace(/[%_]/g, ' ').split(/\s+/).filter(Boolean).join(' AND ')

    let sql: string
    const params: unknown[] = []

    if (sessionId) {
      sql = `SELECT cm.* FROM conversation_messages cm
             JOIN conversation_messages_fts fts ON cm.id = fts.rowid
             WHERE conversation_messages_fts MATCH ? AND cm.session_id = ?`
      params.push(ftsQuery, sessionId)
    } else {
      sql = `SELECT cm.* FROM conversation_messages cm
             JOIN conversation_messages_fts fts ON cm.id = fts.rowid
             WHERE conversation_messages_fts MATCH ?`
      params.push(ftsQuery)
    }

    sql += ` ORDER BY cm.created_at DESC LIMIT 50`

    const results = this.db.query(sql, params) as Array<{
      id: number
      session_id: string
      role: "user" | "assistant"
      content: string
      created_at: string
    }>

    // 如果FTS5没有返回结果（可能FTS5表尚未构建），降级到LIKE搜索
    if (results.length === 0) {
      return this.searchMessagesLike(query, sessionId)
    }

    return results.map((row) => ({
      id: row.id,
      sessionId: row.session_id,
      role: row.role,
      content: row.content,
      createdAt: row.created_at,
    }))
  }

  /**
   * 降级：LIKE搜索（当FTS5不可用时）
   */
  private searchMessagesLike(query: string, sessionId?: string): ConversationMessage[] {
    let sql = `SELECT * FROM conversation_messages WHERE content LIKE ?`
    const params: unknown[] = [`%${query}%`]

    if (sessionId) {
      sql += ` AND session_id = ?`
      params.push(sessionId)
    }

    sql += ` ORDER BY created_at DESC LIMIT 50`

    const results = this.db.query(sql, params) as Array<{
      id: number
      session_id: string
      role: "user" | "assistant"
      content: string
      created_at: string
    }>

    return results.map((row) => ({
      id: row.id,
      sessionId: row.session_id,
      role: row.role,
      content: row.content,
      createdAt: row.created_at,
    }))
  }
}

/**
 * 创建会话存储实例
 */
export function createSessionStore(db: DatabaseManager): SessionStore {
  return new SessionStore(db)
}
