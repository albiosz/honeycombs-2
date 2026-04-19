create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.lobbies (
  id uuid primary key default gen_random_uuid(),
  join_code text not null unique,
  host_user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'waiting' check (status in ('waiting', 'in_progress', 'finished')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  lobby_id uuid not null references public.lobbies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 2 and 24),
  is_ready boolean not null default false,
  turn_order integer not null check (turn_order >= 0),
  joined_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (lobby_id, user_id),
  unique (lobby_id, turn_order)
);

create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  lobby_id uuid not null unique references public.lobbies(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress', 'finished')),
  current_turn_player_id uuid references public.players(id) on delete set null,
  current_turn_index integer not null default 0 check (current_turn_index >= 0),
  round_number integer not null default 1 check (round_number >= 1),
  turn_number integer not null default 1 check (turn_number >= 1),
  started_at timestamptz not null default timezone('utc', now()),
  finished_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.turn_entries (
  id uuid primary key default gen_random_uuid(),
  game_session_id uuid not null references public.game_sessions(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  turn_number integer not null check (turn_number >= 1),
  round_number integer not null check (round_number >= 1),
  points integer not null check (points between 0 and 99),
  created_at timestamptz not null default timezone('utc', now()),
  unique (game_session_id, turn_number)
);

create index if not exists players_lobby_id_idx on public.players (lobby_id);
create index if not exists players_user_id_idx on public.players (user_id);
create index if not exists game_sessions_lobby_id_idx on public.game_sessions (lobby_id);
create index if not exists turn_entries_game_session_id_idx on public.turn_entries (game_session_id);
create index if not exists turn_entries_player_id_idx on public.turn_entries (player_id);

drop trigger if exists set_lobbies_updated_at on public.lobbies;
create trigger set_lobbies_updated_at
before update on public.lobbies
for each row
execute function public.set_updated_at();

drop trigger if exists set_players_updated_at on public.players;
create trigger set_players_updated_at
before update on public.players
for each row
execute function public.set_updated_at();

drop trigger if exists set_game_sessions_updated_at on public.game_sessions;
create trigger set_game_sessions_updated_at
before update on public.game_sessions
for each row
execute function public.set_updated_at();

alter table public.lobbies enable row level security;
alter table public.players enable row level security;
alter table public.game_sessions enable row level security;
alter table public.turn_entries enable row level security;

create policy "Lobby members can view their lobbies"
on public.lobbies
for select
to authenticated
using (
  exists (
    select 1
    from public.players
    where players.lobby_id = lobbies.id
      and players.user_id = auth.uid()
  )
);

create policy "Lobby members can view players in their lobbies"
on public.players
for select
to authenticated
using (
  exists (
    select 1
    from public.players as lobby_players
    where lobby_players.lobby_id = players.lobby_id
      and lobby_players.user_id = auth.uid()
  )
);

create policy "Lobby members can view game sessions in their lobbies"
on public.game_sessions
for select
to authenticated
using (
  exists (
    select 1
    from public.players
    where players.lobby_id = game_sessions.lobby_id
      and players.user_id = auth.uid()
  )
);

create policy "Lobby members can view turn entries in their lobbies"
on public.turn_entries
for select
to authenticated
using (
  exists (
    select 1
    from public.game_sessions
    join public.players
      on players.lobby_id = game_sessions.lobby_id
    where game_sessions.id = turn_entries.game_session_id
      and players.user_id = auth.uid()
  )
);

create or replace function public.generate_join_code()
returns text
language plpgsql
as $$
declare
  generated_code text;
begin
  loop
    generated_code := upper(substring(encode(gen_random_bytes(4), 'hex') from 1 for 6));

    exit when not exists (
      select 1
      from public.lobbies
      where join_code = generated_code
    );
  end loop;

  return generated_code;
end;
$$;

create or replace function public.create_lobby(p_display_name text)
returns table (
  lobby_id uuid,
  join_code text,
  player_id uuid
)
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid;
  new_lobby_id uuid;
  new_join_code text;
  new_player_id uuid;
begin
  current_user_id := auth.uid();

  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  new_join_code := public.generate_join_code();

  insert into public.lobbies (join_code, host_user_id)
  values (new_join_code, current_user_id)
  returning id into new_lobby_id;

  insert into public.players (lobby_id, user_id, display_name, turn_order)
  values (new_lobby_id, current_user_id, trim(p_display_name), 0)
  returning id into new_player_id;

  return query
  select new_lobby_id, new_join_code, new_player_id;
end;
$$;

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
  where join_code = upper(trim(p_join_code));

  if target_lobby.id is null then
    raise exception 'Lobby not found';
  end if;

  select id
  into existing_player_id
  from public.players
  where lobby_id = target_lobby.id
    and user_id = current_user_id;

  select id
  into active_game_session_id
  from public.game_sessions
  where lobby_id = target_lobby.id;

  if existing_player_id is not null then
    update public.players
    set display_name = trim(p_display_name)
    where id = existing_player_id;

    return query
    select target_lobby.id, target_lobby.join_code, existing_player_id, active_game_session_id;
    return;
  end if;

  if target_lobby.status <> 'waiting' then
    raise exception 'Game already started';
  end if;

  select coalesce(max(turn_order) + 1, 0)
  into next_turn_order
  from public.players
  where lobby_id = target_lobby.id;

  insert into public.players (lobby_id, user_id, display_name, turn_order)
  values (target_lobby.id, current_user_id, trim(p_display_name), next_turn_order)
  returning id into existing_player_id;

  return query
  select target_lobby.id, target_lobby.join_code, existing_player_id, active_game_session_id;
end;
$$;

create or replace function public.set_player_ready(
  p_lobby_id uuid,
  p_is_ready boolean
)
returns public.players
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_player public.players%rowtype;
begin
  update public.players
  set is_ready = p_is_ready
  where lobby_id = p_lobby_id
    and user_id = auth.uid()
    and exists (
      select 1
      from public.lobbies
      where id = p_lobby_id
        and status = 'waiting'
    )
  returning * into updated_player;

  if updated_player.id is null then
    raise exception 'Unable to update ready state';
  end if;

  return updated_player;
end;
$$;

create or replace function public.reorder_players(
  p_lobby_id uuid,
  p_player_ids uuid[]
)
returns setof public.players
language plpgsql
security definer
set search_path = public
as $$
declare
  current_host_user_id uuid;
  expected_player_count integer;
  provided_player_count integer;
  reordered_player_id uuid;
  position_index integer;
begin
  select host_user_id
  into current_host_user_id
  from public.lobbies
  where id = p_lobby_id
    and status = 'waiting';

  if current_host_user_id is null then
    raise exception 'Lobby not found or already started';
  end if;

  if current_host_user_id <> auth.uid() then
    raise exception 'Only the host can reorder players';
  end if;

  select count(*)
  into expected_player_count
  from public.players
  where lobby_id = p_lobby_id;

  provided_player_count := coalesce(array_length(p_player_ids, 1), 0);

  if expected_player_count <> provided_player_count then
    raise exception 'Player list is incomplete';
  end if;

  for position_index in 1..provided_player_count loop
    reordered_player_id := p_player_ids[position_index];

    update public.players
    set turn_order = position_index - 1
    where id = reordered_player_id
      and lobby_id = p_lobby_id;
  end loop;

  return query
  select *
  from public.players
  where lobby_id = p_lobby_id
  order by turn_order asc;
end;
$$;

create or replace function public.start_game(p_lobby_id uuid)
returns public.game_sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  lobby_record public.lobbies%rowtype;
  first_player public.players%rowtype;
  ready_player_count integer;
  total_player_count integer;
  created_game_session public.game_sessions%rowtype;
begin
  select *
  into lobby_record
  from public.lobbies
  where id = p_lobby_id;

  if lobby_record.id is null then
    raise exception 'Lobby not found';
  end if;

  if lobby_record.host_user_id <> auth.uid() then
    raise exception 'Only the host can start the game';
  end if;

  if lobby_record.status <> 'waiting' then
    raise exception 'Lobby already started';
  end if;

  select count(*)
  into total_player_count
  from public.players
  where lobby_id = p_lobby_id;

  if total_player_count < 2 then
    raise exception 'At least two players are required';
  end if;

  select count(*)
  into ready_player_count
  from public.players
  where lobby_id = p_lobby_id
    and is_ready = true;

  if ready_player_count <> total_player_count then
    raise exception 'All players must be ready';
  end if;

  select *
  into first_player
  from public.players
  where lobby_id = p_lobby_id
  order by turn_order asc
  limit 1;

  update public.lobbies
  set status = 'in_progress'
  where id = p_lobby_id;

  insert into public.game_sessions (
    lobby_id,
    current_turn_player_id,
    current_turn_index,
    round_number,
    turn_number
  )
  values (
    p_lobby_id,
    first_player.id,
    0,
    1,
    1
  )
  returning * into created_game_session;

  return created_game_session;
end;
$$;

create or replace function public.submit_turn_score(
  p_game_session_id uuid,
  p_points integer
)
returns public.game_sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  game_record public.game_sessions%rowtype;
  lobby_record public.lobbies%rowtype;
  submitting_player public.players%rowtype;
  next_player public.players%rowtype;
  player_count integer;
  next_turn_index integer;
  next_round_number integer;
begin
  if p_points < 0 or p_points > 99 then
    raise exception 'Points must be between 0 and 99';
  end if;

  select *
  into game_record
  from public.game_sessions
  where id = p_game_session_id
  for update;

  if game_record.id is null then
    raise exception 'Game not found';
  end if;

  if game_record.status <> 'in_progress' then
    raise exception 'Game is not active';
  end if;

  select *
  into lobby_record
  from public.lobbies
  where id = game_record.lobby_id;

  select *
  into submitting_player
  from public.players
  where lobby_id = game_record.lobby_id
    and user_id = auth.uid();

  if submitting_player.id is null then
    raise exception 'Player not found in this lobby';
  end if;

  if submitting_player.id <> game_record.current_turn_player_id then
    raise exception 'It is not your turn';
  end if;

  insert into public.turn_entries (
    game_session_id,
    player_id,
    turn_number,
    round_number,
    points
  )
  values (
    game_record.id,
    submitting_player.id,
    game_record.turn_number,
    game_record.round_number,
    p_points
  );

  select count(*)
  into player_count
  from public.players
  where lobby_id = game_record.lobby_id;

  next_turn_index := (game_record.current_turn_index + 1) % player_count;

  if next_turn_index = 0 then
    next_round_number := game_record.round_number + 1;
  else
    next_round_number := game_record.round_number;
  end if;

  select *
  into next_player
  from public.players
  where lobby_id = game_record.lobby_id
    and turn_order = next_turn_index;

  update public.game_sessions
  set current_turn_player_id = next_player.id,
      current_turn_index = next_turn_index,
      round_number = next_round_number,
      turn_number = game_record.turn_number + 1
  where id = game_record.id
  returning * into game_record;

  return game_record;
end;
$$;

create or replace function public.end_game(p_game_session_id uuid)
returns public.game_sessions
language plpgsql
security definer
set search_path = public
as $$
declare
  game_record public.game_sessions%rowtype;
  lobby_record public.lobbies%rowtype;
begin
  select *
  into game_record
  from public.game_sessions
  where id = p_game_session_id;

  if game_record.id is null then
    raise exception 'Game not found';
  end if;

  select *
  into lobby_record
  from public.lobbies
  where id = game_record.lobby_id;

  if lobby_record.host_user_id <> auth.uid() then
    raise exception 'Only the host can end the game';
  end if;

  update public.lobbies
  set status = 'finished'
  where id = lobby_record.id;

  update public.game_sessions
  set status = 'finished',
      finished_at = timezone('utc', now())
  where id = game_record.id
  returning * into game_record;

  return game_record;
end;
$$;

grant execute on function public.create_lobby(text) to authenticated;
grant execute on function public.join_lobby(text, text) to authenticated;
grant execute on function public.set_player_ready(uuid, boolean) to authenticated;
grant execute on function public.reorder_players(uuid, uuid[]) to authenticated;
grant execute on function public.start_game(uuid) to authenticated;
grant execute on function public.submit_turn_score(uuid, integer) to authenticated;
grant execute on function public.end_game(uuid) to authenticated;

do $$
begin
  begin
    alter publication supabase_realtime add table public.lobbies;
  exception
    when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.players;
  exception
    when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.game_sessions;
  exception
    when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.turn_entries;
  exception
    when duplicate_object then null;
  end;
end
$$;
