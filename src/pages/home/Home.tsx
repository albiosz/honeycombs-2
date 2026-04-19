import { Button } from "@/components/ui/button/button";
import { Input } from "@/components/ui/input";
import {
  useCreateLobbyMutation,
  useJoinLobbyMutation,
} from "@/features/lobby/hooks";
import {
  getStoredPlayerName,
  setStoredPlayerName,
} from "@/features/lobby/storage";
import { useState } from "react";
import { useNavigate } from "react-router";

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

export default function Home() {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState(getStoredPlayerName());
  const [joinCode, setJoinCode] = useState("");
  const createLobbyMutation = useCreateLobbyMutation();
  const joinLobbyMutation = useJoinLobbyMutation();

  async function handleCreateLobby() {
    const trimmedDisplayName = displayName.trim();

    if (!trimmedDisplayName) {
      return;
    }

    setStoredPlayerName(trimmedDisplayName);
    try {
      const result = await createLobbyMutation.mutateAsync(trimmedDisplayName);
      navigate(`/lobby/${result.joinCode}`);
    } catch {
      return;
    }
  }

  async function handleJoinLobby() {
    const trimmedDisplayName = displayName.trim();
    const normalizedJoinCode = joinCode.trim().toUpperCase();

    if (!trimmedDisplayName || !normalizedJoinCode) {
      return;
    }

    setStoredPlayerName(trimmedDisplayName);
    try {
      const result = await joinLobbyMutation.mutateAsync({
        joinCode: normalizedJoinCode,
        displayName: trimmedDisplayName,
      });

      navigate(
        result.gameSessionId
          ? `/lobby/${result.joinCode}/game`
          : `/lobby/${result.joinCode}`,
      );
    } catch {
      return;
    }
  }

  return (
    <main
      className="from-background via-background to-muted min-h-screen bg-linear-to-b"
      data-testid="home-page"
    >
      <section className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center gap-8 px-6 py-12">
        <div className="space-y-4">
          <p className="text-muted-foreground text-sm font-medium uppercase tracking-[0.3em]">
            Honeycombs Companion
          </p>
          <div className="space-y-3">
            <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
              Realtime scoring for The Great Hive.
            </h1>
            <p className="text-muted-foreground max-w-2xl text-base leading-7 sm:text-lg">
              Supabase is connected and the project is ready for the multiplayer
              lobby, player order, and live score tracking flow.
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="grid gap-4 sm:grid-cols-3">
            <article className="bg-card text-card-foreground rounded-2xl border p-5 shadow-sm">
              <p className="text-sm font-medium">Step 1</p>
              <h2 className="mt-2 text-xl font-semibold">
                Create or join lobby
              </h2>
              <p className="text-muted-foreground mt-2 text-sm leading-6">
                Players enter a shared room from their phones with a simple code
                or link.
              </p>
            </article>

            <article className="bg-card text-card-foreground rounded-2xl border p-5 shadow-sm">
              <p className="text-sm font-medium">Step 2</p>
              <h2 className="mt-2 text-xl font-semibold">
                Ready up and order play
              </h2>
              <p className="text-muted-foreground mt-2 text-sm leading-6">
                The host manages the player order, and everyone marks themselves
                ready before the game starts.
              </p>
            </article>

            <article className="bg-card text-card-foreground rounded-2xl border p-5 shadow-sm">
              <p className="text-sm font-medium">Step 3</p>
              <h2 className="mt-2 text-xl font-semibold">Track turns live</h2>
              <p className="text-muted-foreground mt-2 text-sm leading-6">
                The active player enters raw points, and every phone sees the
                updated totals immediately.
              </p>
            </article>
          </section>

          <section className="bg-card text-card-foreground rounded-3xl border p-6 shadow-sm">
            <h2 className="text-2xl font-semibold">Start a game</h2>
            <p className="text-muted-foreground mt-2 text-sm leading-6">
              Choose your display name once, then create a new lobby or join an
              existing one.
            </p>

            <label className="mt-6 block text-sm font-medium" htmlFor="player-name">
              Display name
            </label>
            <Input
              id="player-name"
              className="mt-2"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="Your name"
              maxLength={24}
            />

            <Button
              className="mt-4 w-full"
              disabled={!displayName.trim() || createLobbyMutation.isPending}
              onClick={() => void handleCreateLobby()}
            >
              {createLobbyMutation.isPending ? "Creating..." : "Create lobby"}
            </Button>

            <div className="my-6 flex items-center gap-3">
              <div className="bg-border h-px flex-1" />
              <span className="text-muted-foreground text-xs font-medium uppercase tracking-[0.2em]">
                Or join
              </span>
              <div className="bg-border h-px flex-1" />
            </div>

            <label className="block text-sm font-medium" htmlFor="join-code">
              Lobby code
            </label>
            <Input
              id="join-code"
              className="mt-2 uppercase"
              value={joinCode}
              onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
              placeholder="ABC123"
              maxLength={6}
            />

            <Button
              className="mt-4 w-full"
              variant="secondary"
              disabled={
                !displayName.trim() ||
                !joinCode.trim() ||
                joinLobbyMutation.isPending
              }
              onClick={() => void handleJoinLobby()}
            >
              {joinLobbyMutation.isPending ? "Joining..." : "Join lobby"}
            </Button>

            {createLobbyMutation.isError || joinLobbyMutation.isError ? (
              <p className="text-destructive mt-4 text-sm">
                {getErrorMessage(
                  createLobbyMutation.error ?? joinLobbyMutation.error,
                  "The lobby action failed.",
                )}
              </p>
            ) : null}
          </section>
        </div>
      </section>
    </main>
  );
}
