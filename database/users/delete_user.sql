-- Scores in other people's games are kept, but without the deleted user's name
with anonymised as (
  update game_players
  set username = 'Deleted user ' || id
  where user_id = $1
)
delete from users
where id = $1;
