# TRU Finance database

- Supabase project: `tru-finance` (ref `hsxjcmoocmbubjazoosz`, region Frankfurt).
- All tables have row level security on with no policies: the browser cannot read or write tables directly.
- The page calls only the `api_*` Postgres functions (`/rest/v1/rpc/...`), which check the session token and the user's role.
- The first account ever created becomes the admin. Everyone after that waits for approval.
- Settings (targets, shifts, late rule, permission limits) live in the `settings` table and are edited from Manager → Settings.
