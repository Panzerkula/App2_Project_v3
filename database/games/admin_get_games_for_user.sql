select games.id, games.name, games.status, games.created_at,
  coalesce(
    json_agg(
      json_build_object('username', player_totals.username, 'total', player_totals.total)
      order by player_totals.id
    ) filter (where player_totals.id is not null),
    '[]'
  ) as players
from games
left join (
  select game_players.id, game_players.game_id, game_players.username,
    coalesce(sum(game_scores.score), 0) as total
  from game_players
  left join game_scores on game_scores.player_id = game_players.id
  group by game_players.id
) as player_totals on player_totals.game_id = games.id
where games.owner_id = $1
group by games.id
order by games.created_at desc;
