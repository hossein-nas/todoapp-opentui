import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const sqlite = new Database(process.env.DB_PATH || "./data/todo.db");
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

const db = drizzle(sqlite);

const migrationsFolder = path.resolve(__dirname, "../../drizzle");

console.log("Running migrations...");
migrate(db, { migrationsFolder });
console.log("Migrations complete.");
