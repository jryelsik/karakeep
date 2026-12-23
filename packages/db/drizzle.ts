import "dotenv/config";

import path from "path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";

import serverConfig from "@karakeep/shared/config";

import { userCustomOrders } from "./customOrdersSchema";
import dbConfig from "./drizzle.config";
import { instrumentDatabase } from "./instrumentation";
import * as schema from "./schema";
import { openSqliteDatabase } from "./sqlite";

import type { DB } from "./types";

const ENSURE_CUSTOM_ORDERS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS user_custom_orders (
  userId TEXT PRIMARY KEY NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  bookmarkOrders TEXT NOT NULL DEFAULT '{}',
  listOrders TEXT NOT NULL DEFAULT '{}'
);
`;

function openDb() {
  const sqlite = openSqliteDatabase(dbConfig.dbCredentials.url, {
    readOnly: serverConfig.degradedMode,
    walMode: serverConfig.database.walMode,
    cacheSizeMb: serverConfig.database.cacheSizeMb,
  });
  if (!serverConfig.degradedMode) {
    sqlite.exec(ENSURE_CUSTOM_ORDERS_TABLE_SQL);
  }
  if (serverConfig.tracing.enabled) {
    instrumentDatabase(sqlite);
  }
  return sqlite;
}

// Next.js loads this module once for the pages and once for the API route
// handlers, which would open two connections, each with its own page cache.
// Share one connection per process through globalThis instead.
const globalForDb = globalThis as { __karakeepSqlite?: Database.Database };
const sqlite = (globalForDb.__karakeepSqlite ??= openDb());

const fullSchema = { ...schema, userCustomOrders };

export const db: DB = drizzle(sqlite, { schema: fullSchema });
export type { DB };

export function getInMemoryDB(runMigrations: boolean) {
  const mem = new Database(":memory:");
  const db = drizzle(mem, { schema: fullSchema, logger: false });
  if (runMigrations) {
    migrate(db, { migrationsFolder: path.resolve(__dirname, "./drizzle") });
    mem.exec(ENSURE_CUSTOM_ORDERS_TABLE_SQL);
  }
  return db;
}
