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
`;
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
`;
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
`;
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
`;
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
`;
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
];
// 所有表定义
export const ALL_TABLES = [
    SESSIONS_TABLE,
    CONVERSATION_MESSAGES_TABLE,
    SALES_RECORDS_TABLE,
    SALES_ITEMS_TABLE,
    STOCK_MOVEMENTS_TABLE,
];
// 数据库初始化SQL
export const INIT_SQL = [...ALL_TABLES, ...CREATE_INDEXES];
//# sourceMappingURL=schema.js.map