select
  games.id as game_id,
  games.name,
  games.status,
  games.owner_id,
  games.created_at,
  games.started_at,
  games.finished_at,
  game_players.id as player_id,
  game_players.user_id,
  game_players.username,
  game_scores.round_number,
  game_scores.score
from games
left join game_players on game_players.game_id = games.id
left join game_scores on game_scores.player_id = game_players.id
where games.id = $1
order by game_players.id, game_scores.round_number;
