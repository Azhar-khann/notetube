# Notetube

Notetube turns YouTube videos and playlists into structured lessons: AI breakdowns,
notes, quizzes, mind maps, readings and a tutor chat grounded in the transcript.

It started as a paid SaaS split across two repos (`../backend`, `../experiment`).
This repo combines them and is becoming a **free, open-source portfolio project**:
billing is gone, anyone can self-host it, and the code should read well to someone
browsing it on GitHub. It is a single-user app: each person runs it on their own
machine with their own OpenAI key in their own `.env`.

## Layout

```
apps/api   Express + Drizzle (Postgres) + LangChain/OpenAI backend   (@notetube/api)
  index.ts            entry; `import 'dotenv/config'` must stay the first import
  middleware/auth.ts  attaches the single local user to every request (see "Single-user model")
  middleware/demoMode.ts  read-only demo guard: DEMO_ROUTES allowlist, 403 for the rest (see "Demo mode")
  db/                 schema.ts, migrations/ (drizzle-kit), index.ts (Neon HTTP for *.neon.tech, node-postgres otherwise)
  lib/llm.ts          the only place model clients are built (see "LLM layer")
  lib/llmSchemas.ts   every Zod schema used for structured output
  lib/strictJsonSchema.ts  Zod -> OpenAI strict JSON Schema
  routes/<feature>/   route.ts / routes.ts, db.ts, types.ts, services/
  routes/demo/        the demo's nightly date refresh (GET /demo/refresh-dates, see "Demo mode")
  shared/             cross-feature services and utils (e.g. LaTeX repair)
  tests/              offline vitest tests (fake OpenAI endpoint, PGlite in-process Postgres; no network, no Docker)
  scripts/smoke.ts    real-API smoke test
  evals/              eval harness (`pnpm eval`): videos.json, judge/ prompts, RESULTS.md; .cache/ is gitignored
  demo/               demo seed (`pnpm demo:seed`): content.ts (layout and hand-written data), build.ts (cache -> rows),
                      database.ts, generate.ts (`demo:generate`: the cached roadmap and recommendations),
                      readings.ts (`demo:readings`), dates.ts (`demo:dates`), check.ts (`demo:check`)
  vercel.json         Vercel config for the deployed demo: only the nightly cron
apps/web   Next.js 14 (App Router) frontend, TanStack Query  (@notetube/web)
docker-compose.yml    local Postgres 16 (notetube/notetube@localhost:5432/notetube)
```

pnpm workspace, one lockfile at the root (`pnpm-lock.yaml`). Node >= 20, pnpm 9.

## Commands (from the repo root)

```
pnpm install                      # install both apps
pnpm run setup                    # install + db:up + db:migrate (`pnpm setup` is a pnpm built-in)
pnpm dev                          # API on 127.0.0.1:3001 and web on 127.0.0.1:3000 (dev:api / dev:web for one)
pnpm test                         # offline API tests (vitest)
pnpm typecheck                    # tsc --noEmit in both apps
pnpm build                        # build both apps
pnpm db:up                        # start local Postgres (docker compose)
pnpm db:migrate                   # apply drizzle migrations to DATABASE_URL
pnpm --filter @notetube/api db:generate   # new migration after editing db/schema.ts
pnpm --filter @notetube/api smoke [videoId]   # REAL OpenAI + Scrape Creators calls; costs money
pnpm eval --validate              # fetch and check the eval videos' transcripts (cached)
pnpm eval --dry-run               # estimated cost of an eval run; spends nothing
pnpm eval [--videos 1,4] [--budget 5]   # REAL OpenAI calls (cached); writes apps/api/evals/RESULTS.md
pnpm demo:seed [--reset]          # fill an EMPTY database with the read-only demo, from the eval cache; no API calls
pnpm --filter @notetube/api demo:generate [--run]  # cost estimate; --run makes the demo roadmap and recommendations (REAL calls, cached)
pnpm --filter @notetube/api demo:readings [--run] [--cap 6]  # cost estimate; --run makes readings for every topic (REAL calls, cached, hard cap)
pnpm --filter @notetube/api demo:dates [--age N]  # move the demo's dates forward to today (--age: back N days, for testing)
pnpm demo:check <api-url> <site-url> [--refresh]  # check a running demo end to end; --refresh also runs the date refresh
```

