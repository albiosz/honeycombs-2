# ADR 0004: Use Supabase anonymous auth plus display names for player identity

- Status: Accepted
- Date: 2026-04-19

## Context

Players should be able to join and play quickly from their phones without
creating accounts.

At the same time, the backend still needs a durable per-browser identity so
that:

- RLS policies can protect lobby and game data
- players can re-enter the app without duplicating every action as a new unknown client
- domain actions can be tied to a specific participant

Alternatives considered:

- no auth at all, with open tables
- custom local session token only
- full user accounts
- Supabase anonymous auth

## Decision

Use `Supabase anonymous auth` for technical identity, and keep `display_name`
as the human-facing player identity in the game.

This means:

- users do not create accounts
- each browser gets an authenticated anonymous Supabase user
- the app stores and displays player names separately

## Rationale

This keeps the player experience lightweight while still allowing:

- RLS-protected data access
- secure RPC execution
- membership checks per browser session

It avoids the insecurity of a fully open publishable-key-only data model.

## Consequences

### Positive

- no user registration friction
- better security than open anonymous writes
- simpler policy model than a hand-rolled browser token approach

### Negative

- app startup must ensure an anonymous session exists
- auth configuration issues can block the app early
- dashboard settings such as anonymous sign-ins must remain enabled

## Notes

The current implementation bootstraps anonymous auth at app startup in
`src/AppWrapper.tsx`.
