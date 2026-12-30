import { sanitize } from "../../modules/sanitize.mjs";

const REFRESH_MS = 5000;

function calculateTotalScore(player) {
  return player.scores.reduce((total, score) => total + score, 0);
}

function renderGameInfo(game, is_owner) {
  document.getElementById("game-name").textContent = `${game.name} (${game.status})`;
  document.getElementById("participant-note").hidden =
    is_owner || game.status === "finished";
  renderScoresTable(game);
}

export function renderGameView(game, current_user, handlers) {
  // Only the owner can change the game, other participants just follow it
  const is_owner = game.ownerId === current_user.id;

  renderGameInfo(game, is_owner);

  const waiting_controls = document.getElementById("waiting-controls");
  const round_controls = document.getElementById("round-controls");
  const finish_button = document.getElementById("finish-game-btn");

  if (waiting_controls) waiting_controls.hidden = !is_owner || game.status !== "waiting";
  if (round_controls) round_controls.hidden = !is_owner || game.status !== "started";
  if (finish_button) finish_button.hidden = game.status === "waiting";

  wireBack(handlers.onBack);

  if (!is_owner) {
    wireLeaveGame(game, handlers);
    followGame(game, handlers);
    return;
  }

  if (game.status === "waiting") {
    wireAddPlayer(game.id, handlers);
    wireStartGame(game.id, handlers);
  }

  if (game.status === "started") {
    renderRoundInputs(game);
    wireAddRound(game.id, handlers);
    wireFinishGame(game.id, handlers);
  }
}

function renderScoresTable(game) {
  const head_row = document.getElementById("scores-head-row");
  const scores_body = document.getElementById("scores-body");

  scores_body.innerHTML = "";
  head_row.querySelectorAll(".round-col").forEach(header_cell => header_cell.remove());

  const rounds = game.players[0]?.scores.length || 0;
  const total_header = head_row.lastElementChild;

  for (let round_index = 0; round_index < rounds; round_index++) {
    const header_cell = document.createElement("th");
    header_cell.textContent = `Round ${round_index + 1}`;
    header_cell.classList.add("round-col");
    head_row.insertBefore(header_cell, total_header);
  }

  for (const player of game.players) {
    const table_row = document.createElement("tr");

    table_row.innerHTML = `
      <td>${sanitize(player.username)}${player.userId ? "" : ` <span class="guest-tag">guest</span>`}</td>
      ${player.scores.map(score => `<td>${score}</td>`).join("")}
      <td><strong>${calculateTotalScore(player)}</strong></td>
    `;

    scores_body.appendChild(table_row);
  }
}

function renderRoundInputs(game) {
  const container = document.getElementById("score-inputs");
  container.innerHTML = "";

  for (const player of game.players) {
    const row = document.createElement("div");
    row.innerHTML = `
      <span>${sanitize(player.username)}</span>
      <input type="number" data-user="${sanitize(player.username)}" />
    `;
    container.appendChild(row);
  }
}

function wireAddPlayer(game_id, handlers) {
  const name_input = document.getElementById("new-player-name");
  const output = document.getElementById("output");

  async function addPlayer(registered) {
    const username = name_input.value.trim();
    if (!username) return;

    try {
      await handlers.onAddPlayer(game_id, username, registered);
      handlers.onReload(game_id);
    } catch (error) {
      output.textContent = error.message;
    }
  }

  document.getElementById("add-user-btn")
    .addEventListener("click", () => addPlayer(true));
  document.getElementById("add-guest-btn")
    .addEventListener("click", () => addPlayer(false));
}

// Keeps an open game up to date for participants, until it is finished
// or they leave the view
function followGame(game, handlers) {
  const scores_body = document.getElementById("scores-body");

  async function refreshGame() {
    if (!scores_body.isConnected) return;

    if (!document.hidden) {
      try {
        const latest_game = await handlers.onRefresh(game.id);
        if (!scores_body.isConnected) return;

        if (JSON.stringify(latest_game) !== JSON.stringify(game)) {
          Object.assign(game, latest_game);
          renderGameInfo(game, false);
        }
      } catch (error) {
        if (!scores_body.isConnected) return;

        // Deleted game, or no longer a participant or logged in.
        // Anything else is likely a lost connection, so keep trying
        if ([401, 403, 404].includes(error.status)) {
          document.getElementById("output").textContent =
            "This game is no longer available";
          return;
        }
      }
    }

    scheduleRefresh();
  }

  function scheduleRefresh() {
    if (game.status !== "finished") setTimeout(refreshGame, REFRESH_MS);
  }

  scheduleRefresh();
}

function wireLeaveGame(game, handlers) {
  const button = document.getElementById("leave-game-btn");
  button.hidden = false;

  button.addEventListener("click", async () => {
    const confirmed = await handlers.showModal({
      title: "Leave Game",
      message: game.status === "waiting"
        ? `Leave "${game.name}"? You will be removed from the player list.`
        : `Leave "${game.name}"? You will no longer see it, but your name and scores stay visible to the others.`,
      confirm_text: "Leave"
    });

    if (!confirmed) return;

    try {
      await handlers.onLeaveGame(game.id);
      handlers.onBack();
    } catch (error) {
      document.getElementById("output").textContent = error.message;
    }
  });
}

function wireStartGame(game_id, handlers) {
  const button = document.getElementById("start-game-btn");
  if (!button) return;

  button.addEventListener("click", async () => {
    const confirmed = await handlers.showModal({
      title: "Start Game",
      message: "Lock players?",
      confirm_text: "Start"
    });

    if (!confirmed) return;

    await handlers.onStartGame(game_id);
    handlers.onReload(game_id);
  });
}

function wireAddRound(game_id, handlers) {
  document.getElementById("add-round-btn")
    .addEventListener("click", async () => {
      const score_inputs = document.querySelectorAll("#score-inputs input");

      const scores = [...score_inputs].map(score_input => ({
        username: score_input.dataset.user,
        score: Number(score_input.value || 0)
      }));

      await handlers.onAddScores(game_id, scores);
      handlers.onReload(game_id);
    });
}

function wireFinishGame(game_id, handlers) {
  const button = document.getElementById("finish-game-btn");
  if (!button) return;

  button.addEventListener("click", async () => {
    const confirmed = await handlers.showModal({
      title: "Finish Game",
      message: "Finalize game?",
      confirm_text: "Finish"
    });

    if (!confirmed) return;

    await handlers.onFinishGame(game_id);
    handlers.onBack();
  });
}

function wireBack(onBack) {
  const button = document.getElementById("back-to-dashboard-btn");
  if (!button) return;
  button.addEventListener("click", onBack);
}