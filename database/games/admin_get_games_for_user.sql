select g.id, g.name, g.status, g.created_at,
  coalesce(
    json_agg(json_build_object('username', p.username, 'total', p.total) order by p.id)
      filter (where p.id is not null),
    '[]'
  ) as players
from games g
left join (
  select gp.id, gp.game_id, gp.username, coalesce(sum(gs.score), 0) as total
  from game_players gp
  left join game_scores gs on gs.player_id = gp.id
  group by gp.id
) p on p.game_id = g.id
where g.owner_id = $1
group by g.id
order by g.created_at desc;
