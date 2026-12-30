// User-supplied text is only ever set through textContent here, never innerHTML

function createElement(tag_name, text, class_name) {
  const element = document.createElement(tag_name);
  if (text !== undefined) element.textContent = text;
  if (class_name) element.className = class_name;
  return element;
}

function createButton(text, onClick) {
  const button_element = createElement("button", text);
  button_element.addEventListener("click", async () => {
    const output = document.getElementById("output");
    output.textContent = "";
    button_element.disabled = true;
    try {
      await onClick();
    } catch (error) {
      output.textContent = error.message;
    } finally {
      button_element.disabled = false;
    }
  });
  return button_element;
}

export function wireShowAllUsers(showAdminUsers) {
  document.getElementById("show-all-users")
    .addEventListener("click", showAdminUsers);
}

export function wireBackToDashboard(showDashboard) {
  document.getElementById("back-to-dashboard-btn")
    .addEventListener("click", showDashboard);
}

export async function loadUsers(api, showModal, current_user) {
  const users_list = document.getElementById("all-users");
  try {
    const users = await api.adminGetUsers();
    users_list.replaceChildren(
      ...users.map(user => renderUser(user, api, showModal, current_user))
    );
  } catch (error) {
    document.getElementById("output").textContent = error.message;
  }
}

function renderUser(user, api, showModal, current_user) {
  const list_item = createElement("li");
  const is_self = user.id === current_user.id;
  const is_admin = user.role === "admin";
  const reload = () => loadUsers(api, showModal, current_user);

  const tags = [is_admin && "admin", is_self && "you"].filter(Boolean);
  list_item.append(
    createElement("strong", user.username + (tags.length ? ` (${tags.join(", ")})` : "")),
    createElement("p", user.mail)
  );

  const games_list = createElement("ul", undefined, "admin-games");
  games_list.hidden = true;

  const actions = createElement("div", undefined, "admin-actions");
  const games_button = createButton("", async () => {
    if (games_list.hidden) await loadUserGames();
    games_list.hidden = !games_list.hidden;
    updateGamesButton();
  });

  function updateGamesButton() {
    games_button.textContent = `${games_list.hidden ? "Show" : "Hide"} games (${user.game_count})`;
  }

  async function loadUserGames() {
    const games = await api.adminGetUserGames(user.id);
    user.game_count = games.length;
    updateGamesButton();
    games_list.replaceChildren(
      ...(games.length
        ? games.map(game => renderGame(game, api, showModal, loadUserGames))
        : [createElement("li", "No games")])
    );
  }

  updateGamesButton();
  actions.append(games_button);

  // The server refuses these on your own account, so don't offer them
  if (!is_self) {
    actions.append(
      createButton(is_admin ? "Remove admin" : "Make admin", async () => {
        const confirmed = await showModal({
          title: is_admin ? "Remove admin" : "Make admin",
          message: is_admin
            ? `Remove admin access from ${user.username}?`
            : `Make ${user.username} an admin? They will be able to see and delete all users and games.`,
          confirm_text: is_admin ? "Remove" : "Promote",
        });
        if (!confirmed) return;
        await api.adminSetRole(user.id, is_admin ? "user" : "admin");
        await reload();
      }),
      createButton("Delete user", async () => {
        const confirmed = await showModal({
          title: "Delete user",
          message: `Delete ${user.username} and all games they created? This cannot be undone.`,
          confirm_text: "Delete",
        });
        if (!confirmed) return;
        await api.adminDeleteUser(user.id);
        await reload();
      })
    );
  }

  list_item.append(actions, games_list);
  return list_item;
}

function renderGame(game, api, showModal, reload) {
  const list_item = createElement("li");
  const created_date = new Date(game.created_at).toLocaleDateString();
  const players = game.players.map(player => `${player.username}: ${player.total}`).join(", ");

  list_item.append(
    createElement("strong", `${game.name} (${game.status})`),
    createElement("p", `Created ${created_date}`),
    createElement("p", players || "No players"),
    createButton("Delete game", async () => {
      const confirmed = await showModal({
        title: "Delete game",
        message: `Delete "${game.name}" and its scores? This cannot be undone.`,
        confirm_text: "Delete",
      });
      if (!confirmed) return;
      await api.adminDeleteGame(game.id);
      await reload();
    })
  );
  return list_item;
}
