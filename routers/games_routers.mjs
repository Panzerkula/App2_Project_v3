import express from "express";
import { requireAuth } from "../modules/auth_middleware.mjs";
import { requireAdmin } from "../modules/admin_middleware.mjs";
import { validateRoundScores } from "../modules/scores_middleware.mjs";
import {
  forbidIfFinished,
  loadGame,
  requireGameOwner,
  requirePlayer,
  requireStatus,
  validatePlayerName,
} from "../modules/game_middleware.mjs";
import * as games from "../modules/games.mjs";
import { findUserByUsername } from "../modules/users.mjs";

const router = express.Router();

//------------------------ Create game --------------------------

router.post("/", requireAuth, async (req, res) => {
  const game = await games.createGame(req.user, req.body.name);
  res.status(201).json(game);
});

//----------------------- User get all --------------------------

router.get("/", requireAuth, async (req, res) => {
  res.json(await games.getGamesForUser(req.user.id));
});

//---------------------- Get game by id --------------------------

router.get("/:id", requireAuth, loadGame, requirePlayer, (req, res) => {
  res.json(req.game);
});

//------------------------ Add player --------------------------

router.post(
  "/:id/players",
  requireAuth,
  validatePlayerName,
  loadGame,
  requireGameOwner("add players"),
  requireStatus("waiting", "Cannot add players after game has started"),
  async (req, res) => {
    const { game } = req;
    let player = { id: null, username: req.body.username.trim() };

    if (req.body.registered === true) {
      const user = await findUserByUsername(player.username);

      if (!user)
        return res.status(404).json({ error: `No user named "${player.username}"` });

      if (games.isPlayerInGame(game, user.id))
        return res.status(409).json({ error: "Player already in game" });

      player = user;
    }

    try {
      await games.addPlayer(game.id, player.id, player.username);
    } catch (error) {
      // Unique constraint: the name is already used in this game
      if (error.code === "23505")
        return res.status(409).json({ error: "Player already in game" });
      throw error;
    }

    res.status(201).json(await games.getGame(game.id));
  },
);

//------------------------ Leave game --------------------------

router.delete(
  "/:id/players/me",
  requireAuth,
  loadGame,
  requirePlayer,
  async (req, res) => {
    if (req.game.ownerId === req.user.id)
      return res.status(409).json({ error: "Owner cannot leave the game" });

    await games.leaveGame(req.game.id, req.user.id);
    res.json({ success: true });
  },
);

//------------------------ Start game --------------------------

router.post(
  "/:id/start",
  requireAuth,
  loadGame,
  requireGameOwner("start game"),
  requireStatus("waiting", "Game already started"),
  async (req, res) => {
    await games.startGame(req.game.id);
    res.json(await games.getGame(req.game.id));
  },
);

//------------------------ Add scores --------------------------

router.post(
  "/:id/scores",
  requireAuth,
  validateRoundScores,
  loadGame,
  requireGameOwner("add scores"),
  requireStatus("started", "Game has not started yet"),
  async (req, res) => {
    await games.addRound(req.game.id, req.body.scores);
    res.json(await games.getGame(req.game.id));
  },
);

//------------------------ Finish game --------------------------

router.post(
  "/:id/finish",
  requireAuth,
  loadGame,
  requireGameOwner("finish game"),
  forbidIfFinished,
  async (req, res) => {
    await games.finishGame(req.game.id);
    res.json(await games.getGame(req.game.id));
  },
);

//------------------------ Admin get all -------------------------

router.get("/admin/games", requireAuth, requireAdmin, async (req, res) => {
  res.json(await games.getAllGames());
});

//------------------------ Admin get games for user -------------------------

router.get("/admin/users/:id/games", requireAuth, requireAdmin, async (req, res) => {
  const user_id = Number(req.params.id);

  if (!Number.isInteger(user_id))
    return res.status(404).json({ error: "User not found" });

  res.json(await games.getGamesOwnedBy(user_id));
});

//------------------------ Admin delete game -------------------------

router.delete("/admin/games/:id", requireAuth, requireAdmin, async (req, res) => {
  const game_id = Number(req.params.id);

  if (!Number.isInteger(game_id) || !(await games.deleteGame(game_id)))
    return res.status(404).json({ error: "Game not found" });

  res.json({ success: true });
});

//------------------------ Error handler -------------------------

// Express sends anything thrown in the routes above here
router.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ error: "Database error" });
});

export default router;
