import { getGame, isPlayerInGame } from "./games.mjs";

// Must run before the other middleware in this file
export async function loadGame(req, res, next) {
  const game_id = Number(req.params.id);
  const game = Number.isInteger(game_id) ? await getGame(game_id) : null;

  if (!game) {
    return res.status(404).json({ error: "Game not found" });
  }

  req.game = game;
  next();
}

export function requirePlayer(req, res, next) {
  if (!isPlayerInGame(req.game, req.user.id)) {
    return res.status(403).json({ error: "Not part of this game" });
  }

  next();
}

// action completes the error message, e.g. "start game"
export function requireGameOwner(action) {
  return function (req, res, next) {
    if (req.game.ownerId !== req.user.id) {
      return res.status(403).json({ error: `Only owner can ${action}` });
    }

    next();
  };
}

export function requireStatus(status, error) {
  return function (req, res, next) {
    if (req.game.status !== status) {
      return res.status(409).json({ error });
    }

    next();
  };
}

export function forbidIfFinished(req, res, next) {
  if (req.game.status === "finished") {
    return res.status(409).json({ error: "Game already finished" });
  }

  next();
}

export function validatePlayerName(req, res, next) {
  const { username } = req.body;

  if (typeof username !== "string" || !username.trim()) {
    return res.status(400).json({ error: "Player name required" });
  }

  next();
}
