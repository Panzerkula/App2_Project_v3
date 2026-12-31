select users.id, users.username, users.mail, users.role, users.created_at,
  count(games.id)::int as game_count
from users
left join games on games.owner_id = users.id
group by users.id
order by lower(users.username);
