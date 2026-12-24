# Tests

- `db.sql`: money and permission rules, run against a throwaway Postgres built from `local-auth-stub.sql` + `supabase/migrations/*`. Rolls itself back.
- `stub.mjs` + `e2e.mjs`: the full workflow in Chromium, with PostgREST and the real edge functions behind a local stand-in for Supabase. Needs `SECRET`, `SDK` (path to supabase-js `dist/main/index.js`), `DB` (psql connection string), `TMP`, and optionally `SHOTS`.

Never point either at the live project.
