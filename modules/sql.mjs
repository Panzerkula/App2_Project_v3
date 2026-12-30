import { fileURLToPath } from "url";
import path from "path";
import fs from "fs/promises";
import { pool } from "./db.mjs";

const current_file = fileURLToPath(import.meta.url);
const current_directory = path.dirname(current_file);

const base_path = path.join(current_directory, "..", "database");

export async function loadSql(domain, file_name) {
  const file_path = path.join(base_path, domain, file_name);
  return fs.readFile(file_path, "utf8");
}

// Runs database/<domain>/<filename> with the given parameters
export async function runSql(domain, file_name, params = []) {
  const sql = await loadSql(domain, file_name);
  return pool.query(sql, params);
}
