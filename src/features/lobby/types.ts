export type LobbyStatus = "waiting" | "in_progress" | "finished";
export type GameSessionStatus = "in_progress" | "finished";

export interface LobbyPlayer {
  id: string;
  userId: string;
  displayName: string;
  isReady: boolean;
  turnOrder: number;
  joinedAt: string;
}

export interface TurnEntry {
  id: string;
  playerId: string;
  turnNumber: number;
  roundNumber: number;
  points: number;
  createdAt: string;
}

export interface GameSession {
  id: string;
  status: GameSessionStatus;
  currentTurnPlayerId: string | null;
  currentTurnIndex: number;
  roundNumber: number;
  turnNumber: number;
  startedAt: string;
  finishedAt: string | null;
  turnEntries: TurnEntry[];
}

export interface LobbySnapshot {
  id: string;
  joinCode: string;
  hostUserId: string;
  status: LobbyStatus;
  players: LobbyPlayer[];
  gameSession: GameSession | null;
}

export interface CreateLobbyResult {
  lobbyId: string;
  joinCode: string;
  playerId: string;
}

export interface JoinLobbyResult {
  lobbyId: string;
  joinCode: string;
  playerId: string;
  gameSessionId: string | null;
}

export interface ScoreboardRow {
  playerId: string;
  displayName: string;
  turnOrder: number;
  totalPoints: number;
  lastTurnPoints: number | null;
  isCurrentTurn: boolean;
}
