/**
 * 数据库Schema定义
 *
 * 定义会话和对话消息的持久化表结构
 */

// 会话表
export const SESSIONS_TABLE = `
  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    metadata TEXT DEFAULT '{}'
  )
`

// 对话消息表
export const CONVERSATION_MESSAGES_TABLE = `
  CREATE TABLE IF NOT EXISTS conversation_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
  )
`

// ─── 记账表 ────────────────────────────────────────────────────────────────────

// 销售记录表
export const SALES_RECORDS_TABLE = `
  CREATE TABLE IF NOT EXISTS sales_records (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL DEFAULT (datetime('now')),
    total_amount REAL NOT NULL DEFAULT 0,
    customer_id TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`

// 销售明细表
export const SALES_ITEMS_TABLE = `
  CREATE TABLE IF NOT EXISTS sales_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id TEXT NOT NULL,
    barcode TEXT,
    product_name TEXT NOT NULL,
    spec TEXT DEFAULT '',
    qty REAL NOT NULL DEFAULT 1,
    unit_price REAL NOT NULL DEFAULT 0,
    subtotal REAL NOT NULL DEFAULT 0,
    FOREIGN KEY (sale_id) REFERENCES sales_records(id) ON DELETE CASCADE
  )
`

// 库存变动表
export const STOCK_MOVEMENTS_TABLE = `
  CREATE TABLE IF NOT EXISTS stock_movements (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL DEFAULT (datetime('now')),
    barcode TEXT,
    product_name TEXT NOT NULL,
    spec TEXT DEFAULT '',
    qty REAL NOT NULL DEFAULT 0,
    movement_type TEXT NOT NULL CHECK (movement_type IN ('in', 'out', 'adjust')),
    reason TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`

// ─── FTS5 全文搜索 ──────────────────────────────────────────────────────────────

// 对话消息全文搜索表（external content）
export const CONVERSATION_MESSAGES_FTS5_TABLE = `
  CREATE VIRTUAL TABLE IF NOT EXISTS conversation_messages_fts USING fts5(
    content,
    content='conversation_messages',
    content_rowid='id',
    tokenize='unicode61'
  )
`

// 同步触发器：当 conversation_messages 发生变化时自动更新 FTS5 索引
export const CONVERSATION_MESSAGES_FTS5_INSERT_TRIGGER = `
  CREATE TRIGGER IF NOT EXISTS conversation_messages_ai AFTER INSERT ON conversation_messages BEGIN
    INSERT INTO conversation_messages_fts(rowid, content) VALUES (new.id, new.content);
  END
`

export const CONVERSATION_MESSAGES_FTS5_DELETE_TRIGGER = `
  CREATE TRIGGER IF NOT EXISTS conversation_messages_ad AFTER DELETE ON conversation_messages BEGIN
    INSERT INTO conversation_messages_fts(conversation_messages_fts, rowid, content) VALUES('delete', old.id, old.content);
  END
`

export const CONVERSATION_MESSAGES_FTS5_UPDATE_TRIGGER = `
  CREATE TRIGGER IF NOT EXISTS conversation_messages_au AFTER UPDATE ON conversation_messages BEGIN
    INSERT INTO conversation_messages_fts(conversation_messages_fts, rowid, content) VALUES('delete', old.id, old.content);
    INSERT INTO conversation_messages_fts(rowid, content) VALUES (new.id, new.content);
  END
`

// 创建索引
export const CREATE_INDEXES = [
  `CREATE INDEX IF NOT EXISTS idx_sessions_session_id ON sessions(session_id)`,
  `CREATE INDEX IF NOT EXISTS idx_conversation_messages_session_id ON conversation_messages(session_id)`,
  `CREATE INDEX IF NOT EXISTS idx_conversation_messages_created_at ON conversation_messages(created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_sales_records_date ON sales_records(date)`,
  `CREATE INDEX IF NOT EXISTS idx_sales_records_customer_id ON sales_records(customer_id)`,
  `CREATE INDEX IF NOT EXISTS idx_sales_items_sale_id ON sales_items(sale_id)`,
  `CREATE INDEX IF NOT EXISTS idx_stock_movements_date ON stock_movements(date)`,
  `CREATE INDEX IF NOT EXISTS idx_stock_movements_barcode ON stock_movements(barcode)`,
  `CREATE INDEX IF NOT EXISTS idx_stock_movements_product_name ON stock_movements(product_name)`,
  // 销售记录部分索引 — 只索引有客户ID的记录
  `CREATE INDEX IF NOT EXISTS idx_sales_records_customer_not_null ON sales_records(customer_id) WHERE customer_id IS NOT NULL`,
  // 销售明细复合索引 — 覆盖热门查询(product_name + date联合查询)
  `CREATE INDEX IF NOT EXISTS idx_sales_items_product_date ON sales_items(product_name, sale_id)`,
]

// FTS5 同步触发器
export const FTS5_TRIGGERS = [
  CONVERSATION_MESSAGES_FTS5_INSERT_TRIGGER,
  CONVERSATION_MESSAGES_FTS5_DELETE_TRIGGER,
  CONVERSATION_MESSAGES_FTS5_UPDATE_TRIGGER,
]

// 所有表定义（不含FTS5 — FTS5需要在外键约束之后创建）
export const ALL_TABLES = [
  SESSIONS_TABLE,
  CONVERSATION_MESSAGES_TABLE,
  SALES_RECORDS_TABLE,
  SALES_ITEMS_TABLE,
  STOCK_MOVEMENTS_TABLE,
]

// FTS5表（在普通表之后创建）
export const ALL_FTS5_TABLES = [
  CONVERSATION_MESSAGES_FTS5_TABLE,
]

// 数据库初始化SQL（分两阶段：先表后FTS5）
export const INIT_SQL = [...ALL_TABLES, ...ALL_FTS5_TABLES, ...CREATE_INDEXES, ...FTS5_TRIGGERS]
