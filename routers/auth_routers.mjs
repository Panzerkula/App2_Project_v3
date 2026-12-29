import express from "express";
import { requireAuth } from "../modules/auth_middleware.mjs";
import { verifyPassword } from "../modules/password.mjs";
import {
  checkLoginRateLimit,
  registerFailedAttempt,
  resetAttempts,
} from "../modules/login_rate_limiter.mjs";
import { requireAdmin } from "../modules/admin_middleware.mjs";
import { getLocale } from "../modules/locale_middleware.mjs";
import * as users from "../modules/users.mjs";

const router = express.Router();

// ---------------- Signup Router ----------------

router.post("/signup", async (req, res) => {
  const locale = getLocale(req);
  const { username, password, mail, acceptTos } = req.body;

  if (!username || !password)
    return res.status(400).json({ error: locale.MISSING_FIELDS });

  if (!mail || !mail.includes("@"))
    return res.status(400).json({ error: locale.MISSING_MAIL });

  if (acceptTos !== true)
    return res.status(400).json({ error: locale.MISSING_TOS });

  if (await users.getUserByUsername(username))
    return res.status(409).json({ error: locale.USERNAME_TAKEN });

  await users.createUser({ username, mail, password });
  res.status(201).json({ success: true });
});

//---------------Edit user Router------------------------------

router.put("/me", requireAuth, async (req, res) => {
  const locale = getLocale(req);
  const { username, password, profilePic } = req.body;
  const userId = req.session.user.id;

  if (profilePic !== undefined && !users.isValidProfilePic(profilePic)) {
    return res
      .status(400)
      .json({ error: locale.INVALID_PROFILE_PIC ?? "Invalid profile picture" });
  }

  const existingUser = await users.getUserById(userId);

  if (!existingUser)
    return res.status(404).json({ error: locale.USER_NOT_FOUND });

  const isNewName = username && username !== existingUser.username;

  if (isNewName && (await users.getUserByUsername(username)))
    return res.status(409).json({ error: locale.USERNAME_TAKEN });

  const updatedUser = await users.updateUser(userId, { username, password, profilePic });

  if (username) {
    req.session.user.username = updatedUser.username;
  }

  res.json({ success: true });
});

//------------Delete User Router--------------------------------

router.delete("/me", requireAuth, async (req, res) => {
  await users.deleteUser(req.session.user.id);

  req.session.destroy(() => {
    res.json({ success: true });
  });
});

//---------------Login Router----------------------------------

router.post("/login", async (req, res) => {
  const locale = getLocale(req);
  const { username, password } = req.body;
  const key = `${req.ip}:${username}`;

  if (!checkLoginRateLimit(key))
    return res.status(429).json({ error: locale.RATE_LIMIT });

  const user = await users.getUserByUsername(username);

  if (!user || !verifyPassword(password, user.password_salt, user.password_hash)) {
    registerFailedAttempt(key);
    return res.status(401).json({ error: locale.INVALID_CREDENTIALS });
  }

  resetAttempts(key);

  req.session.user = {
    id: user.id,
    username: user.username,
    role: user.role,
  };

  res.json({ success: true });
});

//---------------Logout Router------------------------------------------

router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true });
  });
});

//-------------Current session router-----------------------------------

router.get("/me", requireAuth, async (req, res) => {
  const user = await users.getUserById(req.session.user.id);

  if (!user)
    return res.status(404).json({ error: getLocale(req).USER_NOT_FOUND });

  res.json({
    id: user.id,
    username: user.username,
    mail: user.mail,
    role: user.role,
    profilePic: user.profile_pic,
    createdAt: user.tos_accepted_at,
  });
});

//---------------List users router-----------------------------------

router.get("/users", requireAuth, requireAdmin, async (req, res) => {
  res.json(await users.listUsers());
});

//-----------------Admin router-------------------------------------

router.get("/admin/users", requireAuth, requireAdmin, async (req, res) => {
  res.json(await users.listUsersWithGameCount());
});

router.put("/admin/users/:id/role", requireAuth, requireAdmin, async (req, res) => {
  const locale = getLocale(req);
  const userId = Number(req.params.id);
  const role = req.body?.role;

  if (role !== "admin" && role !== "user")
    return res.status(400).json({ error: locale.INVALID_ROLE });

  if (!Number.isInteger(userId))
    return res.status(404).json({ error: locale.USER_NOT_FOUND });

  // Also guarantees that there is always at least one admin left
  if (userId === req.user.id)
    return res.status(409).json({ error: locale.ADMIN_SELF });

  const user = await users.setUserRole(userId, role);

  if (!user)
    return res.status(404).json({ error: locale.USER_NOT_FOUND });

  res.json(user);
});

router.delete("/admin/users/:id", requireAuth, requireAdmin, async (req, res) => {
  const locale = getLocale(req);
  const userId = Number(req.params.id);

  if (!Number.isInteger(userId))
    return res.status(404).json({ error: locale.USER_NOT_FOUND });

  if (userId === req.user.id)
    return res.status(409).json({ error: locale.ADMIN_SELF });

  if (!(await users.deleteUser(userId)))
    return res.status(404).json({ error: locale.USER_NOT_FOUND });

  await users.deleteUserSessions(userId);
  res.json({ success: true });
});

//-----------------Error handler-------------------------------------

// Express sends anything thrown in the routes above here
router.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: getLocale(req).SERVER_ERROR });
});

export default router;
