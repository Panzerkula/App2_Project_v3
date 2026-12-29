select distinct g.*, o.username as owner_username
from games g
join game_players gp on gp.game_id = g.id
join users o on o.id = g.owner_id
where gp.user_id = $1
order by g.created_at desc;
