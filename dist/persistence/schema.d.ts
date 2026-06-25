/**
 * 数据库Schema定义
 *
 * 定义会话和对话消息的持久化表结构
 */
export declare const SESSIONS_TABLE = "\n  CREATE TABLE IF NOT EXISTS sessions (\n    id INTEGER PRIMARY KEY AUTOINCREMENT,\n    session_id TEXT NOT NULL UNIQUE,\n    created_at TEXT NOT NULL DEFAULT (datetime('now')),\n    updated_at TEXT NOT NULL DEFAULT (datetime('now')),\n    metadata TEXT DEFAULT '{}'\n  )\n";
export declare const CONVERSATION_MESSAGES_TABLE = "\n  CREATE TABLE IF NOT EXISTS conversation_messages (\n    id INTEGER PRIMARY KEY AUTOINCREMENT,\n    session_id TEXT NOT NULL,\n    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),\n    content TEXT NOT NULL,\n    created_at TEXT NOT NULL DEFAULT (datetime('now')),\n    FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE\n  )\n";
export declare const SALES_RECORDS_TABLE = "\n  CREATE TABLE IF NOT EXISTS sales_records (\n    id TEXT PRIMARY KEY,\n    date TEXT NOT NULL DEFAULT (datetime('now')),\n    total_amount REAL NOT NULL DEFAULT 0,\n    customer_id TEXT,\n    notes TEXT,\n    created_at TEXT NOT NULL DEFAULT (datetime('now'))\n  )\n";
export declare const SALES_ITEMS_TABLE = "\n  CREATE TABLE IF NOT EXISTS sales_items (\n    id INTEGER PRIMARY KEY AUTOINCREMENT,\n    sale_id TEXT NOT NULL,\n    barcode TEXT,\n    product_name TEXT NOT NULL,\n    spec TEXT DEFAULT '',\n    qty REAL NOT NULL DEFAULT 1,\n    unit_price REAL NOT NULL DEFAULT 0,\n    subtotal REAL NOT NULL DEFAULT 0,\n    FOREIGN KEY (sale_id) REFERENCES sales_records(id) ON DELETE CASCADE\n  )\n";
export declare const STOCK_MOVEMENTS_TABLE = "\n  CREATE TABLE IF NOT EXISTS stock_movements (\n    id TEXT PRIMARY KEY,\n    date TEXT NOT NULL DEFAULT (datetime('now')),\n    barcode TEXT,\n    product_name TEXT NOT NULL,\n    spec TEXT DEFAULT '',\n    qty REAL NOT NULL DEFAULT 0,\n    movement_type TEXT NOT NULL CHECK (movement_type IN ('in', 'out', 'adjust')),\n    reason TEXT DEFAULT '',\n    created_at TEXT NOT NULL DEFAULT (datetime('now'))\n  )\n";
export declare const CREATE_INDEXES: string[];
export declare const ALL_TABLES: string[];
export declare const INIT_SQL: string[];
//# sourceMappingURL=schema.d.ts.map