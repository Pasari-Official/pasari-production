import { Pool, type QueryResult, type QueryResultRow } from "pg";
import { dbEnv, isDbConfigured } from "./config";

if (typeof window !== "undefined") throw new Error("lib/db/pool must not be imported in the browser");

const globalForPg = globalThis as unknown as { __pasariPool?: Pool };

export function getPool(): Pool {
  if (!isDbConfigured()) throw new Error("DATABASE_URL belum dikonfigurasi");
  if (!globalForPg.__pasariPool) {
    globalForPg.__pasariPool = new Pool({
      connectionString: dbEnv().databaseUrl,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }
  return globalForPg.__pasariPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params);
}
