# TRU Finance sales portal — handover guide

This guide is for whoever maintains the portal next: a developer, or Claude Code in a new session.
Read it with `database.md` (the database).

## What runs where
| Part | Where | Cost to keep running |
|---|---|---|
| The 5 apps (web pages) | GitHub Pages, from the `agents/` folder of this repository | none |
| Data, sign-in, rules | Supabase project `tru-finance` (ref `hsxjcmoocmbubjazoosz`) | Supabase plan |
| Hourly report | Supabase edge function `hourly-report`, started every hour by the `pg_cron` job `hourly-report` | included |
| Check-out photos | Supabase edge function `checkout-photos` + private storage bucket `checkout` | included |

Nothing depends on Claude: the apps keep working if the Claude subscription ends.

## The 5 apps (one code base)
All apps share `app.js` (screens and logic), `i18n.js` (Arabic) and `app.css` (design).
Each folder has its own `index.html` that tells the code which app it is (`data-app`):

| App | Folder | Who |
|---|---|---|
| Agents | `agents/` | agents |
| Team Leaders | `agents/leaders/` | team leaders |
| Sales Managers | `agents/managers/` | managers |
| Attendance | `agents/attendance/` | live attendance view |
| Admin | `agents/admin/` | admin |

Each app keeps its own sign-in (its own account per role, same email allowed).

## What the admin can change without code (Admin app → Home → Company setup → Settings)
- Targets, late rule, GPS limits, leave days, permissions, stay-signed-in days.
- Shifts (add / remove / start time) and the shift length in hours.
- Check-out: the 2 photos on/off, applications hand-in on/off, and the date counting starts from.
- Hourly report on/off and its hours.
- Forgot password on/off; "Create account" on/off per app.
- Names of the customer statuses and leave types, in English and Arabic.
- Locations, employees, approvals, devices (other Admin pages).

These are stored in the `settings` table (one row per setting). The apps read them through
`api_public_config` (before sign-in) and `api_config` (after sign-in).

## How to change the code
1. Edit `agents/app.js`, `agents/app.css` or `agents/i18n.js`.
   - New text shown on screen is written in English in `app.js`; add its Arabic in `i18n.js`
     (`AR_DICT` for fixed text, `AR_PATTERNS` for text with numbers).
2. Database changes: add or replace `api_*` functions in Supabase (SQL editor or migrations).
   Every function the browser calls checks the session token with `_session(token)` and the
   role with `_require_manager` / `_require_admin`. Tables are never read directly by the browser.
3. Test locally: `cd agents && python3 -m http.server 8771`, open `http://localhost:8771/`
   (and `/admin/`, `/managers/` …). It talks to the real database, so use a test account.

## How to publish
```sh
sh agents/release.sh            # stamps a new version so phones refresh
git add agents && git commit -m "what changed"
git push origin <the branch GitHub Pages serves>
```
GitHub Pages updates in 1–2 minutes. Check `https://sherysalah133-droid.github.io/Video3d/agents/version.json`
shows the new version. Open apps update themselves on their next load.

## Short links
- Agents: tinyurl.com/tru-finance-agents
- Team Leaders: tinyurl.com/tru-finance-leaders
- Managers: tinyurl.com/tru-finance-managers
- Attendance: tinyurl.com/tru-finance-attendance
- Admin: https://sherysalah133-droid.github.io/Video3d/agents/admin/

## Good to know
- Times use Cairo time (`settings.timezone`, default `Africa/Cairo`); `_today()` is the company day.
- Admins cannot be locked out by the switches: forgot password always works in the Admin app.
- Web-push keys for the hourly report are kept in Supabase Vault (`vapid_public`, `vapid_private`); never put keys in the code.
- Manager and admin changes are written to `audit_log` (Admin → Activity log).
