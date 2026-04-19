import {
  createLobby,
  endGame,
  getCurrentUser,
  getGameSessionByJoinCode,
  getLobbySnapshot,
  joinLobby,
  reorderPlayers,
  setPlayerReady,
  startGame,
  submitTurnScore,
} from "@/features/lobby/api";
import { supabase } from "@/lib/supabase/client";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationOptions,
} from "@tanstack/react-query";
import { useEffect } from "react";
import type { CreateLobbyResult, JoinLobbyResult } from "./types";

export const lobbyKeys = {
  currentUser: ["session", "current-user"] as const,
  snapshot: (joinCode: string) => ["lobby", joinCode] as const,
  gameSession: (joinCode: string) => ["lobby", joinCode, "game-session"] as const,
};

export function useCurrentUserQuery() {
  return useQuery({
    queryKey: lobbyKeys.currentUser,
    queryFn: getCurrentUser,
    staleTime: Number.POSITIVE_INFINITY,
  });
}

export function useLobbySnapshotQuery(
  joinCode: string,
  options?: {
    refetchInterval?: number | false;
  },
) {
  return useQuery({
    queryKey: lobbyKeys.snapshot(joinCode),
    queryFn: () => getLobbySnapshot(joinCode),
    refetchInterval: options?.refetchInterval,
  });
}

export function useGameSessionQuery(
  joinCode: string,
  options?: {
    enabled?: boolean;
    refetchInterval?: number | false;
  },
) {
  return useQuery({
    queryKey: lobbyKeys.gameSession(joinCode),
    queryFn: () => getGameSessionByJoinCode(joinCode),
    enabled: options?.enabled,
    refetchInterval: options?.refetchInterval,
  });
}

export function useCreateLobbyMutation(
  options?: UseMutationOptions<CreateLobbyResult, Error, string>,
) {
  return useMutation({
    mutationFn: createLobby,
    ...options,
  });
}

export function useJoinLobbyMutation(
  options?: UseMutationOptions<
    JoinLobbyResult,
    Error,
    { joinCode: string; displayName: string }
  >,
) {
  return useMutation({
    mutationFn: joinLobby,
    ...options,
  });
}

export function useSetPlayerReadyMutation(joinCode: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: setPlayerReady,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: lobbyKeys.snapshot(joinCode),
      });
    },
  });
}

export function useReorderPlayersMutation(joinCode: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: reorderPlayers,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: lobbyKeys.snapshot(joinCode),
      });
    },
  });
}

export function useStartGameMutation(joinCode: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: startGame,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: lobbyKeys.snapshot(joinCode),
      });
    },
  });
}

export function useSubmitTurnScoreMutation(joinCode: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: submitTurnScore,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: lobbyKeys.snapshot(joinCode),
      });
    },
  });
}

export function useEndGameMutation(joinCode: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: endGame,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: lobbyKeys.snapshot(joinCode),
      });
    },
  });
}

export function useLobbyRealtime(args: {
  joinCode: string;
  lobbyId?: string;
  gameSessionId?: string;
}) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!args.lobbyId) {
      return;
    }

    const channel = supabase
      .channel(`lobby-${args.joinCode}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "lobbies",
          filter: `id=eq.${args.lobbyId}`,
        },
        () => {
          void queryClient.invalidateQueries({
            queryKey: lobbyKeys.snapshot(args.joinCode),
          });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "players",
          filter: `lobby_id=eq.${args.lobbyId}`,
        },
        () => {
          void queryClient.invalidateQueries({
            queryKey: lobbyKeys.snapshot(args.joinCode),
          });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "game_sessions",
          filter: `lobby_id=eq.${args.lobbyId}`,
        },
        () => {
          void queryClient.invalidateQueries({
            queryKey: lobbyKeys.snapshot(args.joinCode),
          });
        },
      );

    if (args.gameSessionId) {
      channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "turn_entries",
          filter: `game_session_id=eq.${args.gameSessionId}`,
        },
        () => {
          void queryClient.invalidateQueries({
            queryKey: lobbyKeys.snapshot(args.joinCode),
          });
        },
      );
    }

    channel.subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [args.gameSessionId, args.joinCode, args.lobbyId, queryClient]);
}
