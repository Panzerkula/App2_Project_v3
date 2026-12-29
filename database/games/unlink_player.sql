update game_players
set user_id = null
where game_id = $1
and user_id = $2;
