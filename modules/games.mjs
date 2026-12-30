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

  const players_by_id = new Map();

  for (const row of rows) {
    if (!row.player_id) continue;

    if (!players_by_id.has(row.player_id)) {
      players_by_id.set(row.player_id, {
        userId: row.user_id,
        username: row.username,
        scores: [],
      });
    }

    if (row.round_number !== null) {
      players_by_id.get(row.player_id).scores.push(row.score);
    }
  }

  game.players = Array.from(players_by_id.values());

  return game;
}

export function isPlayerInGame(game, user_id) {
  return game.players.some((player) => player.userId === user_id);
}

// Returns null if the game doesn't exist
export async function getGame(game_id) {
  const { rows } = await runSql("games", "get_game_full.sql", [game_id]);
  return buildGameFromRows(rows);
}

export async function getGamesForUser(user_id) {
  const { rows } = await runSql("games", "get_games_for_user.sql", [user_id]);
  return rows;
}

export async function createGame(owner, name) {
  const { rows } = await runSql("games", "create_game.sql", [
    owner.id,
    name || "Untitled Game",
  ]);
  const game_id = rows[0].id;

  await runSql("games", "add_game_owner_as_player.sql", [
    game_id,
    owner.id,
    owner.username,
  ]);

  return getGame(game_id);
}

// userId is null for guests
export async function addPlayer(game_id, user_id, username) {
  await runSql("games", "add_player.sql", [game_id, user_id, username]);
}

// Before the game starts the player is removed. After that their scores
// are kept for the others, as a guest no longer linked to the account
export async function leaveGame(game_id, user_id) {
  const removal_result = await runSql("games", "remove_waiting_player.sql", [game_id, user_id]);

  if (!removal_result.rowCount) {
    await runSql("games", "unlink_player.sql", [game_id, user_id]);
  }
}

export async function startGame(game_id) {
  await runSql("games", "start_game.sql", [game_id]);
}

export async function addRound(game_id, scores) {
  const round_result = await runSql("games", "get_next_round.sql", [game_id]);
  const round_number = round_result.rows[0].next_round;

  for (const { username, score } of scores) {
    const player_result = await runSql("games", "get_player_by_username.sql", [
      game_id,
      username,
    ]);

    const player = player_result.rows[0];
    if (!player) continue;

    await runSql("games", "insert_score.sql", [game_id, player.id, round_number, score]);
  }
}

export async function finishGame(game_id) {
  await runSql("games", "finish_game.sql", [game_id]);
}

// ---------- Admin ----------

export async function getAllGames() {
  const { rows } = await runSql("games", "admin_get_all.sql");
  return rows;
}

export async function getGamesOwnedBy(user_id) {
  const { rows } = await runSql("games", "admin_get_games_for_user.sql", [user_id]);
  return rows;
}

// Returns false if the game doesn't exist
export async function deleteGame(game_id) {
  const { rowCount: row_count } = await runSql("games", "delete_game.sql", [game_id]);
  return row_count > 0;
}
