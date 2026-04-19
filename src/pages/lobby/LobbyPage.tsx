import { Button, ButtonLink } from "@/components/ui/button/button";
import { Input } from "@/components/ui/input";
import { movePlayer } from "@/features/lobby/derived";
import {
  useCurrentUserQuery,
  useJoinLobbyMutation,
  useLobbyRealtime,
  useLobbySnapshotQuery,
  useReorderPlayersMutation,
  useSetPlayerReadyMutation,
  useStartGameMutation,
} from "@/features/lobby/hooks";
import {
  getStoredPlayerName,
  setStoredPlayerName,
} from "@/features/lobby/storage";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

export default function LobbyPage() {
  const navigate = useNavigate();
  const params = useParams();
  const joinCode = params.joinCode ?? "";
  const normalizedJoinCode = joinCode.toUpperCase();
  const [displayName, setDisplayName] = useState(getStoredPlayerName());
  const [shareFeedback, setShareFeedback] = useState("");

  const currentUserQuery = useCurrentUserQuery();
  const lobbyQuery = useLobbySnapshotQuery(normalizedJoinCode, {
    refetchInterval: 1500,
  });
  const joinLobbyMutation = useJoinLobbyMutation();
  const setPlayerReadyMutation = useSetPlayerReadyMutation(normalizedJoinCode);
  const reorderPlayersMutation = useReorderPlayersMutation(normalizedJoinCode);
  const startGameMutation = useStartGameMutation(normalizedJoinCode);

  const lobby = lobbyQuery.data;
  const currentUserId = currentUserQuery.data?.id ?? null;
  const currentPlayer =
    lobby?.players.find((player) => player.userId === currentUserId) ?? null;
  const isHost = lobby?.hostUserId === currentUserId;
  const allPlayersReady =
    lobby?.players.length !== 0 &&
    (lobby?.players.every((player) => player.isReady) ?? false);

  useLobbyRealtime({
    joinCode: normalizedJoinCode,
    lobbyId: lobby?.id,
    gameSessionId: lobby?.gameSession?.id,
  });

  useEffect(() => {
    if (lobby?.status === "in_progress") {
      navigate(`/lobby/${lobby.joinCode}/game`, { replace: true });
    }

    if (lobby?.status === "finished") {
      navigate(`/lobby/${lobby.joinCode}/results`, { replace: true });
    }
  }, [lobby, navigate]);

  async function handleJoinLobby() {
    const trimmedDisplayName = displayName.trim();

    if (!trimmedDisplayName) {
      return;
    }

    setStoredPlayerName(trimmedDisplayName);

    try {
      await joinLobbyMutation.mutateAsync({
        joinCode: normalizedJoinCode,
        displayName: trimmedDisplayName,
      });

      await lobbyQuery.refetch();
    } catch {
      return;
    }
  }

  async function handleShareLobby() {
    const shareUrl = window.location.href;

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareFeedback("Lobby link copied.");
      window.setTimeout(() => setShareFeedback(""), 2000);
    } catch {
      setShareFeedback("Clipboard unavailable on this device.");
      window.setTimeout(() => setShareFeedback(""), 2000);
    }
  }

  if (currentUserQuery.isPending || lobbyQuery.isPending) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="text-center">
          <p className="text-muted-foreground text-sm uppercase tracking-[0.3em]">
            Lobby
          </p>
          <h1 className="mt-3 text-2xl font-semibold">Loading players</h1>
        </div>
      </main>
    );
  }

  if (currentUserQuery.isError || lobbyQuery.isError) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="bg-card text-card-foreground w-full max-w-md rounded-2xl border p-6 shadow-sm">
          <h1 className="text-xl font-semibold">Lobby unavailable</h1>
          <p className="text-muted-foreground mt-3 text-sm leading-6">
            {getErrorMessage(
              currentUserQuery.error ?? lobbyQuery.error,
              "The lobby could not be loaded.",
            )}
          </p>
          <ButtonLink className="mt-6 w-full" to="/">
            Back home
          </ButtonLink>
        </div>
      </main>
    );
  }

  if (!lobby || !currentPlayer) {
    return (
      <main className="from-background via-background to-muted min-h-screen bg-linear-to-b px-6 py-12">
        <section className="mx-auto flex max-w-xl flex-col gap-6">
          <div className="space-y-3">
            <p className="text-muted-foreground text-sm font-medium uppercase tracking-[0.3em]">
              Join lobby
            </p>
            <h1 className="text-4xl font-semibold tracking-tight">
              Join {normalizedJoinCode}
            </h1>
            <p className="text-muted-foreground text-base leading-7">
              Enter your name to take a seat in this Honeycombs game.
            </p>
          </div>

          <div className="bg-card text-card-foreground rounded-3xl border p-6 shadow-sm">
            <label className="text-sm font-medium" htmlFor="display-name">
              Display name
            </label>
            <Input
              id="display-name"
              className="mt-2"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="Your name"
              maxLength={24}
            />

            {joinLobbyMutation.isError ? (
              <p className="text-destructive mt-3 text-sm">
                {getErrorMessage(
                  joinLobbyMutation.error,
                  "The lobby could not be joined.",
                )}
              </p>
            ) : null}

            <Button
              className="mt-6 w-full"
              disabled={!displayName.trim() || joinLobbyMutation.isPending}
              onClick={() => void handleJoinLobby()}
            >
              {joinLobbyMutation.isPending ? "Joining..." : "Join lobby"}
            </Button>
          </div>
        </section>
      </main>
    );
  }

  const orderedPlayerIds = lobby.players.map((player) => player.id);

  return (
    <main className="from-background via-background to-muted min-h-screen bg-linear-to-b px-6 py-12">
      <section className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <p className="text-muted-foreground text-sm font-medium uppercase tracking-[0.3em]">
              Honeycombs lobby
            </p>
            <div>
              <h1 className="text-4xl font-semibold tracking-tight">
                Code {lobby.joinCode}
              </h1>
              <p className="text-muted-foreground mt-2 max-w-2xl text-base leading-7">
                Everyone joins, marks themselves ready, and the host starts the
                game once the table is set.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:items-end">
            <Button variant="outline" onClick={() => void handleShareLobby()}>
              Copy invite link
            </Button>
            {shareFeedback ? (
              <p className="text-muted-foreground text-sm">{shareFeedback}</p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.3fr_0.9fr]">
          <section className="bg-card text-card-foreground rounded-3xl border p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold">Players</h2>
                <p className="text-muted-foreground mt-2 text-sm leading-6">
                  Host can adjust the order before the game begins.
                </p>
              </div>
              <span className="bg-muted rounded-full px-3 py-1 text-sm font-medium">
                {lobby.players.length} seated
              </span>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              {lobby.players.map((player, index) => {
                const isCurrentPlayer = player.id === currentPlayer.id;
                const canMoveUp = isHost && index > 0;
                const canMoveDown =
                  isHost && index < lobby.players.length - 1;

                return (
                  <article
                    key={player.id}
                    className="bg-background rounded-2xl border p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="bg-primary/10 text-primary rounded-full px-2 py-1 text-xs font-semibold">
                            {player.turnOrder + 1}
                          </span>
                          <h3 className="text-lg font-semibold">
                            {player.displayName}
                          </h3>
                          {player.userId === lobby.hostUserId ? (
                            <span className="text-muted-foreground text-sm">
                              host
                            </span>
                          ) : null}
                          {isCurrentPlayer ? (
                            <span className="text-muted-foreground text-sm">
                              you
                            </span>
                          ) : null}
                        </div>
                        <p className="text-muted-foreground mt-2 text-sm">
                          {player.isReady ? "Ready to play" : "Waiting to ready up"}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={
                            player.isReady
                              ? "rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700"
                              : "bg-muted text-muted-foreground rounded-full px-3 py-1 text-sm font-medium"
                          }
                        >
                          {player.isReady ? "Ready" : "Not ready"}
                        </span>

                        {isHost ? (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={!canMoveUp || reorderPlayersMutation.isPending}
                              onClick={() =>
                                reorderPlayersMutation.mutate({
                                  lobbyId: lobby.id,
                                  orderedPlayerIds: movePlayer(
                                    orderedPlayerIds,
                                    player.id,
                                    "up",
                                  ),
                                })
                              }
                            >
                              Up
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={
                                !canMoveDown || reorderPlayersMutation.isPending
                              }
                              onClick={() =>
                                reorderPlayersMutation.mutate({
                                  lobbyId: lobby.id,
                                  orderedPlayerIds: movePlayer(
                                    orderedPlayerIds,
                                    player.id,
                                    "down",
                                  ),
                                })
                              }
                            >
                              Down
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="flex flex-col gap-6">
            <div className="bg-card text-card-foreground rounded-3xl border p-6 shadow-sm">
              <h2 className="text-2xl font-semibold">Your seat</h2>
              <p className="text-muted-foreground mt-2 text-sm leading-6">
                You are currently playing as {currentPlayer.displayName}.
              </p>

              <Button
                className="mt-6 w-full"
                disabled={setPlayerReadyMutation.isPending}
                variant={currentPlayer.isReady ? "secondary" : "default"}
                onClick={() =>
                  setPlayerReadyMutation.mutate({
                    lobbyId: lobby.id,
                    isReady: !currentPlayer.isReady,
                  })
                }
              >
                {setPlayerReadyMutation.isPending
                  ? "Saving..."
                  : currentPlayer.isReady
                    ? "Mark not ready"
                    : "Mark ready"}
              </Button>

              {setPlayerReadyMutation.isError ? (
                <p className="text-destructive mt-3 text-sm">
                  {getErrorMessage(
                    setPlayerReadyMutation.error,
                    "Ready state could not be updated.",
                  )}
                </p>
              ) : null}
            </div>

            <div className="bg-card text-card-foreground rounded-3xl border p-6 shadow-sm">
              <h2 className="text-2xl font-semibold">Start game</h2>
              <p className="text-muted-foreground mt-2 text-sm leading-6">
                Only the host can start. Everyone must be ready first.
              </p>

              <div className="mt-4 space-y-2 text-sm">
                <p>
                  Players: <span className="font-semibold">{lobby.players.length}</span>
                </p>
                <p>
                  All ready:{" "}
                  <span className="font-semibold">
                    {allPlayersReady ? "Yes" : "No"}
                  </span>
                </p>
              </div>

              {isHost ? (
                <Button
                  className="mt-6 w-full"
                  disabled={
                    !allPlayersReady ||
                    lobby.players.length < 2 ||
                    startGameMutation.isPending
                  }
                  onClick={async () => {
                    try {
                      await startGameMutation.mutateAsync(lobby.id);
                      navigate(`/lobby/${lobby.joinCode}/game`);
                    } catch {
                      return;
                    }
                  }}
                >
                  {startGameMutation.isPending ? "Starting..." : "Start game"}
                </Button>
              ) : (
                <div className="bg-muted mt-6 rounded-2xl p-4 text-sm">
                  Waiting for the host to start the game.
                </div>
              )}

              {startGameMutation.isError ? (
                <p className="text-destructive mt-3 text-sm">
                  {getErrorMessage(
                    startGameMutation.error,
                    "Game could not be started.",
                  )}
                </p>
              ) : null}
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
