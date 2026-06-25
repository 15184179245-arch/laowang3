declare module "sql.js" {
  interface SqlJsStatic {
    Database: typeof Database
  }

  interface Database {
    run(sql: string, params?: BindParams): Database
    exec(sql: string, params?: BindParams): QueryExecResult[]
    prepare(sql: string): Statement
    export(): Uint8Array
    close(): void
    getRowsModified(): number
  }

  interface Statement {
    bind(params?: BindParams): boolean
    step(): boolean
    getAsObject(params?: BindParams): Record<string, unknown>
    get(params?: BindParams): unknown[]
    free(): boolean
    reset(): void
  }

  interface QueryExecResult {
    columns: string[]
    values: unknown[][]
  }

  type BindParams = unknown[] | Record<string, unknown>

  interface DatabaseConstructor {
    new (data?: ArrayLike<number> | Buffer | null): Database
  }

  type SqlJsConstructor = (config?: { locateFile?: (file: string) => string }) => Promise<SqlJsStatic>

  const initSqlJs: SqlJsConstructor
  // biome-ignore lint/style/noDefaultExport: sql.js 模块需要默认导出
  export default initSqlJs
  export { Database, Statement, QueryExecResult, BindParams }
}
