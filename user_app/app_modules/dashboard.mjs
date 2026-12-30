export function renderDashboardView(getUser) {
  const user = getUser();
  document.getElementById("username").textContent = user.username;

  const profile_pic = document.getElementById("profile-pic");
  profile_pic.src = user.profilePic;
  profile_pic.onerror = () => (profile_pic.src = "/assets/no_pic.png");
}

export function wireLogout(api, showSignIn) {
  document.getElementById("logout-btn")
    .addEventListener("click", async () => {
      await api.logout();
      showSignIn();
    });
}

export function wireCreateGame(api, showModal, reloadGames) {
  document.getElementById("create-game-btn")
    .addEventListener("click", async () => {
      const name = await showModal({
        title: "Create Game",
        message: "Enter game name",
        input: true,
        confirm_text: "Create"
      });

      if (!name) return;

      await api.createGame(name);
      reloadGames();
    });
}

export async function loadGames(api, onSelect, current_user) {
  const games_list = document.getElementById("games-list");
  const games = await api.getGames();

  games_list.innerHTML = "";
  for (const game of games) {
    const list_item = document.createElement("li");
    list_item.textContent = `${game.name} (${game.status})`;
    if (game.owner_id !== current_user.id) {
      list_item.textContent += ` by ${game.owner_username}`;
    }
    list_item.addEventListener("click", () => onSelect(game.id));
    games_list.appendChild(list_item);
  }
}

export function wireUserView(showUserView) {
  const button = document.getElementById("user-view-btn");
  if (!button) return;
  button.addEventListener("click", showUserView);
}