# Fitness

Simple workout and cardio tracker. Next.js 16 on Cloudflare Workers (OpenNext) with a D1 database.
Same hosting and login pattern as the expense app: Cloudflare Access plus an app password.

## Local development

```powershell
npm install
npm run db:migrate:local          # local D1 lives in ..\Fitness-local-db, outside this folder
npx next dev -p 3200 -H 127.0.0.1
```

Requests to 127.0.0.1 skip login. Nothing is live until the deploy steps below are run on purpose.

## Deploy (not done yet)

1. Create the D1 database `fitness`, put its id in `wrangler.jsonc`.
2. `npx wrangler d1 migrations apply DB --remote`
3. Set Worker secrets (never in git): `APP_USERS`, `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`, then `node scripts/setup-auth.mjs` for the password.
4. DNS and the Cloudflare Access app for fitness.ember.casa.
5. `npm run deploy`
