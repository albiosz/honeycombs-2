# Honeycombs Project Context

This file is the fast handoff for future sessions.

It should answer:

- what this project currently does
- what was last implemented
- what still needs verification
- where to read the deeper architectural decisions

For long-lived reasoning and tradeoffs, read the ADRs:
- [ADR index](./docs/adr/README.md)

Start with these ADRs:
- [0001 - Great Hive score assistant, not a board-rules engine](./docs/adr/0001-great-hive-score-assistant.md)
- [0003 - Supabase as backend and realtime layer](./docs/adr/0003-supabase-backend-and-realtime.md)
- [0004 - Anonymous auth plus display names](./docs/adr/0004-anonymous-auth-and-display-names.md)
- [0005 - React Query + realtime + polling fallback](./docs/adr/0005-query-realtime-and-polling-fallback.md)

## Project summary

This is a mobile-first React app for running `Honeycombs`, currently focused on
`The Great Hive`.

The app is a shared multiplayer score assistant:

- players create or join a lobby
- players mark themselves ready
- host can reorder players
- host starts the game
- players enter raw points turn by turn
- everyone sees the same live scoreboard
- host ends the game
- final results are shown

## Current implementation status

Implemented:

- create lobby
- join lobby from multiple browsers
- ready state
- host reorder of players
- host start game
- turn-based score entry
- live scoreboard updates
- host end game
- results screen

Recently fixed:

- Supabase anonymous session bootstrap
- join-code generation SQL issue
- recursive RLS policy issue
- ambiguous `join_lobby` SQL reference
- fragile lobby -> game transition
- fragile game -> results transition

## Important files

Main frontend feature files:

- `src/features/lobby/api.ts`
- `src/features/lobby/hooks.ts`
- `src/features/lobby/derived.ts`
- `src/features/lobby/types.ts`
- `src/features/lobby/storage.ts`

Main pages:

- `src/pages/home/Home.tsx`
- `src/pages/lobby/LobbyPage.tsx`
- `src/pages/game/GamePage.tsx`
- `src/pages/results/ResultsPage.tsx`

Supabase:

- `supabase/migrations/`
- `supabase/README.md`

Routing:

- `src/main.tsx`

App bootstrap:

- `src/AppWrapper.tsx`

## Latest known state

The user confirmed that the following worked during manual testing:

- creating a lobby
- joining from another browser
- readiness updates
- player ordering
- gameplay and score entry
- live scoreboard behavior

The final remaining area being stabilized was the `end game -> results` flow.
The results page was hardened with the same fallback strategy used for the
`start game -> game` transition, but that latest results flow should be
retested in the next session.

## First thing to do next session

Run one end-to-end check:

1. create lobby
2. join from a second browser
3. mark both players ready
4. start game
5. submit a few alternating turns
6. end game
7. confirm the results screen loads correctly

If this passes, move on to polish and new features.

## Suggested next tasks

- add integration tests for lobby/game/results transitions
- improve mobile polish
- improve loading and error states
- add restart / play again flow
- improve reconnect and session recovery polish

## Current todo list

1. Fix the `View lobby` button on the results screen.
   The button exists, but it still does not work correctly and needs to be verified and fixed.

2. Add deployment infrastructure for the frontend.
   Preferred direction: use Terraform or a similarly reproducible infrastructure setup.
   Goal:
   - deploy the frontend quickly when needed
   - take it offline again when not needed
   - avoid keeping the application permanently online

## Current known issues

- The `View lobby` button on the results screen is still not working correctly.
- The latest `end game -> results` transition hardening should be retested end to end.
- Deployment infrastructure is not set up yet, so the app is still local-development only.

## Commands

```bash
corepack pnpm dev
corepack pnpm test -- --run
corepack pnpm build
```

## Environment

Expected env vars:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Relevant files:

- `src/lib/env.ts`
- `src/lib/supabase/client.ts`

## Notes for future agents

- Read this file first.
- Then read the ADR index and the listed ADRs above.
- Be careful when changing Supabase SQL, RLS, or RPC functions.
- Preserve the current multiplayer data-loading approach unless intentionally revisiting the ADRs.
