select id, username
from users
where lower(username) = lower($1)
order by username = $1 desc
limit 2;
