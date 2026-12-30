import { api } from "../modules/api.mjs";

import * as auth from "./app_modules/auth.mjs";
import * as dashboard from "./app_modules/dashboard.mjs";
import * as games from "./app_modules/games.mjs";
import * as account from "./app_modules/account.mjs";
import * as admin from "./app_modules/admin.mjs";
import { showModal } from "./app_modules/modal.mjs";

const app = document.getElementById("app");

//----------- Globals -------------

let current_user = null;

const state = {
  login: { username: "", password: "" },
  signup: {
    username: "",
    password: "",
    mail: "",
    accept_tos: false,
  },
};

function getCurrentUser() {
  return current_user;
}

async function loadView(path) {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) throw new Error(`Failed to load view: ${path}`);
  return await response.text();
}

async function mountView(path, onMounted) {
  const html = await loadView(path);
  app.innerHTML = html;
  if (onMounted) onMounted();
}

async function loadGlobalUI() {
  const container = document.getElementById("global-ui");
  container.innerHTML = await loadView("/views/ui_modal.html");
}

// ---------------- Navigation ----------------

async function showSignIn() {
  await mountView("/views/login_view.html", () => {
    auth.initLoginView(state);
    auth.wireLogin(api, loadCurrentUser);
    auth.wireCreateAccountLink(showSignUp);
  });
}

async function showSignUp() {
  await mountView("/views/signup_view.html", () => {
    auth.initSignupView(state);
    auth.wireSignup(api, showSignIn);
    auth.wireBackToSignIn(showSignIn);
    auth.wireTosLink(showTosView);
  });
}

async function showTosView() {
  await mountView("/views/terms_of_service_view.html", () => {
    auth.wireBackFromTos(showSignUp);
  });
}

async function showDashboard() {
  const is_admin = current_user.role === "admin";
  const view_name = is_admin ? "admin_dashboard_view" : "dashboard_view";

  await mountView(`/views/${view_name}.html`, () => {
    dashboard.renderDashboardView(getCurrentUser);
    dashboard.wireLogout(api, showSignIn);
    dashboard.wireCreateGame(api, showModal, reloadGames);
    dashboard.wireUserView(showUserView);
    if (is_admin) admin.wireShowAllUsers(showAdminUsers);
    reloadGames();
  });
}

async function showAdminUsers() {
  await mountView("/views/admin_users_view.html", () => {
    admin.wireBackToDashboard(showDashboard);
    admin.loadUsers(api, showModal, getCurrentUser());
  });
}

async function showUserView() {
  await mountView("/views/account_view.html", () => {
    account.renderAccountView(getCurrentUser());
    account.wireEditAccount(showEditUser);
    account.wireDeleteAccount(api, showSignIn);
    account.wireBackToDashboard(showDashboard);
  });
}

async function showEditUser() {
  await mountView("/views/edit_view.html", () => {
    account.wireEditForm(api, loadCurrentUser, getCurrentUser());
    account.wireReturnFromEdit(showDashboard);
  });
}

async function showGameDetail(game) {
  await mountView("/views/game_view.html", () => {
    games.renderGameView(game, getCurrentUser(), {
      onBack: showDashboard,
      onAddPlayer: (game_id, username, registered) => api.addPlayer(game_id, username, registered),
      onRefresh: (game_id) => api.getGame(game_id),
      onLeaveGame: (game_id) => api.leaveGame(game_id),
      onStartGame: (game_id) => api.startGame(game_id),
      onAddScores: (game_id, scores) => api.addScores(game_id, scores),
      onFinishGame: (game_id) => api.finishGame(game_id),
      onReload: selectGame,
      showModal,
    });
  });
}

//---------------- Games -----------------

async function reloadGames() {
  await dashboard.loadGames(api, selectGame, getCurrentUser());
}

async function selectGame(game_id) {
  try {
    const game = await api.getGame(game_id);
    showGameDetail(game);
  } catch {
    console.log("Failed to load game");
  }
}

//---------------- Users ------------------

async function loadCurrentUser() {
  try {
    current_user = await api.me();
    showDashboard();
  } catch {
    showSignIn();
  }
}

//----------------- Init ------------------

async function initializeApp() {
  await loadGlobalUI();
  await loadCurrentUser();
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/service_worker.js");
}

initializeApp();
