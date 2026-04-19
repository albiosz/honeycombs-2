## Supabase setup for Honeycombs

This project uses Supabase anonymous auth so players can join by name only
while the database still uses authenticated sessions and RLS.

### Dashboard steps

1. Open your Supabase project.
2. Go to `Authentication` -> `Providers` -> `Anonymous Sign-Ins`.
3. Enable anonymous sign-ins.
4. Open the SQL editor.
5. Run the migration from `supabase/migrations/20260417220500_init_honeycombs.sql`.

### Why anonymous auth?

The app still feels anonymous to players, but each browser session gets a real
Supabase user id. That gives us a safer way to scope lobby access and enforce
turn actions than exposing open write access with only the publishable key.
