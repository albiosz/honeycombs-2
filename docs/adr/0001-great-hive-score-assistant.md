# ADR 0001: Build a Great Hive score assistant, not a board-rules engine

- Status: Accepted
- Date: 2026-04-19

## Context

The project goal is to help players run a real tabletop Honeycombs game on
their phones. The most important workflow is:

- players join a lobby
- players mark themselves ready
- host starts the game
- players enter the raw score from their turns
- everyone sees the same scoreboard and turn order

The game mode currently in scope is `The Great Hive`.

We considered whether the app should try to validate the physical board state,
track tiles, and calculate score from placement rules.

## Decision

The app will be a `score assistant`, not a full board-rules engine.

The app will:

- support `The Great Hive`
- track lobby membership and readiness
- track player order and current turn
- store raw points entered by players
- compute totals and results from those entered scores

The app will not initially:

- model the board
- validate tile placement
- auto-calculate score from board state
- enforce special tile effects from physical board state

## Consequences

### Positive

- much faster path to a usable product
- lower complexity on frontend and backend
- easier multiplayer synchronization
- easier to use during real tabletop play

### Negative

- app relies on players to enter scores correctly
- app cannot prevent score-entry mistakes
- some game logic remains outside the app

## Notes

If the project later expands into board assistance or rule validation, that
should be recorded as a new ADR rather than silently changing this scope.
