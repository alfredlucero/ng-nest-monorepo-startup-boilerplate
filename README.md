# ng-nest-monorepo-startup-boilerplate

Hello-world starter for an **Nx + pnpm** monorepo:

| Project                 | What                                                   | Deploys to                           |
| ----------------------- | ------------------------------------------------------ | ------------------------------------ |
| `apps/frontend`         | Angular SPA (standalone components, signals)           | Cloudflare Pages                     |
| `apps/backend`          | NestJS API + Cron Trigger handler                      | Cloudflare Workers (`nodejs_compat`) |
| `packages/shared-types` | Runtime-agnostic TS DTOs (`@boilerplate/shared-types`) | imported by both apps                |

GitHub Actions take every change through **PR preview → staging (on merge) → production (manual promotion)**,
and Nx's project graph keeps each step to the apps a change actually affects.

- [Monorepo layout](#monorepo-layout)
- [Local development](#local-development)
- [Helpful commands](#helpful-commands)
- [Environments](#environments)
- [CI/CD pipeline](#cicd-pipeline)
- [Fork / copy this repo and deploy it yourself](#fork--copy-this-repo-and-deploy-it-yourself)
- [Tearing it down](#tearing-it-down)
- [Design notes and deviations](#design-notes-and-deviations)

---

## Monorepo layout

```
.
├── apps/
│   ├── frontend/                       # Angular SPA → Cloudflare Pages
│   │   ├── public/                     # static assets copied as-is (_headers, favicon)
│   │   ├── scripts/write-build-env.mjs # writes build-env.ts from NG_APP_* env vars (CI)
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── app.config.ts       # providers (router, HttpClient)
│   │   │   │   ├── app.routes.ts       # lazy-loaded feature routes
│   │   │   │   └── features/hello/     # hello page + API client (one folder per feature)
│   │   │   └── environments/
│   │   │       ├── build-env.ts        # local defaults; overwritten at build time in CI
│   │   │       └── environment.ts      # typed config the app imports
│   │   └── project.json                # Nx targets: build, serve, test, lint, typecheck
│   │
│   └── backend/                        # NestJS → Cloudflare Workers
│       ├── src/
│       │   ├── worker.ts               # Workers entry: fetch() + scheduled() handlers
│       │   ├── bootstrap.ts            # Nest app factory: /api prefix, CORS
│       │   ├── app/                    # controllers / services / module
│       │   ├── config/worker-env.ts    # typed Worker bindings + WORKER_ENV DI token
│       │   └── cron/cron.service.ts    # Cron Trigger dispatch
│       ├── stubs/                      # empty module for optional Nest deps (see wrangler.toml [alias])
│       ├── build.worker.mjs            # TS → ESM with decorator metadata (wrangler bundles the rest)
│       ├── wrangler.toml               # Worker config + preview / staging / production envs
│       ├── .dev.vars.example           # template for local secrets
│       └── project.json                # Nx targets: build, serve, deploy, test, lint, typecheck
│
├── packages/
│   └── shared-types/                   # @boilerplate/shared-types (no framework imports)
│       └── src/lib/                    # DTOs + pure helpers, with unit tests
│
├── tools/ci/
│   ├── deploy-backend.sh               # wrangler deploy --env <env> [--name override]
│   ├── deploy-frontend.sh              # build with API URL → wrangler pages deploy --branch <b>
│   └── cleanup-preview.sh              # delete a PR's preview Worker + Pages deployments
│
├── .github/
│   ├── actions/setup/                  # pnpm + Node (from .nvmrc) + install
│   ├── actions/affected/               # "is frontend/backend affected?" via Nx
│   └── workflows/
│       ├── pr-preview.yml              # validate + ephemeral previews + PR comment
│       ├── pr-cleanup.yml              # delete previews when a PR closes
│       ├── deploy-staging.yml          # push to main → staging
│       └── promote-production.yml      # manual → production (moving git tags)
│
├── nx.json · pnpm-workspace.yaml · tsconfig.base.json · eslint.config.mjs
└── package.json                        # root scripts (pnpm dev, pnpm affected, ...)
```

**Dependency rules** (enforced by `@nx/enforce-module-boundaries` in `eslint.config.mjs`):
the apps can import `scope:shared` libraries only, and `shared-types` can't import anything app-specific.
The frontend and backend never import each other.

---

## Local development

**Prerequisites:** Node 22+ (`.nvmrc`) and pnpm via Corepack.

```sh
corepack enable          # provides the pnpm version pinned in package.json
pnpm install
pnpm dev                 # runs both apps
```

| URL                                                | What                                                     |
| -------------------------------------------------- | -------------------------------------------------------- |
| http://localhost:4200                              | Angular app (calls the local API)                        |
| http://localhost:8787/api/hello?name=Ada           | NestJS on `wrangler dev`, Cloudflare's `workerd` runtime |
| http://localhost:8787/api/health                   | Health check                                             |
| `curl "localhost:8787/__scheduled?cron=0+3+*+*+*"` | Fire the cron handler locally                            |

The backend rebuilds whenever `apps/backend/src` or `packages/shared-types/src` changes.
For local secrets, copy `apps/backend/.dev.vars.example` to `apps/backend/.dev.vars` (it's gitignored).

---

## Helpful commands

Run everything through Nx (`pnpm nx …`) so caching and the project graph apply.

```sh
# Run / serve
pnpm dev                                   # frontend + backend together
pnpm nx serve frontend                     # Angular dev server only
pnpm nx serve backend                      # wrangler dev only

# Quality gates
pnpm nx run-many -t lint test typecheck build          # everything
pnpm nx affected -t lint test typecheck build          # only what changed vs main
pnpm nx test backend                                   # one project, one target
pnpm nx format:write                                   # prettier
pnpm nx format:check

# Inspect the workspace
pnpm nx graph                              # interactive project graph
pnpm nx show projects                      # frontend, backend, shared-types
pnpm nx show projects --affected --base=main
pnpm nx show project backend               # targets and config for one project

# Build outputs
pnpm nx build frontend                     # → dist/apps/frontend/browser
pnpm nx build backend                      # → dist/apps/backend/worker.mjs (pre-bundle)
cd apps/backend && pnpm exec wrangler deploy --dry-run --outdir /tmp/worker   # full Worker bundle + size

# Cloudflare (run from apps/backend, or prefix with `pnpm exec`)
pnpm exec wrangler login
pnpm exec wrangler whoami                  # shows your account ID
pnpm exec wrangler tail --env staging      # live logs from the staging Worker
pnpm exec wrangler secret put MY_SECRET --env staging
pnpm exec wrangler deployments list --env production

# Generate more code (Nx generators)
pnpm nx g @nx/angular:component apps/frontend/src/app/features/foo/foo
pnpm nx g @nx/nest:resource apps/backend/src/app/foo
pnpm nx g @nx/js:lib packages/my-lib --bundler=none --unitTestRunner=vitest
```

> When you add a library, give it a `scope:*` tag in its `project.json` so the boundary rules apply.

---

## Environments

| Env        | Backend Worker               | Frontend (Pages URL)                        | Triggered by                     |
| ---------- | ---------------------------- | ------------------------------------------- | -------------------------------- |
| local      | `wrangler dev` → :8787       | `ng serve` → :4200                          | you                              |
| preview    | `boilerplate-api-pr-<N>`     | `https://pr-<N>.boilerplate-web.pages.dev`  | PR opened / updated              |
| staging    | `boilerplate-api-staging`    | `https://staging.boilerplate-web.pages.dev` | push to `main`                   |
| production | `boilerplate-api-production` | `https://boilerplate-web.pages.dev`         | manual **Promote to Production** |

- **Backend config** lives in `apps/backend/wrangler.toml` (`[env.<name>.vars]`): `ENVIRONMENT`, `CORS_ORIGINS`
  and `CORS_ORIGIN_PATTERNS`. Secrets are set with `wrangler secret put NAME --env <name>`. `APP_VERSION`
  is injected at deploy time from the git SHA.
- **Frontend config** is compiled in at build time: `tools/ci/deploy-frontend.sh` sets `NG_APP_API_URL` and
  `NG_APP_ENVIRONMENT`, writes `build-env.ts`, builds, and then restores the file.

---

## CI/CD pipeline

| Workflow                 | Trigger                      | What it does                                                                                                                                                                                                                                                                                                     |
| ------------------------ | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pr-preview.yml`         | PR opened / synchronized     | Runs `nx affected -t lint test typecheck build` against the merge-base. **Backend affected** → deploys Worker `…-pr-<N>`. **Frontend or backend affected** → deploys Pages branch `pr-<N>`, calling the PR's Worker if one was deployed, otherwise staging. Then posts or updates one PR comment with the links. |
| `pr-cleanup.yml`         | PR closed (merged or not)    | Deletes the preview Worker and every Pages deployment on branch `pr-<N>`.                                                                                                                                                                                                                                        |
| `deploy-staging.yml`     | push to `main` (or manual)   | Diffs against the last **successful** staging run (`nrwl/nx-set-shas`), validates, then deploys the affected apps (backend first). Run it manually with `force` to redeploy both.                                                                                                                                |
| `promote-production.yml` | manual (`workflow_dispatch`) | `target` = `changed` (only apps affected since their `prod-<app>-latest` tag), `both`, `frontend` or `backend`. After a successful deploy it moves that app's tag to the deployed commit.                                                                                                                        |

A change to `packages/shared-types` affects **both** apps, so both previews deploy and the frontend preview calls the
PR's own backend preview. A backend-only change also gets a frontend preview pointed at its Worker, so you can check
the UI against the changed API. PRs from forks are validated but not deployed, because GitHub doesn't give them secrets.

---

## Fork / copy this repo and deploy it yourself

The goal: from a fresh copy, get local dev, staging, production and a PR preview working on **your** Cloudflare
account. Allow about 20 minutes. The free Workers and Pages plans are enough.

### 0. What you need

- A GitHub account and a [Cloudflare account](https://dash.cloudflare.com/sign-up)
- Node 22+ and Corepack (`corepack enable`)
- A **workers.dev subdomain**: open _Workers & Pages_ in the Cloudflare dashboard once and it asks you to pick
  one, e.g. `my-team`. Worker URLs then look like `https://<worker>.my-team.workers.dev`.

### 1. Get your own copy

Either **fork** it on GitHub, or copy it into a new repo (avoids the fork restrictions on Actions):

```sh
git clone https://github.com/<you>/ng-nest-monorepo-startup-boilerplate.git my-app
cd my-app
# optional: start a fresh history in your own repo
rm -rf .git && git init -b main && git add -A && git commit -m "Initial commit"
git remote add origin git@github.com:<you>/my-app.git && git push -u origin main
```

> **Forks:** GitHub disables Actions on forks by default. Turn them on under _Actions → "I understand my workflows,
> go ahead and enable them"_.

### 2. Choose unique Cloudflare names (recommended)

Pages project names are **globally unique** (`<project>.pages.dev`), so `boilerplate-web` is probably taken.
Pick your own names and replace them everywhere in one go:

```sh
API=myapp-api   # Worker base name   (→ myapp-api-staging, myapp-api-production, myapp-api-pr-N)
WEB=myapp-web   # Pages project name (→ myapp-web.pages.dev)

grep -rlE 'boilerplate-(api|web)' apps .github tools README.md CLAUDE.md \
  | xargs perl -pi -e "s/boilerplate-api/$API/g; s/boilerplate-web/$WEB/g"
```

That updates `apps/backend/wrangler.toml` (Worker names and CORS origins) and the `WORKER_BASE_NAME` / `PAGES_PROJECT`
env values in `.github/workflows/*`. Renaming the `@boilerplate/` TypeScript scope is optional and purely cosmetic.

### 3. Install and check everything locally

```sh
pnpm install
pnpm nx run-many -t lint test typecheck build
pnpm dev     # open http://localhost:4200 and you should see "Hello, world!"
```

### 4. Log in to Cloudflare and create the Pages project

```sh
pnpm exec wrangler login                 # opens a browser (OAuth)
pnpm exec wrangler whoami                # note your Account ID
pnpm exec wrangler pages project create "$WEB" --production-branch=main
```

`--production-branch=main` matters: deployments to branch `main` count as **production**, and every other branch
(`staging`, `pr-12`, …) becomes a preview alias at `https://<branch>.$WEB.pages.dev`.

### 5. (Optional) First deploy from your laptop

This step is a quick way to confirm your account setup before involving CI, and it also gives you the Worker URLs
that step 6 asks for.

```sh
export CLOUDFLARE_ACCOUNT_ID=<your account id>
export PAGES_PROJECT="$WEB"

tools/ci/deploy-backend.sh staging
# → prints e.g. https://myapp-api-staging.my-team.workers.dev
curl https://myapp-api-staging.my-team.workers.dev/api/hello

tools/ci/deploy-frontend.sh staging https://myapp-api-staging.my-team.workers.dev staging
# → https://staging.myapp-web.pages.dev  (shows "Backend env: staging")
```

Do the same with `production` and branch `main` if you want production up before CI:

```sh
tools/ci/deploy-backend.sh production
tools/ci/deploy-frontend.sh main https://myapp-api-production.my-team.workers.dev production
```

### 6. Create a Cloudflare API token for CI

Cloudflare dashboard → _My Profile → API Tokens → Create Token → Custom token_ with these permissions:

| Scope   | Permission       | Access |
| ------- | ---------------- | ------ |
| Account | Workers Scripts  | Edit   |
| Account | Cloudflare Pages | Edit   |
| Account | Account Settings | Read   |
| User    | User Details     | Read   |
| User    | Memberships      | Read   |

Limit it to your account under _Account Resources_.

### 7. Configure GitHub

In _Settings → Environments_, create three environments: **`preview`**, **`staging`** and **`production`**. To gate
production deploys behind an approval, add yourself as a _Required reviewer_ on `production`.

In _Settings → Secrets and variables → Actions_, add:

| Kind     | Name                    | Value                                                                      |
| -------- | ----------------------- | -------------------------------------------------------------------------- |
| Secret   | `CLOUDFLARE_API_TOKEN`  | the token from step 6                                                      |
| Secret   | `CLOUDFLARE_ACCOUNT_ID` | from `wrangler whoami`                                                     |
| Variable | `STAGING_API_URL`       | `https://<API>-staging.<subdomain>.workers.dev`                            |
| Variable | `PROD_API_URL`          | `https://<API>-production.<subdomain>.workers.dev` (or your custom domain) |

You can put these at repository level, or put `PROD_API_URL` on the `production` environment only. If you scope the
Cloudflare secrets to environments instead, add them to all three: every job that talks to Cloudflare (including PR
cleanup, which runs in `preview`) declares one of them. `STAGING_API_URL` is also read by `preview` jobs, so if you
scope it, add it to both `preview` and `staging`.
The Worker URLs follow the pattern `https://<worker-name>.<workers.dev subdomain>.workers.dev`, so you can fill them in
even if you skipped step 5.

> The production workflow pushes the `prod-*-latest` tags with `GITHUB_TOKEN` and declares `contents: write` itself.
> If your organization locks workflow permissions to read-only, allow write under
> _Settings → Actions → General → Workflow permissions_.

### 8. Run the pipeline end to end

1. **Staging:** go to _Actions → Deploy Staging → Run workflow_ on `main` and tick **force** to deploy both apps.
   Open `https://staging.<WEB>.pages.dev`; it should show _Backend env: staging_.
2. **PR preview:** make a branch that touches the shared package, so **both** previews deploy:
   ```sh
   git switch -c test/preview
   sed -i.bak "s/Hello, \${who}!/Hi there, \${who}!/" packages/shared-types/src/lib/hello.dto.ts && rm packages/shared-types/src/lib/hello.dto.ts.bak
   sed -i.bak "s/Hello, /Hi there, /g" packages/shared-types/src/lib/hello.dto.spec.ts apps/backend/src/app/app.controller.spec.ts && rm -f packages/shared-types/src/lib/*.bak apps/backend/src/app/*.bak
   git commit -am "test: preview pipeline" && git push -u origin test/preview
   ```
   Open a PR. Within a few minutes a comment lists `https://pr-<N>.<WEB>.pages.dev` and the
   `<API>-pr-<N>` Worker, and the page says _Hi there, world!_ with _Backend env: preview_.
   (To test the frontend-only path instead, change only `apps/frontend`: no Worker is deployed and the preview calls staging.)
3. **Cleanup:** close or merge the PR. **PR Cleanup** deletes the `<API>-pr-<N>` Worker and the `pr-<N>` Pages
   deployments. Check with `pnpm exec wrangler deployments list --name <API>-pr-<N>`, which should now fail.
4. **Merge → staging:** merging into `main` runs **Deploy Staging** for whatever changed.
5. **Production:** go to _Actions → Promote to Production → Run workflow_ on `main` and pick `changed` (or `both` the
   first time). Approve it if you set up reviewers. Check `https://<WEB>.pages.dev`, and confirm the
   `prod-frontend-latest` / `prod-backend-latest` tags moved with `git fetch --tags && git tag`.

### Troubleshooting

| Symptom                                                | Fix                                                                                                                                                                                           |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page shows _Could not reach the API_                   | Check the browser console. A CORS error means you need the Pages origin in `CORS_ORIGINS` / `CORS_ORIGIN_PATTERNS` for that env in `wrangler.toml`. Otherwise check the `*_API_URL` variable. |
| `Project not found` from `wrangler pages deploy`       | Create the Pages project (step 4) with exactly the `PAGES_PROJECT` name used in the workflows.                                                                                                |
| `Authentication error [code: 10000]`                   | The API token is missing a permission from step 6, or is scoped to another account.                                                                                                           |
| PR workflow validated but deployed nothing             | Nothing deployable was affected (e.g. a README-only change), or the PR came from a fork, which gets no secrets.                                                                               |
| Staging deployed nothing after a merge                 | Nx compares against the last successful staging run. Use **Run workflow → force**.                                                                                                            |
| Worker error `Code generation from strings disallowed` | A dependency uses `eval` / `new Function` (e.g. Fastify, ajv). Workers forbid it, so use a different library.                                                                                 |
| Worker error `Could not resolve "<optional nest pkg>"` | Add it to the `[alias]` table in `wrangler.toml`, or install it if you actually use it.                                                                                                       |

---

## Tearing it down

```sh
cd apps/backend
pnpm exec wrangler delete --env staging --force
pnpm exec wrangler delete --env production --force
pnpm exec wrangler delete --name <API>-pr-<N> --force       # any leftover previews
pnpm exec wrangler pages project delete <WEB>
```

---

## Design notes and deviations

- **Express, not Fastify, on Workers.** Fastify's router (`find-my-way`) and serializers generate code with
  `new Function`, which the Workers runtime blocks. Nest uses its Express adapter instead and listens on a virtual
  port inside the isolate. `cloudflare:node`'s `handleAsNodeRequest` feeds each request to it.
- **Decorator metadata.** wrangler bundles with esbuild, which doesn't emit `emitDecoratorMetadata` (Nest's DI
  depends on it). So `build.worker.mjs` transpiles our own TypeScript with `tsc` and leaves the npm packages for
  wrangler to bundle.
- **Path aliases, not TS project references.** Angular doesn't support project references, so apps resolve
  `@boilerplate/shared-types` through `tsconfig.base.json` paths. `packages/shared-types` is still a pnpm workspace package.
- **Build-time frontend config.** The API URL is compiled into each environment's frontend build. If you'd rather
  build once and promote the same artifact, switch to a runtime `config.json`.
- **Not included yet:** Supabase / Hyperdrive (there's a commented example in `wrangler.toml`), Tailwind, auth and Stripe.
