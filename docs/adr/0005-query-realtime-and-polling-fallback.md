# ADR 0005: Use React Query plus Supabase realtime with polling fallback for critical transitions

- Status: Accepted
- Date: 2026-04-19

## Context

This app is multiplayer and needs to update across devices in near real time.

The initial design relied on:

- TanStack Query for fetching shared state
- Supabase realtime for invalidation

However, during real testing, some transitions were still fragile:

- lobby to game
- game to results

In those cases, the status update could be visible before all nested session
data was present in the expected response shape.

## Decision

Use a combined client synchronization model:

- TanStack Query owns server state
- Supabase realtime invalidates key queries
- lightweight polling remains enabled on critical multiplayer screens
- direct fallback queries are used for `game_sessions` when nested payloads lag

## Rationale

Pure realtime invalidation was not always sufficient for robust UX in this
project. The fallback polling is intentionally small and targeted. The goal is
not elegance at all costs; the goal is stable multiplayer state transitions.

## Consequences

### Positive

- more reliable navigation between lobby, game, and results
- fewer false “unavailable” screens
- better resilience when nested relation hydration lags

### Negative

- some additional client complexity
- repeated requests during transition states
- slightly higher network usage

## Notes

If a future refactor removes polling, it should only happen after proving that
realtime plus direct queries fully cover these transitions in production-like
testing.
