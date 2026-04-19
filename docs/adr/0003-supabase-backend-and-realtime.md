# ADR 0003: Use Supabase as the backend and realtime data layer

- Status: Accepted
- Date: 2026-04-19

## Context

This project needs a backend that can provide:

- persistent shared game state
- multiplayer synchronization across phones
- a relational data model for lobbies, players, sessions, and turns
- low setup overhead
- a reasonable security model for browser clients

Alternatives considered:

- custom backend with websocket server
- Firebase
- Supabase

## Decision

Use Supabase as the backend platform.

Supabase is responsible for:

- data storage
- row-level security
- auth identity
- realtime event delivery
- RPC functions for domain actions

## Rationale

Supabase offered the best tradeoff between:

- speed of setup
- relational modeling
- browser-friendly integration
- realtime support
- security controls

For this project, it is much cheaper than building a dedicated backend first.

## Consequences

### Positive

- quick path to a working multiplayer product
- SQL schema and RPC functions keep domain logic centralized
- realtime subscriptions are easy to connect to the React app

### Negative

- project behavior depends on Supabase query and RLS behavior
- subtle SQL or policy mistakes can break flows in ways the UI only discovers at runtime
- some transitions required extra robustness on the client side

## Notes

Key migrations and RLS changes are part of the implementation history and
should be reviewed before changing the data model.
