create or replace function public.join_lobby(
  p_join_code text,
  p_display_name text
)
returns table (
  lobby_id uuid,
  join_code text,
  player_id uuid,
  game_session_id uuid
)
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid;
  target_lobby public.lobbies%rowtype;
  existing_player_id uuid;
  next_turn_order integer;
  active_game_session_id uuid;
begin
  current_user_id := auth.uid();

  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  select *
  into target_lobby
  from public.lobbies
  where public.lobbies.join_code = upper(trim(p_join_code));

  if target_lobby.id is null then
    raise exception 'Lobby not found';
  end if;

  select public.players.id
  into existing_player_id
  from public.players
  where public.players.lobby_id = target_lobby.id
    and public.players.user_id = current_user_id;

  select public.game_sessions.id
  into active_game_session_id
  from public.game_sessions
  where public.game_sessions.lobby_id = target_lobby.id;

  if existing_player_id is not null then
    update public.players
    set display_name = trim(p_display_name)
    where public.players.id = existing_player_id;

    return query
    select
      target_lobby.id,
      target_lobby.join_code,
      existing_player_id,
      active_game_session_id;
    return;
  end if;

  if target_lobby.status <> 'waiting' then
    raise exception 'Game already started';
  end if;

  select coalesce(max(public.players.turn_order) + 1, 0)
  into next_turn_order
  from public.players
  where public.players.lobby_id = target_lobby.id;

  insert into public.players (lobby_id, user_id, display_name, turn_order)
  values (target_lobby.id, current_user_id, trim(p_display_name), next_turn_order)
  returning public.players.id into existing_player_id;

  return query
  select
    target_lobby.id,
    target_lobby.join_code,
    existing_player_id,
    active_game_session_id;
end;
$$;
