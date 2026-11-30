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
  db/                 schema.ts, migrations/ (drizzle-kit), index.ts (Neon HTTP for *.neon.tech, node-postgres otherwise)
  lib/llm.ts          the only place model clients are built (see "LLM layer")
  lib/llmSchemas.ts   every Zod schema used for structured output
  lib/strictJsonSchema.ts  Zod -> OpenAI strict JSON Schema
  routes/<feature>/   route.ts / routes.ts, db.ts, types.ts, services/
  shared/             cross-feature services and utils (e.g. LaTeX repair)
  tests/              offline vitest tests (fake OpenAI endpoint, PGlite in-process Postgres; no network, no Docker)
  scripts/smoke.ts    real-API smoke test
  evals/              eval harness (`pnpm eval`): videos.json, judge/ prompts, RESULTS.md; .cache/ is gitignored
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

- ../backend and ../experiment are the original repos and still deploy the live site at notetubeai.com. Read them if useful, but never modify them.
- Never use the DATABASE_URL from ../backend/.env. It's the production database, and migrations 0003 and 0004 drop columns the live site still reads. Only use a local database.
- Ask me before every commit. If I say yes, commit and push to the `notetube` repo on GitHub. Don't create anything else on GitHub. Never force-push, never rewrite history that's already been pushed, and never change the GitHub repo's visibility or settings.
- Never print secret values (API keys, tokens) in your output, and never commit them.
- If something in this prompt doesn't match what you find in the code, stop and tell me instead of guessing.
