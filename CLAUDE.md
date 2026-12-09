# Project notes for Claude

Nx + pnpm monorepo: Angular SPA (Cloudflare Pages) + NestJS API (Cloudflare Workers) + shared TS types.

## Commands

- Always run tasks through Nx with pnpm: `pnpm nx <target> <project>`, `pnpm nx affected -t lint test typecheck build`.
- Local dev: `pnpm dev` (frontend :4200, backend via `wrangler dev` :8787).

## Layout

- `apps/frontend` – Angular (standalone, signals). API base URL comes from `src/environments/build-env.ts`, which CI overwrites via `scripts/write-build-env.mjs`. Never commit a CI-generated version.
- `apps/backend` – NestJS on Workers. Entry is `src/worker.ts` (fetch + scheduled). Built by `build.worker.mjs`, then bundled by wrangler (`wrangler.toml`).
- `packages/shared-types` – runtime-agnostic DTOs, imported as `@boilerplate/shared-types` (tsconfig path alias). No framework imports.
- `tools/ci/*.sh` – deploy/cleanup scripts used by `.github/workflows`.

## Workers constraints (backend)

- Uses `@nestjs/platform-express`, not Fastify: Fastify's router uses `new Function`, which Workers forbid.
- Nest DI needs decorator metadata; `build.worker.mjs` transpiles our TS with `tsc` for that. Don't point wrangler `main` at `.ts` source.
- Don't read `Date.now()` or do I/O at module scope; do it inside handlers/providers.
- Optional Nest packages are aliased to `stubs/optional-dependency.mjs` in `wrangler.toml`. Remove the alias if you install one for real.
- Config/secrets come from the Worker `env` (`WORKER_ENV` injection token), not `process.env`.