`GET http://localhost:3001/home` returns "Hello World" when the API is up.

CI (`.github/workflows/ci.yml`) runs install, typecheck, the offline tests and the web
build on every push and pull request. It has no secrets; the evals and smoke test never
run there.

## Evals

- `apps/api/evals/` measures quality (deterministic checks + an LLM judge), cost and
  latency of the pipeline on the videos in `videos.json`. The judge is `EVAL_JUDGE_MODEL`
  (default `gpt-6.2-sol`) and must differ from the models compared.
- `evals/.cache/` holds transcripts, raw outputs and judge evidence derived from the
  creators' videos. Never commit it; commit only the harness, `videos.json`, the judge
  prompts, `RESULTS.md` (aggregates and short judge reasons, no transcript quotes) and
  `findings.md` (hand-written notes, such as before/after numbers, that the report
  copies into `RESULTS.md`).
- Prices live in `evals/pricing.ts`; update them when OpenAI changes its prices.

## Single-user model

- There are no accounts and no sign-in. On startup the API uses the oldest row in
  `users` as the local user (creating "Local user", with no email, if the table is
  empty) and logs a warning if there is more than one. `middleware/auth.ts` attaches
  it to every request as `req.user`.
- Every table keeps its `user_id`, so auth could be added back later without touching
  the route handlers.
- There is no authentication, so both apps listen on 127.0.0.1 only: the API via
  `HOST` (default `127.0.0.1`), the web app via `-H 127.0.0.1` in its `dev`/`start`
  scripts (its server-rendered pages include the user's data). Only bind to `0.0.0.0`
  on a network you trust.

## Demo mode

A read-only demo that costs nothing to run: `DEMO_MODE=true` in both apps. It looks exactly like
the app: every page, tab and button is there, and anything that would write or call a model does
nothing (with a tooltip) and is refused by the API.

- Data: `pnpm demo:seed` writes the 15 eval videos (5 categories, 10 collections) and a demo
  user's week: progress and a streak, 5 goals (one achieved), a few taken quizzes, notes and
  timestamp notes, a roadmap with some of it done, notifications and recommendations.
  - Every generated part comes from `gpt-6.1-terra`. The videos come from the cached eval run.
    The roadmap and recommendations come from `evals/.cache/demo/`, which
    `demo:generate --run` makes once with the app's own generators, checking each YouTube link
    with oEmbed.
  - Readings cover every topic, as in the app. The evals made them only for each video's first
    topic; `demo:readings --run` makes the rest once with the app's generator (through the eval
    harness, so calls are cached and counted against `--cap`) and checks every link
    (`evals/.cache/demo/readings/`). The seed refuses to run until every topic has readings.
  - What a user would type or do (goals, notes, timestamp notes on ten videos, two roadmap
    resources, quiz scores, progress) is hand-written in `demo/content.ts`. Timestamp notes come
    from the breakdowns, never the transcripts, and the seed checks each is within the part watched.
  - Notifications are made by the app's own goal checks, run once by the seed.
  - The seed needs `evals/.cache/` locally and checks everything is there before connecting. It
    prints the database it writes to, and refuses any database that isn't empty, or that holds
    the demo data unless `--reset` is passed.
  - It stores no transcript text (chapter `transcript` fields are empty).
  - It drops readings whose link check was a 404 or DNS error, and roadmap and recommendation
    links that don't resolve. Hand-checked exceptions live in `KNOWN_BROKEN_LINKS` and
    `MISLABELLED_ROADMAP_LINKS`.
  - Dates are relative to when it runs, in UTC days like the dashboard's `CURRENT_DATE`.
  - The demo user's id is fixed (`DEMO_USER_ID`).
- API: `middleware/demoMode.ts` serves only `DEMO_ROUTES`, the reads the demo pages make, and
  answers everything else with a 403 pointing to the repo. It is an allowlist because some GETs
  write or call a model. Add a route there only if it neither writes nor calls a model. Also
  in demo mode:
  - `getChatModel` throws, so the API runs without `OPENAI_API_KEY`.
  - Startup neither creates a user nor cleans up tasks.
  - `POST /quiz/submit` grades without saving.
  - `GET /notifications` lists without creating reminders, and `GET /user/recommendations`
    serves the saved ones without generating.
