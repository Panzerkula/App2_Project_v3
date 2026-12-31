delete from game_players
using games
where games.id = game_players.game_id
and games.status = 'waiting'
and game_players.game_id = $1
and game_players.user_id = $2;
