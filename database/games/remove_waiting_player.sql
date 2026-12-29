delete from game_players gp
using games g
where g.id = gp.game_id
and g.status = 'waiting'
and gp.game_id = $1
and gp.user_id = $2;
