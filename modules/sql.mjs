import { fileURLToPath } from "url";
import path from "path";
import fs from "fs/promises";
import { pool } from "./db.mjs";

const fileName = fileURLToPath(import.meta.url);
const dirName = path.dirname(fileName);

const basePath = path.join(dirName, "..", "database");

export async function loadSql(domain, filename) {
  const filePath = path.join(basePath, domain, filename);
  return fs.readFile(filePath, "utf8");
}

// Runs database/<domain>/<filename> with the given parameters
export async function runSql(domain, filename, params = []) {
  const sql = await loadSql(domain, filename);
  return pool.query(sql, params);
}
