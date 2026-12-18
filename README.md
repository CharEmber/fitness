# Fitness

Simple workout and cardio tracker. Next.js 16 on Cloudflare Workers (OpenNext) with a D1 database.
Same hosting as the expense app, with a lighter login: one shared password, remembered for a year.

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
3. `npm run deploy` (creates the fitness.ember.casa address; the app stays closed until step 4).
4. `node scripts/setup-auth.mjs --put` to choose the password (stored only as Worker secrets).
