import { sqliteTable, text } from "drizzle-orm/sqlite-core";

import { users } from "./schema";

// Kept outside schema.ts so drizzle-kit generate tracks only upstream migrations;
// table creation is handled idempotently in drizzle.ts.
export const userCustomOrders = sqliteTable("user_custom_orders", {
  userId: text("userId")
    .notNull()
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  bookmarkOrders: text("bookmarkOrders", { mode: "json" })
    .$type<Record<string, string[]>>()
    .notNull()
    .default({}),
  listOrders: text("listOrders", { mode: "json" })
    .$type<Record<string, string[]>>()
    .notNull()
    .default({}),
});
