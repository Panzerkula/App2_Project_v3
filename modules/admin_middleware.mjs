import { pool } from "./db.mjs";
import { loadSql } from "./sql.mjs";

export async function requireAdmin(req, res, next) {
  
  if (!req.session?.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  try {
    // Ask the database, not the session, so role changes apply immediately
    const sql = await loadSql("users", "get_user_by_id.sql");
    const result = await pool.query(sql, [req.session.user.id]);

    if (result.rows[0]?.role !== "admin") {
      return res.status(403).json({ error: "Admin access required" });
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }

  next();
}
