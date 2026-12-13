# MailForge Interactive Demo (English)

Public static Angular 22 demonstration. No database, SMTP delivery, real DNS verification or production credentials.

## Demo login
Username: `demo`  
Password: `demo12345`

## Cloudflare Workers (GitHub builds)
- Root directory: `/`
- Build command: `npm ci && npm run build`
- Deploy command: `npx wrangler deploy`
- Version command: `npx wrangler versions upload`
- Environment variable: `NODE_VERSION=24.15.0`

Angular output: `dist/mailforge-web`. Static assets and SPA fallback are configured in `wrangler.jsonc`.

## Notes
- The demo is entirely simulated and resets when the page is reloaded.
- The repository is intended to be public; do not commit the commercial backend or real secrets.
- Run `npm audit` to review dependency security warnings before promoting this demo.
