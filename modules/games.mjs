import { runSql } from "./sql.mjs";

function buildGameFromRows(rows) {
  if (!rows.length) return null;

  const game = {
    id: rows[0].game_id,
    ownerId: rows[0].owner_id,
    name: rows[0].name,
    status: rows[0].status,
    createdAt: rows[0].created_at,
    startedAt: rows[0].started_at,
    finishedAt: rows[0].finished_at,
    players: [],
  };

  const playerMap = new Map();

  for (const row of rows) {
    if (!row.player_id) continue;

    if (!playerMap.has(row.player_id)) {
      playerMap.set(row.player_id, {
        userId: row.user_id,
        username: row.username,
        scores: [],
      });
    }

    if (row.round_number !== null) {
      playerMap.get(row.player_id).scores.push(row.score);
    }
  }

  game.players = Array.from(playerMap.values());

  return game;
}

export function isPlayerInGame(game, userId) {
  return game.players.some((p) => p.userId === userId);
}

// Returns null if the game doesn't exist
export async function getGame(gameId) {
  const { rows } = await runSql("games", "get_game_full.sql", [gameId]);
  return buildGameFromRows(rows);
}

export async function getGamesForUser(userId) {
  const { rows } = await runSql("games", "get_games_for_user.sql", [userId]);
  return rows;
}

export async function createGame(owner, name) {
  const { rows } = await runSql("games", "create_game.sql", [
    owner.id,
    name || "Untitled Game",
  ]);
  const gameId = rows[0].id;

  await runSql("games", "add_game_owner_as_player.sql", [
    gameId,
    owner.id,
    owner.username,
  ]);

  return getGame(gameId);
}

// userId is null for guests
export async function addPlayer(gameId, userId, username) {
  await runSql("games", "add_player.sql", [gameId, userId, username]);
}

// Before the game starts the player is removed. After that their scores
// are kept for the others, as a guest no longer linked to the account
export async function leaveGame(gameId, userId) {
  const removed = await runSql("games", "remove_waiting_player.sql", [gameId, userId]);

  if (!removed.rowCount) {
    await runSql("games", "unlink_player.sql", [gameId, userId]);
  }
}

export async function startGame(gameId) {
  await runSql("games", "start_game.sql", [gameId]);
}

export async function addRound(gameId, scores) {
  const roundResult = await runSql("games", "get_next_round.sql", [gameId]);
  const roundNumber = roundResult.rows[0].next_round;

  for (const { username, score } of scores) {
    const playerResult = await runSql("games", "get_player_by_username.sql", [
      gameId,
      username,
    ]);

    const player = playerResult.rows[0];
    if (!player) continue;

    await runSql("games", "insert_score.sql", [gameId, player.id, roundNumber, score]);
  }
}

export async function finishGame(gameId) {
  await runSql("games", "finish_game.sql", [gameId]);
}

// ---------- Admin ----------

export async function getAllGames() {
  const { rows } = await runSql("games", "admin_get_all.sql");
  return rows;
}

export async function getGamesOwnedBy(userId) {
  const { rows } = await runSql("games", "admin_get_games_for_user.sql", [userId]);
  return rows;
}

// Returns false if the game doesn't exist
export async function deleteGame(gameId) {
  const { rowCount } = await runSql("games", "delete_game.sql", [gameId]);
  return rowCount > 0;
}
