# Honeycombs Agent Guide

## Start here

When working on this project, read files in this order:

1. `PROJECT_CONTEXT.md`
2. `docs/adr/README.md`
3. The ADRs linked from `PROJECT_CONTEXT.md`

Do this before making architectural or backend changes.

## Project focus

This project is a multiplayer companion app for the `Honeycombs` game,
currently focused on `The Great Hive`.

The app is a `score assistant`, not a board-rules engine.

## Important working expectations

- Preserve the current Supabase architecture unless intentionally revisiting an ADR.
- Be careful with Supabase SQL functions, RLS policies, and RPC changes.
- Prefer React Query for server state.
- Preserve the current realtime plus polling-fallback approach unless intentionally changing the architecture.
- Before adding new architecture, check whether it belongs in a new ADR.

## Key areas in the codebase

- `src/features/lobby/`
- `src/pages/home/`
- `src/pages/lobby/`
- `src/pages/game/`
- `src/pages/results/`
- `supabase/migrations/`

## Before ending a session

If you make meaningful progress:

- update `PROJECT_CONTEXT.md` with current state and next recommended step
- add or update ADRs if a durable architectural decision changed