- Dates: `routes/demo/db.ts` moves every date the demo user's rows hold forward by whole days, so
  the last watched video is always today and the dashboard reads the same every day.
  - It runs as one statement, never moves dates backwards, and moves nothing on a second run the
    same day. A compare-and-swap on the demo user's row makes a duplicate or concurrent run a no-op.
  - `DEMO_DATE_COLUMNS` lists every date column; a test fails when the schema gains one it lacks.
  - `GET /demo/refresh-dates` runs it nightly (Vercel Cron, `apps/api/vercel.json`). It is the one
    route outside `DEMO_ROUTES`: mounted before the guard, it answers only in demo mode and only
    to `Authorization: Bearer $CRON_SECRET`.
- Web: `DEMO_MODE` is inlined at build time (`next.config.mjs`), so build with it set.
  - `lib/demo.ts` holds the flag and the tooltip texts.
  - `DemoBanner` sits on every page. Fixed and full-height elements subtract `--demo-banner-h`,
    which is 0 outside demo mode.
  - Controls that only open or show something work: dialogs, menus, edit forms, delete
    confirmations. `DemoDisabled` wraps only the control that saves, deletes, generates or calls
    AI (a dialog's submit, `AlertDialog`'s confirm). It keeps its look; an `inert` wrapper takes
    the click and shows a tooltip. Forms that submit on Enter also return early in demo mode.
  - The notes editor can be typed in and formatted but never saves: autosave is off, and "Not
    saved in the demo" shows where the save status would. Background writes (watch progress)
    don't fire.
- Locally: create an empty database and run migrations against it, then the seed:
  `DATABASE_URL=postgres://notetube:notetube@localhost:5432/notetube_demo pnpm demo:seed`.
  Then run the API with `DEMO_MODE=true OPENAI_API_KEY=` and the same `DATABASE_URL`, and the
  web app with `DEMO_MODE=true`.

## Deploying the demo

Live at https://www.notetubeai.com and https://notetube-demo.vercel.app (API:
https://notetube-demo-api.vercel.app), on Vercel Hobby and Neon's free tier, with no model calls:
it costs nothing.

- Two Vercel projects, Git-connected to this repo (production branch `main`). Each skips deploys
  when its root directory didn't change. Both use region `cle1` (next to Neon's us-east-2) and Node 22.x.
  - `notetube-demo-api`: root `apps/api`, Express preset. `index.ts`'s default export runs as one
    function; it only listens itself when `VERCEL` is unset. Env: `DEMO_MODE=true`, `DATABASE_URL`
    (Neon, pooled), `FRONTEND_URL`, and `CRON_SECRET` (Production only). `FRONTEND_URL` lists
    every origin the site is served from, comma-separated, for CORS:
    `https://www.notetubeai.com,https://notetube-demo.vercel.app`. Add a domain there when the site
    gets a new one, or its pages can't read the API.
  - `notetube-demo`: root `apps/web`, Next.js. Domains: `www.notetubeai.com`, `notetubeai.com`
    (redirects to www) and `notetube-demo.vercel.app`. Env: `DEMO_MODE=true`,
    `NEXT_PUBLIC_BACKEND_URL`, `NEXT_PUBLIC_APP_URL` (`https://www.notetubeai.com`, for the
    canonical link, robots and sitemap), all inlined at build time (redeploy after changing them).
  - The demo settings apply to Production and Preview, so no deployment runs outside demo mode.
    Previews can't load data in the browser: CORS allows only the production site.
  - No OpenAI, Scrape Creators or LangSmith keys in either project.
- Never connect this repo to the old `notetube-backend` / `notetube-frontend` projects. They still
  deploy from `../backend` and `../experiment`, so the Vercel GitHub app must keep those two repos
  selected alongside this one.
