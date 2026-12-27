
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { env } from "./env.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(here, "../..");

const dbFile = path.resolve(backendRoot, env.dbPath);
const schemaFile = path.resolve(backendRoot, "../database/schema.sql");

const dbDirectory = path.dirname(dbFile);

if (!fs.existsSync(dbDirectory)) {
    fs.mkdirSync(dbDirectory, { recursive: true });
}

if (!fs.existsSync(schemaFile)) {
    throw new Error(`Database schema not found: ${schemaFile}`);
}

const db = new Database(dbFile);

db.pragma("foreign_keys = ON");
db.pragma("journal_mode = WAL");
db.pragma("busy_timeout = 5000");

db.exec(fs.readFileSync(schemaFile, "utf8"));

// CREATE TABLE IF NOT EXISTS never alters an existing table, so columns added
// after the first release are applied here to keep older databases working.
function addColumn(table, column, definition) {
    const exists = db.pragma(`table_info(${table})`).some((c) => c.name === column);
    if (!exists) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
}

addColumn("blood_units", "numero", "TEXT");
addColumn("blood_units", "site", "TEXT CHECK (site IN ('Fixe', 'Mobile'))");
addColumn("blood_units", "donation_type", "TEXT CHECK (donation_type IN ('Rég', 'Occ'))");
addColumn("blood_units", "issue_date", "TEXT");
addColumn("blood_units", "service", "TEXT");

db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_blood_units_numero ON blood_units(numero)");

export default db;
