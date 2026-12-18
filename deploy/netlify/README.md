# tru-finance.netlify.app

Netlify project "tru-finance" serves the apps at https://tru-finance.netlify.app/agents
(leaders, managers and admin under /agents/leaders/, /agents/managers/, /agents/admin/; short /leaders, /managers, /admin forward there).

It holds no copy of the app: netlify.toml proxies /agents/* to the GitHub Pages build, so every
normal release (agents/release.sh + push) shows up here automatically. Redeploy this folder only to change the rules.
