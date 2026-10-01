import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "path";
import * as schema from "./schema";

/**
 * Conexão com o banco de dados.
 *
 * Para trocar para PostgreSQL, substitua por:
 *   import { drizzle } from "drizzle-orm/node-postgres"
 *   import { Pool } from "pg"
 *   const pool = new Pool({ connectionString: process.env.DATABASE_URL })
 *   export const db = drizzle(pool, { schema })
 *
 * Para MySQL:
 *   import { drizzle } from "drizzle-orm/mysql2"
 *   import mysql from "mysql2/promise"
 *   const connection = await mysql.createConnection(process.env.DATABASE_URL)
 *   export const db = drizzle(connection, { schema })
 */

const DB_PATH =
  process.env.DATABASE_URL?.replace("file:", "") ??
  path.join(process.cwd(), "data", "dev.db");

// Singleton para evitar múltiplas conexões em dev (hot reload)
const globalForDb = globalThis as unknown as {
  sqlite: Database.Database | undefined;
};

const sqlite =
  globalForDb.sqlite ??
  (() => {
    const fs = require("fs");
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return new Database(DB_PATH);
  })();

if (process.env.NODE_ENV !== "production") {
  globalForDb.sqlite = sqlite;
}

export const db = drizzle(sqlite, { schema });
