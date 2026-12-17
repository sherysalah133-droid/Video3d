# TRU Finance database

- Supabase project: `tru-finance` (ref `hsxjcmoocmbubjazoosz`, region Frankfurt).
- All tables have row level security on with no policies: the browser cannot read or write tables directly.
- The page calls only the `api_*` Postgres functions (`/rest/v1/rpc/...`), which check the session token and the user's role.
- The first account ever created becomes the admin. Everyone after that waits for approval.
- Settings (targets, shifts, late rule, permission limits) live in the `settings` table and are edited from Manager → Settings.

## Apps
- Agent app: `tru-portal/` (index.html) — check-in, customers, leaves, history.
- Admin app: `tru-portal/admin/` — same code (`app.js`, `app.css`) with `data-app="admin"`; managers only.
- Hosted on GitHub Pages from this branch: https://sherysalah133-droid.github.io/Video3d/tru-portal/ and `/tru-portal/admin/`.
- Manager changes to attendance, customers, leaves, devices and accounts are written to the `audit_log` table (More → Activity log).
