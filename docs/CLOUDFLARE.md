# Cloudflare deployment

The deployment record below describes the existing public release. The newer SG/MY currency and marketplace-click foundation in the working tree has passed local Cloudflare checks but has not been published; see the [current specification](../README.md).

RewardDis is deployed as a public discovery demo on Cloudflare Workers. The app retains its existing Next.js build through OpenNext; `/`, `/discover`, static assets and the session API are served by one Worker.

- Site: <https://rewarddis.timothylee-lyy.workers.dev>
- Worker: `rewarddis`
- D1 database: `rewarddis-sessions` (APAC placement hint)
- Binding: `SESSIONS_DB`
- Migration: `cloudflare/migrations/0001_sessions.sql`
- Runtime compatibility date: `2026-11-27`, with Node.js compatibility

## Deployment record — 30 November 2026

Published version: `6da0075c-5d73-4b0a-b020-e80d8367664e`.

- Next.js production build, TypeScript and OpenNext Worker build passed.
- All 15 domain, session and HTTP tests passed.
- Wrangler deployment validation passed; Worker bundle was 1,046.31 KiB compressed.
- D1 migration applied successfully in the local emulator and remote database.
- Deployment smoke checks passed both locally and on the public HTTPS address, including 23 linked assets and the full session lifecycle. Temporary smoke-test sessions were deleted.
- The live health endpoint reports `status: ok`, `persistence: d1`, `mode: demo`, with payments and AI disabled.
- The Open Graph image resolves to the deployed `/share.jpg` address.
- Live desktop (1440 × 900) and mobile (390 × 844) screenshots were inspected; all four sections fit their expected single-screen layouts and artwork loads correctly.

Screenshots from the live site are stored locally under `.taste-skill/shots/cloudflare-*`; these test artifacts are ignored by Git.

No custom domain, paid-plan upgrade, live merchant catalog, AI provider or payment integration is configured. Existing compressed WebP artwork is served as static assets, without a Cloudflare Images dependency.

## Publish

Use Node.js 22+ and the dependencies pinned in `package-lock.json`. The CLI uses your own Cloudflare login; credentials are never stored in this project.

```sh
npm ci
npx wrangler login                  # Only if not already signed in
npm run cf:typegen
npm test
npm run db:migrate:remote
npm run deploy:cloudflare
npm run test:deployment -- https://rewarddis.timothylee-lyy.workers.dev
```

The deployment script builds before uploading. `build:cloudflare` supplies the public URL for Open Graph metadata; update that command and the corresponding Wrangler variable when assigning a different domain. D1 migrations are separate so they can be reviewed before application. The migration directory for Cloudflare is separate from the unimplemented PostgreSQL proposal in `db/migrations`.

## Preview the actual Worker locally

```sh
npm run db:migrate:local
npm run preview:cloudflare -- --port 8787
# In another terminal:
npm run test:deployment -- http://127.0.0.1:8787
```

Local Wrangler state is isolated under the ignored `.wrangler` directory. Regular `npm run dev` continues to use memory storage and needs no Cloudflare account.

## Session behavior

Cloudflare uses D1 instead of process memory. Reads and writes enforce the existing owner-token hash, fixed 30-minute expiry, 200-version limit and 1,000-active-session cap. Updates atomically compare the version; simultaneous requests cannot silently overwrite each other. Explicit deletion removes the active session row. Expired rows lose access immediately and are physically removed when the next session is created; no scheduled purge is configured.

The deployment smoke script creates a temporary demo session, exercises recommendations and concurrent edits, selects a fictional item, then deletes the session. It also checks the public pages and linked assets, ownership rejection, cross-origin rejection, no-store responses and HTTPS cookie flags. It does not place an order or send messages.

## Runtime choices

The [OpenNext adapter](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/) preserves the existing Next.js application. The [D1 binding API](https://developers.cloudflare.com/d1/worker-api/d1-database/) provides shared transactional storage. Public pages require no ISR or on-demand revalidation, so no R2 cache or Durable Object queue is provisioned. Hashed Next.js assets receive immutable caching; session responses are uncached.

Cloudflare observability is enabled. Use `npx wrangler tail rewarddis` for runtime logs and `npx wrangler deployments list` for deployment history. To roll the Worker back, review the previous versions and run `npx wrangler rollback <version-id>`; a Worker rollback does not reverse D1 migrations.
