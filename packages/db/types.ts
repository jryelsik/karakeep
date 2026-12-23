import type Database from "better-sqlite3";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";

import type { userCustomOrders } from "./customOrdersSchema";
import type * as schema from "./schema";

export type FullSchema = typeof schema & {
  userCustomOrders: typeof userCustomOrders;
};

export type DB = BetterSQLite3Database<FullSchema> & {
  $client: Database.Database;
};
