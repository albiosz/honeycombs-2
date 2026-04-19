import { supabase } from "@/lib/supabase/client";
import type {
  CreateLobbyResult,
  GameSession,
  JoinLobbyResult,
  LobbyPlayer,
  LobbySnapshot,
  TurnEntry,
} from "./types";

interface CreateLobbyRpcRow {
  lobby_id: string;
  join_code: string;
  player_id: string;
}

interface JoinLobbyRpcRow {
  lobby_id: string;
  join_code: string;
  player_id: string;
  game_session_id: string | null;
}

interface PlayerRow {
  id: string;
  user_id: string;
  display_name: string;
  is_ready: boolean;
  turn_order: number;
  joined_at: string;
}

interface TurnEntryRow {
  id: string;
  player_id: string;
  turn_number: number;
  round_number: number;
  points: number;
  created_at: string;
}

interface GameSessionRow {
  id: string;
  status: "in_progress" | "finished";
  current_turn_player_id: string | null;
  current_turn_index: number;
  round_number: number;
  turn_number: number;
  started_at: string;
  finished_at: string | null;
  turn_entries?: TurnEntryRow[];
}

interface LobbySnapshotRow {
  id: string;
  join_code: string;
  host_user_id: string;
  status: "waiting" | "in_progress" | "finished";
  players?: PlayerRow[];
  game_sessions?: GameSessionRow[];
}

interface SupabaseAuthUser {
  id: string;
}

function normalizeJoinCode(joinCode: string) {
  return joinCode.trim().toUpperCase();
}

function mapPlayer(row: PlayerRow): LobbyPlayer {
  return {
    id: row.id,
    userId: row.user_id,
    displayName: row.display_name,
    isReady: row.is_ready,
    turnOrder: row.turn_order,
    joinedAt: row.joined_at,
  };
}

function mapTurnEntry(row: TurnEntryRow): TurnEntry {
  return {
    id: row.id,
    playerId: row.player_id,
    turnNumber: row.turn_number,
    roundNumber: row.round_number,
    points: row.points,
    createdAt: row.created_at,
  };
}

function mapGameSession(row: GameSessionRow): GameSession {
  return {
    id: row.id,
    status: row.status,
    currentTurnPlayerId: row.current_turn_player_id,
    currentTurnIndex: row.current_turn_index,
    roundNumber: row.round_number,
    turnNumber: row.turn_number,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    turnEntries: (row.turn_entries ?? [])
      .map(mapTurnEntry)
      .sort((left, right) => left.turnNumber - right.turnNumber),
  };
}

function mapLobbySnapshot(row: LobbySnapshotRow): LobbySnapshot {
  const players = (row.players ?? [])
    .map(mapPlayer)
    .sort((left, right) => left.turnOrder - right.turnOrder);
  const gameSession = row.game_sessions?.[0]
    ? mapGameSession(row.game_sessions[0])
    : null;

  return {
    id: row.id,
    joinCode: row.join_code,
    hostUserId: row.host_user_id,
    status: row.status,
    players,
    gameSession,
  };
}

function getRpcRow<T>(rows: T[] | null, emptyMessage: string) {
  const row = rows?.[0];

  if (!row) {
    throw new Error(emptyMessage);
  }

  return row;
}

export async function getCurrentUser() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) {
    throw error;
  }

  return user as SupabaseAuthUser | null;
}

export async function createLobby(displayName: string): Promise<CreateLobbyResult> {
  const { data, error } = await supabase.rpc("create_lobby", {
    p_display_name: displayName.trim(),
  });

  if (error) {
    throw error;
  }

  const row = getRpcRow(
    data as CreateLobbyRpcRow[] | null,
    "Unable to create lobby.",
  );

  return {
    lobbyId: row.lobby_id,
    joinCode: row.join_code,
    playerId: row.player_id,
  };
}

export async function joinLobby(args: {
  joinCode: string;
  displayName: string;
}): Promise<JoinLobbyResult> {
  const { data, error } = await supabase.rpc("join_lobby", {
    p_join_code: normalizeJoinCode(args.joinCode),
    p_display_name: args.displayName.trim(),
  });

  if (error) {
    throw error;
  }

  const row = getRpcRow(
    data as JoinLobbyRpcRow[] | null,
    "Unable to join lobby.",
  );

  return {
    lobbyId: row.lobby_id,
    joinCode: row.join_code,
    playerId: row.player_id,
    gameSessionId: row.game_session_id,
  };
}

export async function getLobbySnapshot(joinCode: string) {
  const { data, error } = await supabase
    .from("lobbies")
    .select(
      `
        id,
        join_code,
        host_user_id,
        status,
        players (
          id,
          user_id,
          display_name,
          is_ready,
          turn_order,
          joined_at
        ),
        game_sessions (
          id,
          status,
          current_turn_player_id,
          current_turn_index,
          round_number,
          turn_number,
          started_at,
          finished_at,
          turn_entries (
            id,
            player_id,
            turn_number,
            round_number,
            points,
            created_at
          )
        )
      `,
    )
    .eq("join_code", normalizeJoinCode(joinCode))
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return null;
  }

  return mapLobbySnapshot(data as unknown as LobbySnapshotRow);
}

export async function getGameSessionByJoinCode(joinCode: string) {
  const { data, error } = await supabase
    .from("game_sessions")
    .select(
      `
        id,
        status,
        current_turn_player_id,
        current_turn_index,
        round_number,
        turn_number,
        started_at,
        finished_at,
        lobbies!inner (
          join_code
        ),
        turn_entries (
          id,
          player_id,
          turn_number,
          round_number,
          points,
          created_at
        )
      `,
    )
    .eq("lobbies.join_code", normalizeJoinCode(joinCode))
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return null;
  }

  return mapGameSession(data as unknown as GameSessionRow);
}

export async function setPlayerReady(args: {
  lobbyId: string;
  isReady: boolean;
}) {
  const { error } = await supabase.rpc("set_player_ready", {
    p_lobby_id: args.lobbyId,
    p_is_ready: args.isReady,
  });

  if (error) {
    throw error;
  }
}

export async function reorderPlayers(args: {
  lobbyId: string;
  orderedPlayerIds: string[];
}) {
  const { error } = await supabase.rpc("reorder_players", {
    p_lobby_id: args.lobbyId,
    p_player_ids: args.orderedPlayerIds,
  });

  if (error) {
    throw error;
  }
}

export async function startGame(lobbyId: string) {
  const { data, error } = await supabase.rpc("start_game", {
    p_lobby_id: lobbyId,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function submitTurnScore(args: {
  gameSessionId: string;
  points: number;
}) {
  const { error } = await supabase.rpc("submit_turn_score", {
    p_game_session_id: args.gameSessionId,
    p_points: args.points,
  });

  if (error) {
    throw error;
  }
}

export async function endGame(gameSessionId: string) {
  const { error } = await supabase.rpc("end_game", {
    p_game_session_id: gameSessionId,
  });

  if (error) {
    throw error;
  }
}
