/**
 * Drizzle + mysql2 database client.
 *
 * Uses a connection pool (not a single connection) because the app runs as
 * a persistent Node.js process via Phusion Passenger on cPanel, not as a
 * serverless function.  The singleton pattern below prevents the pool from
 * being re-created on every hot-module reload in development.
 */

import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";
import { dbHost, dbUser, dbPass, dbName } from "@/shared/config/env.server";

declare global {
  // eslint-disable-next-line no-var
  var __sylotea_db_pool: mysql.Pool | undefined;
}

function getPool(): mysql.Pool {
  if (!global.__sylotea_db_pool) {
    // Note: mysql2 pools are lazy — the actual TCP connection is made on the
    // first query, not here.  We deliberately don't throw if credentials are
    // missing at module-load time (which happens during Next.js static build)
    // so the build succeeds.  At runtime any missing credential will produce a
    // clear mysql2 connection error on the first query.
    const host = dbHost();
    const user = dbUser();
    const password = dbPass();
    const database = dbName();
    if (!host && !user && !password && !database) {
      console.warn(
        "[db] DB_HOST / DB_USER / DB_PASS / DB_NAME are not set. " +
          "Database queries will fail at runtime.",
      );
    }
    global.__sylotea_db_pool = mysql.createPool({
      host: host ?? "localhost",
      user: user ?? "",
      password: password ?? "",
      database: database ?? "",
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      // DATETIME is timezone-naive in MySQL; store/read as Bangladesh wall clock
      // so Node (often UTC on cPanel) does not treat values as GMT+0.
      timezone: "+06:00",
    });
  }
  return global.__sylotea_db_pool;
}

export const db = drizzle(getPool(), { schema, mode: "default" });
export type DB = typeof db;
