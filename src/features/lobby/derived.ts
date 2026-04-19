import type { LobbyPlayer, ScoreboardRow, TurnEntry } from "./types";

export function movePlayer(
  playerIds: string[],
  playerId: string,
  direction: "up" | "down",
) {
  const currentIndex = playerIds.indexOf(playerId);

  if (currentIndex === -1) {
    return playerIds;
  }

  const targetIndex =
    direction === "up" ? currentIndex - 1 : currentIndex + 1;

  if (targetIndex < 0 || targetIndex >= playerIds.length) {
    return playerIds;
  }

  const next = [...playerIds];
  const [movedPlayerId] = next.splice(currentIndex, 1);
  next.splice(targetIndex, 0, movedPlayerId);
  return next;
}

export function buildScoreboard(args: {
  players: LobbyPlayer[];
  turnEntries: TurnEntry[];
  currentTurnPlayerId: string | null;
}): ScoreboardRow[] {
  return args.players.map((player) => {
    const playerTurns = args.turnEntries.filter(
      (turnEntry) => turnEntry.playerId === player.id,
    );
    const lastTurn = playerTurns[playerTurns.length - 1] ?? null;

    return {
      playerId: player.id,
      displayName: player.displayName,
      turnOrder: player.turnOrder,
      totalPoints: playerTurns.reduce(
        (total, turnEntry) => total + turnEntry.points,
        0,
      ),
      lastTurnPoints: lastTurn?.points ?? null,
      isCurrentTurn: args.currentTurnPlayerId === player.id,
    };
  });
}
