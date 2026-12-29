// User-supplied text is only ever set through textContent here, never innerHTML

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(text, onClick) {
  const btn = el("button", text);
  btn.addEventListener("click", async () => {
    const output = document.getElementById("output");
    output.textContent = "";
    btn.disabled = true;
    try {
      await onClick();
    } catch (err) {
      output.textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  });
  return btn;
}

export function wireShowAllUsers(showAdminUsers) {
  document.getElementById("show-all-users")
    .addEventListener("click", showAdminUsers);
}

export function wireBackToDashboard(showDashboard) {
  document.getElementById("back-to-dashboard-btn")
    .addEventListener("click", showDashboard);
}

export async function loadUsers(api, showModal, currentUser) {
  const list = document.getElementById("all-users");
  try {
    const users = await api.adminGetUsers();
    list.replaceChildren(
      ...users.map(user => renderUser(user, api, showModal, currentUser))
    );
  } catch (err) {
    document.getElementById("output").textContent = err.message;
  }
}

function renderUser(user, api, showModal, currentUser) {
  const li = el("li");
  const isSelf = user.id === currentUser.id;
  const isAdmin = user.role === "admin";
  const reload = () => loadUsers(api, showModal, currentUser);

  const tags = [isAdmin && "admin", isSelf && "you"].filter(Boolean);
  li.append(
    el("strong", user.username + (tags.length ? ` (${tags.join(", ")})` : "")),
    el("p", user.mail)
  );

  const games = el("ul", undefined, "admin-games");
  games.hidden = true;

  const actions = el("div", undefined, "admin-actions");
  const gamesBtn = button("", async () => {
    if (games.hidden) await loadUserGames();
    games.hidden = !games.hidden;
    updateGamesBtn();
  });

  function updateGamesBtn() {
    gamesBtn.textContent = `${games.hidden ? "Show" : "Hide"} games (${user.game_count})`;
  }

  async function loadUserGames() {
    const rows = await api.adminGetUserGames(user.id);
    user.game_count = rows.length;
    updateGamesBtn();
    games.replaceChildren(
      ...(rows.length
        ? rows.map(game => renderGame(game, api, showModal, loadUserGames))
        : [el("li", "No games")])
    );
  }

  updateGamesBtn();
  actions.append(gamesBtn);

  // The server refuses these on your own account, so don't offer them
  if (!isSelf) {
    actions.append(
      button(isAdmin ? "Remove admin" : "Make admin", async () => {
        const confirmed = await showModal({
          title: isAdmin ? "Remove admin" : "Make admin",
          message: isAdmin
            ? `Remove admin access from ${user.username}?`
            : `Make ${user.username} an admin? They will be able to see and delete all users and games.`,
          confirmText: isAdmin ? "Remove" : "Promote",
        });
        if (!confirmed) return;
        await api.adminSetRole(user.id, isAdmin ? "user" : "admin");
        await reload();
      }),
      button("Delete user", async () => {
        const confirmed = await showModal({
          title: "Delete user",
          message: `Delete ${user.username} and all games they created? This cannot be undone.`,
          confirmText: "Delete",
        });
        if (!confirmed) return;
        await api.adminDeleteUser(user.id);
        await reload();
      })
    );
  }

  li.append(actions, games);
  return li;
}

function renderGame(game, api, showModal, reload) {
  const li = el("li");
  const date = new Date(game.created_at).toLocaleDateString();
  const players = game.players.map(p => `${p.username}: ${p.total}`).join(", ");

  li.append(
    el("strong", `${game.name} (${game.status})`),
    el("p", `Created ${date}`),
    el("p", players || "No players"),
    button("Delete game", async () => {
      const confirmed = await showModal({
        title: "Delete game",
        message: `Delete "${game.name}" and its scores? This cannot be undone.`,
        confirmText: "Delete",
      });
      if (!confirmed) return;
      await api.adminDeleteGame(game.id);
      await reload();
    })
  );
  return li;
}
