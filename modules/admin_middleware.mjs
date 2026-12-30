import { getUserById } from "./users.mjs";

export async function requireAdmin(req, res, next) {
  
  if (!req.session?.user) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  try {
    // Ask the database, not the session, so role changes apply immediately
    const user = await getUserById(req.session.user.id);

    if (user?.role !== "admin") {
      return res.status(403).json({ error: "Admin access required" });
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Server error" });
  }

  next();
}
