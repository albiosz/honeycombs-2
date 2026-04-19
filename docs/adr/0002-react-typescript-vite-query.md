# ADR 0002: Use React, TypeScript, Vite, and TanStack Query for the frontend

- Status: Accepted
- Date: 2026-04-19

## Context

The app needs:

- a fast mobile-friendly UI
- route-based flows for home, lobby, game, and results
- strong type safety
- a good developer experience for quick iteration
- a reliable client-side model for server state

The project was already scaffolded as a Vite + React + TypeScript app.

## Decision

The frontend stack is:

- React
- TypeScript
- Vite
- React Router
- TanStack Query
- Tailwind CSS

## Rationale

### React

React fits the app well because the UI is composed of clear stateful screens:

- home
- lobby
- game
- results

It is also a natural fit for interactive multiplayer state visualization.

### TypeScript

TypeScript reduces mistakes in:

- Supabase response handling
- route params
- domain models
- derived scoreboard logic

### Vite

Vite provides a fast local development loop and matches the existing template.

### TanStack Query

TanStack Query is the chosen owner of server state in the frontend. Shared
multiplayer data should not be duplicated into ad hoc client stores.

## Consequences

### Positive

- strong iteration speed
- maintainable frontend structure
- explicit server-state ownership
- easier debugging of async flows

### Negative

- the bundle can grow quickly if left unchecked
- query orchestration still requires discipline

## Notes

If the app later needs very different rendering constraints or packaging
requirements, that should be evaluated as a separate ADR rather than changing
the stack casually.
