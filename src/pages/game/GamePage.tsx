import { Button, ButtonLink } from "@/components/ui/button/button";
import { Input } from "@/components/ui/input";
import { buildScoreboard } from "@/features/lobby/derived";
import {
  useCurrentUserQuery,
  useEndGameMutation,
  useGameSessionQuery,
  useLobbyRealtime,
  useLobbySnapshotQuery,
  useSubmitTurnScoreMutation,
} from "@/features/lobby/hooks";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

export default function GamePage() {
  const navigate = useNavigate();
  const params = useParams();
  const joinCode = params.joinCode ?? "";
  const normalizedJoinCode = joinCode.toUpperCase();
  const [scoreInput, setScoreInput] = useState("");

  const currentUserQuery = useCurrentUserQuery();
  const lobbyQuery = useLobbySnapshotQuery(normalizedJoinCode, {
    refetchInterval: 1500,
  });
  const directGameSessionQuery = useGameSessionQuery(normalizedJoinCode, {
    enabled: lobbyQuery.data?.status === "in_progress",
    refetchInterval: 1500,
  });
  const submitTurnScoreMutation = useSubmitTurnScoreMutation(normalizedJoinCode);
  const endGameMutation = useEndGameMutation(normalizedJoinCode);

  const lobby = lobbyQuery.data;
  const currentUserId = currentUserQuery.data?.id ?? null;
  const gameSession = lobby?.gameSession ?? directGameSessionQuery.data ?? null;
  const currentPlayer =
    lobby?.players.find((player) => player.userId === currentUserId) ?? null;
  const activePlayer =
    lobby?.players.find(
      (player) => player.id === gameSession?.currentTurnPlayerId,
    ) ?? null;
  const isHost = currentUserId === lobby?.hostUserId;
  const isActivePlayer = activePlayer?.userId === currentUserId;
  const scoreboard = buildScoreboard({
    players: lobby?.players ?? [],
    turnEntries: gameSession?.turnEntries ?? [],
    currentTurnPlayerId: gameSession?.currentTurnPlayerId ?? null,
  });

  useLobbyRealtime({
    joinCode: normalizedJoinCode,
    lobbyId: lobby?.id,
    gameSessionId: gameSession?.id,
  });

  useEffect(() => {
    if (lobby?.status === "waiting") {
      navigate(`/lobby/${normalizedJoinCode}`, { replace: true });
    }

    if (lobby?.status === "finished") {
      navigate(`/lobby/${normalizedJoinCode}/results`, { replace: true });
    }
  }, [lobby?.status, navigate, normalizedJoinCode]);

  useEffect(() => {
    if (lobby?.status !== "in_progress" || gameSession) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      void lobbyQuery.refetch();
      void directGameSessionQuery.refetch();
    }, 500);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [directGameSessionQuery, gameSession, lobby?.status, lobbyQuery]);

  async function handleSubmitScore() {
    if (!gameSession) {
      return;
    }

    const points = Number(scoreInput);

    if (!Number.isInteger(points) || points < 0 || points > 99) {
      return;
    }

    try {
      await submitTurnScoreMutation.mutateAsync({
        gameSessionId: gameSession.id,
        points,
      });

      setScoreInput("");
    } catch {
      return;
    }
  }

  if (currentUserQuery.isPending || lobbyQuery.isPending) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="text-center">
          <p className="text-muted-foreground text-sm uppercase tracking-[0.3em]">
            Game
          </p>
          <h1 className="mt-3 text-2xl font-semibold">Loading game table</h1>
        </div>
      </main>
    );
  }

  if (currentUserQuery.isError || lobbyQuery.isError || !lobby) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="bg-card text-card-foreground w-full max-w-md rounded-2xl border p-6 shadow-sm">
          <h1 className="text-xl font-semibold">Game unavailable</h1>
          <p className="text-muted-foreground mt-3 text-sm leading-6">
            {getErrorMessage(
              currentUserQuery.error ?? lobbyQuery.error,
              "The game session could not be loaded.",
            )}
          </p>
          <ButtonLink className="mt-6 w-full" to={`/lobby/${normalizedJoinCode}`}>
            Back to lobby
          </ButtonLink>
        </div>
      </main>
    );
  }

  if (!gameSession) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="bg-card text-card-foreground w-full max-w-md rounded-2xl border p-6 text-center shadow-sm">
          <h1 className="text-xl font-semibold">Starting game</h1>
          <p className="text-muted-foreground mt-3 text-sm leading-6">
            The game session is being prepared. This should only take a moment.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="from-background via-background to-muted min-h-screen bg-linear-to-b px-6 py-12">
      <section className="mx-auto flex max-w-5xl flex-col gap-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <p className="text-muted-foreground text-sm font-medium uppercase tracking-[0.3em]">
              The Great Hive
            </p>
            <div>
              <h1 className="text-4xl font-semibold tracking-tight">
                Round {gameSession.roundNumber}
              </h1>
              <p className="text-muted-foreground mt-2 text-base leading-7">
                Lobby {lobby.joinCode}. Everyone sees the same current player and
                live score totals.
              </p>
            </div>
          </div>

          {isHost ? (
            <Button
              variant="outline"
              disabled={endGameMutation.isPending}
              onClick={async () => {
                try {
                  await endGameMutation.mutateAsync(gameSession.id);
                } catch {
                  return;
                }
              }}
            >
              {endGameMutation.isPending ? "Ending..." : "End game"}
            </Button>
          ) : null}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="flex flex-col gap-6">
            <div className="bg-card text-card-foreground rounded-3xl border p-6 shadow-sm">
              <h2 className="text-2xl font-semibold">Current turn</h2>
              <div className="mt-4 rounded-2xl border bg-amber-50 p-5">
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-amber-700">
                  Active player
                </p>
                <h3 className="mt-2 text-3xl font-semibold text-amber-950">
                  {activePlayer?.displayName ?? "Waiting..."}
                </h3>
                <p className="mt-3 text-sm text-amber-800">
                  Turn {gameSession.turnNumber}
                </p>
              </div>
            </div>

            <div className="bg-card text-card-foreground rounded-3xl border p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-semibold">Scoreboard</h2>
                <span className="bg-muted rounded-full px-3 py-1 text-sm font-medium">
                  {scoreboard.length} players
                </span>
              </div>

              <div className="mt-6 flex flex-col gap-3">
                {scoreboard.map((row) => (
                  <article
                    key={row.playerId}
                    className={
                      row.isCurrentTurn
                        ? "rounded-2xl border border-amber-200 bg-amber-50 p-4"
                        : "bg-background rounded-2xl border p-4"
                    }
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h3 className="text-lg font-semibold">{row.displayName}</h3>
                        <p className="text-muted-foreground mt-1 text-sm">
                          Order {row.turnOrder + 1}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-3xl font-semibold">{row.totalPoints}</p>
                        <p className="text-muted-foreground mt-1 text-sm">
                          Last turn:{" "}
                          {row.lastTurnPoints === null ? "—" : row.lastTurnPoints}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-6">
            <div className="bg-card text-card-foreground rounded-3xl border p-6 shadow-sm">
              <h2 className="text-2xl font-semibold">Submit score</h2>
              <p className="text-muted-foreground mt-2 text-sm leading-6">
                {isActivePlayer
                  ? `It's your turn, ${currentPlayer?.displayName ?? "player"}.`
                  : `Waiting for ${activePlayer?.displayName ?? "the active player"} to enter points.`}
              </p>

              {isActivePlayer ? (
                <>
                  <label className="mt-6 block text-sm font-medium" htmlFor="score-input">
                    Points earned this turn
                  </label>
                  <Input
                    id="score-input"
                    className="mt-2"
                    inputMode="numeric"
                    value={scoreInput}
                    onChange={(event) => setScoreInput(event.target.value)}
                    placeholder="0"
                  />

                  <div className="mt-4 flex flex-wrap gap-2">
                    {[0, 1, 5, 8, 10].map((quickValue) => (
                      <Button
                        key={quickValue}
                        size="sm"
                        variant="outline"
                        onClick={() => setScoreInput(String(quickValue))}
                      >
                        {quickValue}
                      </Button>
                    ))}
                  </div>

                  <Button
                    className="mt-6 w-full"
                    disabled={
                      submitTurnScoreMutation.isPending ||
                      !/^\d+$/.test(scoreInput) ||
                      Number(scoreInput) > 99
                    }
                    onClick={() => void handleSubmitScore()}
                  >
                    {submitTurnScoreMutation.isPending
                      ? "Saving..."
                      : "Save turn score"}
                  </Button>
                </>
              ) : (
                <div className="bg-muted mt-6 rounded-2xl p-4 text-sm">
                  Your phone stays in sync automatically while the active player
                  submits their result.
                </div>
              )}

              {submitTurnScoreMutation.isError ? (
                <p className="text-destructive mt-3 text-sm">
                  {getErrorMessage(
                    submitTurnScoreMutation.error,
                    "The score could not be submitted.",
                  )}
                </p>
              ) : null}

              {endGameMutation.isError ? (
                <p className="text-destructive mt-3 text-sm">
                  {getErrorMessage(
                    endGameMutation.error,
                    "The game could not be ended.",
                  )}
                </p>
              ) : null}
            </div>

            <div className="bg-card text-card-foreground rounded-3xl border p-6 shadow-sm">
              <h2 className="text-2xl font-semibold">Turn history</h2>
              <div className="mt-4 flex flex-col gap-3">
                {gameSession.turnEntries.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    No turns recorded yet.
                  </p>
                ) : (
                  gameSession.turnEntries
                    .slice()
                    .reverse()
                    .map((turnEntry) => {
                      const player = lobby.players.find(
                        (candidate) => candidate.id === turnEntry.playerId,
                      );

                      return (
                        <article
                          key={turnEntry.id}
                          className="bg-background rounded-2xl border p-4"
                        >
                          <div className="flex items-center justify-between gap-4">
                            <div>
                              <h3 className="font-semibold">
                                {player?.displayName ?? "Unknown player"}
                              </h3>
                              <p className="text-muted-foreground mt-1 text-sm">
                                Round {turnEntry.roundNumber}, turn {turnEntry.turnNumber}
                              </p>
                            </div>
                            <p className="text-2xl font-semibold">
                              +{turnEntry.points}
                            </p>
                          </div>
                        </article>
                      );
                    })
                )}
              </div>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
