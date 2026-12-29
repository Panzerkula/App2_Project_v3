delete from session
where sess->'user'->>'id' = $1::text;
