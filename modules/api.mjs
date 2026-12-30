async function request(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(data?.error || "API error");
    error.status = response.status;
    throw error;
  }

  return data;
}

export const api = {

  // ---------- Auth ----------
  
  signup: (payload) =>
    request("/auth/signup", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  login: (payload) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request("/auth/logout", { method: "POST" }),

  me: () =>
    request("/auth/me"),

  updateMe: (payload) =>
    request("/auth/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  deleteMe: () =>
    request("/auth/me", { method: "DELETE" }),

  // ---------- Admin ----------

  adminGetUsers: () =>
    request("/auth/admin/users"),

  adminSetRole: (user_id, role) =>
    request(`/auth/admin/users/${user_id}/role`, {
      method: "PUT",
      body: JSON.stringify({ role }),
    }),

  adminDeleteUser: (user_id) =>
    request(`/auth/admin/users/${user_id}`, { method: "DELETE" }),

  adminGetUserGames: (user_id) =>
    request(`/games/admin/users/${user_id}/games`),

  adminDeleteGame: (game_id) =>
    request(`/games/admin/games/${game_id}`, { method: "DELETE" }),

  // ---------- Games ----------

  getGames: () =>
    request("/games"),

  getGame: (game_id) =>
    request(`/games/${game_id}`),

  createGame: (name) =>
    request("/games", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),

  // registered: true adds an existing user, false adds a guest name
  addPlayer: (game_id, username, registered) =>
    request(`/games/${game_id}/players`, {
      method: "POST",
      body: JSON.stringify({ username, registered }),
    }),

  leaveGame: (game_id) =>
    request(`/games/${game_id}/players/me`, { method: "DELETE" }),

  startGame: (game_id) =>
    request(`/games/${game_id}/start`, {
      method: "POST",
    }),

  addScores: (game_id, scores) =>
    request(`/games/${game_id}/scores`, {
      method: "POST",
      body: JSON.stringify({ scores }),
    }),

  finishGame: (game_id) =>
    request(`/games/${game_id}/finish`, {
      method: "POST",
    }),
};