select u.id, u.username, u.mail, u.role, u.created_at,
  count(g.id)::int as game_count
from users u
left join games g on g.owner_id = u.id
group by u.id
order by lower(u.username);
