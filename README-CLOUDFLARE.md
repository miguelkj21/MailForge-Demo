# MailForge — Cloudflare Pages public demo

This is a frontend-only demonstration of MailForge v1.3.1. It uses Angular 22 and an in-memory HTTP interceptor. **No database, backend, authentication service, SMTP server or DNS requests are involved.**

## Demo credentials
- Username: `demo`
- Password: `demo12345`

These are public demo strings, not production credentials.

## Cloudflare Pages deployment
1. Create a Git repository containing the files in this `frontend` folder (not the commercial backend).
2. Cloudflare Pages > Workers & Pages > Create > Pages > Connect to Git.
3. Root directory: `/` if the repo contains this folder's contents at the root.
4. Build command: `npm ci && npm run build`
5. Build output directory: `dist/mailforge-web/browser`
6. Set `NODE_VERSION` to a version compatible with package.json (Node 24.15.0 or newer supported release).
7. Deploy. `_redirects` provides SPA routing fallback.

For direct upload, build locally then upload the **contents** of `dist/mailforge-web/browser`.

## Limitations
- Data is fictional and held in browser memory only; reload resets it.
- Send email, SMTP test, verification, password changes and API key generation are simulations.
- No private credentials or production data should be entered.
- Do not use this project as a real email service. The commercial version requires its backend.