- The demo database is `DEMO_DATABASE_URL` in `apps/api/.env`; never print or commit it. Deploys never
  touch it. Migrate it with `DATABASE_URL` set to it with `-pooler` removed from the host
  (`pnpm db:migrate`), then seed it from a machine with the eval cache (`pnpm demo:seed`).
  The nightly refresh keeps the dates current; re-seed (`pnpm demo:seed --reset`, which replaces
  only the demo user's rows) only after changing the demo content.
- After a deploy, check both sites: `pnpm demo:check https://notetube-demo-api.vercel.app <site>`, with
  `https://www.notetubeai.com` and `https://notetube-demo.vercel.app`.
  `--refresh` also runs the date refresh, with `CRON_SECRET` from `apps/api/.env` (it must match
  the project's).
- Quirks: the cron fires between 00:00 and 00:59 UTC, so until then the site shows yesterday's
  state (the chart's last bar empty, goals a day closer). Monthly learning hours count only the
  current calendar month, so they dip in a month's first days.

## Environment

- `apps/api/.env` and `apps/web/.env.local` are gitignored; `.env.example` in each app
  lists every variable. Never commit env files.
- `DATABASE_URL` must point at the local docker-compose database.
- `SCRAPE_CREATORS_API_KEY` is optional. Single videos always try the free YouTube
  captions (+ oEmbed for the title) first and fall back to Scrape Creators when the key
  is set, so it's recommended for reliability. Playlists require it.
- `MAX_VIDEOS_PER_USER` (optional) caps videos per user on a public demo instance,
  including playlist imports.

## LLM layer (rules)

- **Never construct a model client outside `apps/api/lib/llm.ts`.** No `new ChatOpenAI`,
  no provider SDKs in routes or services. Use `generateStructured`,
  `generateStructuredWithWebSearch`, `generateText` or `streamText` with an `LLMTask`.
- New task? Add it to `LLM_TASKS` and `TEMPERATURE` in `lib/llm.ts`.
- **Every new structured output gets a Zod schema added to `STRUCTURED_OUTPUT_SCHEMAS`
  in `lib/llmSchemas.ts`**, so `tests/strictSchemas.test.ts` checks it against OpenAI
  strict mode and the smoke script exercises it.
- Models: `gpt-6-luna` for every task except `videoBreakdown` and `videoDescription`,
  which default to `gpt-6.1-terra` (`DEFAULT_TASK_MODELS` in `lib/llm.ts`, chosen from
  the evals). `LLM_MODEL` sets one model for every task instead, and per-task
  `LLM_MODEL_<TASK>` overrides win over both. `LLM_REASONING_EFFORT` (default `low`) for
  reasoning models such as `gpt-6-luna`, and per-task `LLM_REASONING_EFFORT_<TASK>`
  overrides. Temperature is only sent to non-reasoning models.
- Strict mode can't express string lengths, so the original Zod schema validates every
  reply and one corrective retry feeds the errors back. Keep limits in Zod and say them
  in the prompt too.
- If a model rejects a parameter or schema, fix it in `lib/llm.ts` or
  `lib/strictJsonSchema.ts` and add an offline test in `apps/api/tests`.

## Conventions

- Conventional commits (`fix(api): …`, `feat(web): …`, `docs: …`), one logical change each.
- Run `pnpm typecheck && pnpm test` before committing; run the smoke script after
  changing prompts, schemas or `lib/llm.ts`.
- Don't refactor or restyle code you weren't asked to touch.

## Hard rules

- ../backend and ../experiment are the original repos. They still deploy the old Vercel projects (`notetube-backend`, `notetube-frontend`); www.notetubeai.com now serves the read-only demo from `notetube-demo` instead. Read them if useful, but never modify them, their Vercel projects or their settings.
- Never use the DATABASE_URL from ../backend/.env. It's the old production database, it still holds real users' data, and migrations 0003 and 0004 drop columns the old app reads. Only use a local database (and, for the demo, the Neon database in `DEMO_DATABASE_URL`).
- Ask me before every commit. If I say yes, commit and push to the `notetube` repo on GitHub. Don't create anything else on GitHub. Never force-push, never rewrite history that's already been pushed, and never change the GitHub repo's visibility or settings.
- Never print secret values (API keys, tokens) in your output, and never commit them.
- If something in this prompt doesn't match what you find in the code, stop and tell me instead of guessing.
