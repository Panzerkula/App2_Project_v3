import { sanitize } from "../../modules/sanitize.mjs";

const REFRESH_MS = 5000;

function totalScore(player) {
  return player.scores.reduce((sum, s) => sum + s, 0);
}

function renderGameInfo(game, isOwner) {
  document.getElementById("game-name").textContent = `${game.name} (${game.status})`;
  document.getElementById("participant-note").hidden =
    isOwner || game.status === "finished";
  renderScoresTable(game);
}

export function renderGameView(game, currentUser, handlers) {
  // Only the owner can change the game, other participants just follow it
  const isOwner = game.ownerId === currentUser.id;

  renderGameInfo(game, isOwner);

  const waiting = document.getElementById("waiting-controls");
  const round = document.getElementById("round-controls");
  const finish = document.getElementById("finish-game-btn");

  if (waiting) waiting.hidden = !isOwner || game.status !== "waiting";
  if (round) round.hidden = !isOwner || game.status !== "started";
  if (finish) finish.hidden = game.status === "waiting";

  wireBack(handlers.onBack);

  if (!isOwner) {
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
  const headRow = document.getElementById("scores-head-row");
  const body = document.getElementById("scores-body");

  body.innerHTML = "";
  headRow.querySelectorAll(".round-col").forEach(el => el.remove());

  const rounds = game.players[0]?.scores.length || 0;
  const totalHeader = headRow.lastElementChild;

  for (let i = 0; i < rounds; i++) {
    const th = document.createElement("th");
    th.textContent = `Round ${i + 1}`;
    th.classList.add("round-col");
    headRow.insertBefore(th, totalHeader);
  }

  for (const player of game.players) {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${sanitize(player.username)}${player.userId ? "" : ` <span class="guest-tag">guest</span>`}</td>
      ${player.scores.map(s => `<td>${s}</td>`).join("")}
      <td><strong>${totalScore(player)}</strong></td>
    `;

    body.appendChild(tr);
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

function wireAddPlayer(gameId, h) {
  const input = document.getElementById("new-player-name");
  const output = document.getElementById("output");

  async function add(registered) {
    const username = input.value.trim();
    if (!username) return;

    try {
      await h.onAddPlayer(gameId, username, registered);
      h.onReload(gameId);
    } catch (err) {
      output.textContent = err.message;
    }
  }

  document.getElementById("add-user-btn")
    .addEventListener("click", () => add(true));
  document.getElementById("add-guest-btn")
    .addEventListener("click", () => add(false));
}

// Keeps an open game up to date for participants, until it is finished
// or they leave the view
function followGame(game, h) {
  const view = document.getElementById("scores-body");

  async function refresh() {
    if (!view.isConnected) return;

    if (!document.hidden) {
      try {
        const latest = await h.onRefresh(game.id);
        if (!view.isConnected) return;

        if (JSON.stringify(latest) !== JSON.stringify(game)) {
          Object.assign(game, latest);
          renderGameInfo(game, false);
        }
      } catch (err) {
        if (!view.isConnected) return;

        // Deleted game, or no longer a participant or logged in.
        // Anything else is likely a lost connection, so keep trying
        if ([401, 403, 404].includes(err.status)) {
          document.getElementById("output").textContent =
            "This game is no longer available";
          return;
        }
      }
    }

    scheduleRefresh();
  }

  function scheduleRefresh() {
    if (game.status !== "finished") setTimeout(refresh, REFRESH_MS);
  }

  scheduleRefresh();
}

function wireLeaveGame(game, h) {
  const btn = document.getElementById("leave-game-btn");
  btn.hidden = false;

  btn.addEventListener("click", async () => {
    const confirmed = await h.showModal({
      title: "Leave Game",
      message: game.status === "waiting"
        ? `Leave "${game.name}"? You will be removed from the player list.`
        : `Leave "${game.name}"? You will no longer see it, but your name and scores stay visible to the others.`,
      confirmText: "Leave"
    });

    if (!confirmed) return;

    try {
      await h.onLeaveGame(game.id);
      h.onBack();
    } catch (err) {
      document.getElementById("output").textContent = err.message;
    }
  });
}

function wireStartGame(gameId, h) {
  const btn = document.getElementById("start-game-btn");
  if (!btn) return;

  btn.addEventListener("click", async () => {
    const confirmed = await h.showModal({
      title: "Start Game",
      message: "Lock players?",
      confirmText: "Start"
    });

    if (!confirmed) return;

    await h.onStartGame(gameId);
    h.onReload(gameId);
  });
}

function wireAddRound(gameId, h) {
  document.getElementById("add-round-btn")
    .addEventListener("click", async () => {
      const inputs = document.querySelectorAll("#score-inputs input");

      const scores = [...inputs].map(input => ({
        username: input.dataset.user,
        score: Number(input.value || 0)
      }));

      await h.onAddScores(gameId, scores);
      h.onReload(gameId);
    });
}

function wireFinishGame(gameId, h) {
  const btn = document.getElementById("finish-game-btn");
  if (!btn) return;

  btn.addEventListener("click", async () => {
    const confirmed = await h.showModal({
      title: "Finish Game",
      message: "Finalize game?",
      confirmText: "Finish"
    });

    if (!confirmed) return;

    await h.onFinishGame(gameId);
    h.onBack();
  });
}

function wireBack(onBack) {
  const btn = document.getElementById("back-to-dashboard-btn");
  if (!btn) return;
  btn.addEventListener("click", onBack);
}