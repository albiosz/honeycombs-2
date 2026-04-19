create or replace function public.is_lobby_member(p_lobby_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.players
    where lobby_id = p_lobby_id
      and user_id = auth.uid()
  );
$$;

grant execute on function public.is_lobby_member(uuid) to authenticated;

drop policy if exists "Lobby members can view their lobbies" on public.lobbies;
create policy "Lobby members can view their lobbies"
on public.lobbies
for select
to authenticated
using (public.is_lobby_member(id));

drop policy if exists "Lobby members can view players in their lobbies" on public.players;
create policy "Lobby members can view players in their lobbies"
on public.players
for select
to authenticated
using (public.is_lobby_member(lobby_id));

drop policy if exists "Lobby members can view game sessions in their lobbies" on public.game_sessions;
create policy "Lobby members can view game sessions in their lobbies"
on public.game_sessions
for select
to authenticated
using (public.is_lobby_member(lobby_id));

drop policy if exists "Lobby members can view turn entries in their lobbies" on public.turn_entries;
create policy "Lobby members can view turn entries in their lobbies"
on public.turn_entries
for select
to authenticated
using (
  exists (
    select 1
    from public.game_sessions
    where game_sessions.id = turn_entries.game_session_id
      and public.is_lobby_member(game_sessions.lobby_id)
  )
);
