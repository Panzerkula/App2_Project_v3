select distinct games.*, owners.username as owner_username
from games
join game_players on game_players.game_id = games.id
join users as owners on owners.id = games.owner_id
where game_players.user_id = $1
order by games.created_at desc;
