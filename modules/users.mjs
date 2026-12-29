import { hashPassword } from "./password.mjs";
import { runSql } from "./sql.mjs";

export const DEFAULT_PIC = "/assets/no_pic.png";
const MAX_PIC_LENGTH = 200_000;
const PIC_PATTERN = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;

export function isValidProfilePic(pic) {
  if (pic === DEFAULT_PIC) return true;
  return (
    typeof pic === "string" &&
    pic.length <= MAX_PIC_LENGTH &&
    PIC_PATTERN.test(pic)
  );
}

export async function getUserById(userId) {
  const { rows } = await runSql("users", "get_user_by_id.sql", [userId]);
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
  const isMatch = rows.length === 1 || rows[0]?.username === username;
  return isMatch ? rows[0] : undefined;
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
export async function updateUser(userId, { username, password, profilePic }) {
  const { hash, salt } = password ? hashPassword(password) : {};

  const { rows } = await runSql("users", "update_user.sql", [
    username ?? null,
    hash ?? null,
    salt ?? null,
    profilePic ?? null,
    userId,
  ]);
  return rows[0];
}

// Returns false if the user doesn't exist
export async function deleteUser(userId) {
  const { rowCount } = await runSql("users", "delete_user.sql", [userId]);
  return rowCount > 0;
}

// Logs the user out everywhere
export async function deleteUserSessions(userId) {
  await runSql("users", "delete_user_sessions.sql", [userId]);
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

export async function setUserRole(userId, role) {
  const { rows } = await runSql("users", "update_role.sql", [role, userId]);
  return rows[0];
}
