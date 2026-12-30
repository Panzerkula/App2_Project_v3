import { hashPassword } from "./password.mjs";
import { runSql } from "./sql.mjs";

export const DEFAULT_PIC = "/assets/no_pic.png";
const MAX_PIC_LENGTH = 200_000;
const PIC_PATTERN = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;

export function isValidProfilePic(profile_pic) {
  if (profile_pic === DEFAULT_PIC) return true;
  return (
    typeof profile_pic === "string" &&
    profile_pic.length <= MAX_PIC_LENGTH &&
    PIC_PATTERN.test(profile_pic)
  );
}

export async function getUserById(user_id) {
  const { rows } = await runSql("users", "get_user_by_id.sql", [user_id]);
  return rows[0];
}

// Exact match, includes the password hash and salt
export async function getUserByUsername(username) {
  const { rows } = await runSql("users", "get_user_by_username.sql", [username]);
  return rows[0];
}

// Other casing is fine, as long as it can only mean one user
export async function findUserByUsername(username) {
  const { rows } = await runSql("users", "find_user_by_username.sql", [username]);
  const is_match = rows.length === 1 || rows[0]?.username === username;
  return is_match ? rows[0] : undefined;
}

export async function createUser({ username, mail, password }) {
  const { hash, salt } = hashPassword(password);

  await runSql("users", "create_user.sql", [
    username,
    mail,
    hash,
    salt,
    "user",
    DEFAULT_PIC,
    new Date().toISOString(),
  ]);
}

// Fields that are left out stay unchanged
export async function updateUser(user_id, { username, password, profile_pic }) {
  const { hash, salt } = password ? hashPassword(password) : {};

  const { rows } = await runSql("users", "update_user.sql", [
    username ?? null,
    hash ?? null,
    salt ?? null,
    profile_pic ?? null,
    user_id,
  ]);
  return rows[0];
}

// Returns false if the user doesn't exist
export async function deleteUser(user_id) {
  const { rowCount: row_count } = await runSql("users", "delete_user.sql", [user_id]);
  return row_count > 0;
}

// Logs the user out everywhere
export async function deleteUserSessions(user_id) {
  await runSql("users", "delete_user_sessions.sql", [user_id]);
}

export async function listUsers() {
  const { rows } = await runSql("users", "list_users.sql");
  return rows;
}

// ---------- Admin ----------

export async function listUsersWithGameCount() {
  const { rows } = await runSql("users", "admin_list_users.sql");
  return rows;
}

export async function setUserRole(user_id, role) {
  const { rows } = await runSql("users", "update_role.sql", [role, user_id]);
  return rows[0];
}
