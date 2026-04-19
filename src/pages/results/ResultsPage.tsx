import { ButtonLink } from "@/components/ui/button/button";
import { buildScoreboard } from "@/features/lobby/derived";
import {
  useCurrentUserQuery,
  useGameSessionQuery,
  useLobbyRealtime,
  useLobbySnapshotQuery,
} from "@/features/lobby/hooks";
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router";

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

export default function ResultsPage() {
  const navigate = useNavigate();
  const params = useParams();
  const joinCode = params.joinCode ?? "";
  const normalizedJoinCode = joinCode.toUpperCase();

  const currentUserQuery = useCurrentUserQuery();
  const lobbyQuery = useLobbySnapshotQuery(normalizedJoinCode, {
    refetchInterval: 1500,
  });
  const directGameSessionQuery = useGameSessionQuery(normalizedJoinCode, {
    enabled:
      lobbyQuery.data?.status === "finished" ||
      lobbyQuery.data?.status === "in_progress",
    refetchInterval: 1500,
  });

  const lobby = lobbyQuery.data;
  const gameSession = lobby?.gameSession ?? directGameSessionQuery.data ?? null;
  const scoreboard = buildScoreboard({
    players: lobby?.players ?? [],
    turnEntries: gameSession?.turnEntries ?? [],
    currentTurnPlayerId: null,
  }).sort((left, right) => right.totalPoints - left.totalPoints);

  useLobbyRealtime({
    joinCode: normalizedJoinCode,
    lobbyId: lobby?.id,
    gameSessionId: gameSession?.id,
  });

  useEffect(() => {
    if (lobby?.status === "waiting") {
      navigate(`/lobby/${normalizedJoinCode}`, { replace: true });
    }

    if (lobby?.status === "in_progress") {
      navigate(`/lobby/${normalizedJoinCode}/game`, { replace: true });
    }
  }, [lobby?.status, navigate, normalizedJoinCode]);

  useEffect(() => {
    if (lobby?.status !== "finished" || gameSession) {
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

  if (currentUserQuery.isPending || lobbyQuery.isPending) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="text-center">
          <p className="text-muted-foreground text-sm uppercase tracking-[0.3em]">
            Results
          </p>
          <h1 className="mt-3 text-2xl font-semibold">Loading final scores</h1>
        </div>
      </main>
    );
  }

  if (currentUserQuery.isError || lobbyQuery.isError || !lobby) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="bg-card text-card-foreground w-full max-w-md rounded-2xl border p-6 shadow-sm">
          <h1 className="text-xl font-semibold">Results unavailable</h1>
          <p className="text-muted-foreground mt-3 text-sm leading-6">
            {getErrorMessage(
              currentUserQuery.error ?? lobbyQuery.error,
              "The results could not be loaded.",
            )}
          </p>
          <ButtonLink className="mt-6 w-full" to="/">
            Back home
          </ButtonLink>
        </div>
      </main>
    );
  }

  if (!gameSession) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="bg-card text-card-foreground w-full max-w-md rounded-2xl border p-6 text-center shadow-sm">
          <h1 className="text-xl font-semibold">Preparing results</h1>
          <p className="text-muted-foreground mt-3 text-sm leading-6">
            Final scores are being collected. This should only take a moment.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="from-background via-background to-muted min-h-screen bg-linear-to-b px-6 py-12">
      <section className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="space-y-3">
          <p className="text-muted-foreground text-sm font-medium uppercase tracking-[0.3em]">
            Final leaderboard
          </p>
          <div>
            <h1 className="text-4xl font-semibold tracking-tight">
              Game finished
            </h1>
            <p className="text-muted-foreground mt-2 text-base leading-7">
              Lobby {lobby.joinCode}. Here is the final ranking for this session.
            </p>
          </div>
        </div>

        <section className="bg-card text-card-foreground rounded-3xl border p-6 shadow-sm">
          <div className="flex flex-col gap-3">
            {scoreboard.map((row, index) => (
              <article
                key={row.playerId}
                className="bg-background rounded-2xl border p-4"
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-muted-foreground text-sm">
                      Place {index + 1}
                    </p>
                    <h2 className="mt-1 text-xl font-semibold">
                      {row.displayName}
                    </h2>
                  </div>
                  <p className="text-3xl font-semibold">{row.totalPoints}</p>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <ButtonLink className="sm:flex-1" to="/">
              Create a new lobby
            </ButtonLink>
            <ButtonLink className="sm:flex-1" to={`/lobby/${lobby.joinCode}`}>
              View lobby
            </ButtonLink>
          </div>
        </section>
      </section>
    </main>
  );
}
