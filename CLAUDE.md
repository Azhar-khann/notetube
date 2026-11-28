# Notetube

Notetube turns YouTube videos and playlists into structured lessons: AI breakdowns,
notes, quizzes, mind maps, readings and a tutor chat grounded in the transcript.

It started as a paid SaaS split across two repos (`../backend`, `../experiment`).
This repo combines them and is becoming a **free, open-source portfolio project**:
billing is gone, anyone can self-host it, and the code should read well to someone
browsing it on GitHub.

## Layout

```
apps/api   Express + Drizzle (Postgres) + LangChain/OpenAI backend   (@notetube/api)
  index.ts            entry; `import 'dotenv/config'` must stay the first import
  db/                 schema.ts, migrations/ (drizzle-kit), index.ts (Neon HTTP for *.neon.tech, node-postgres otherwise)
  lib/llm.ts          the only place model clients are built (see "LLM layer")
  lib/llmSchemas.ts   every Zod schema used for structured output
  lib/strictJsonSchema.ts  Zod -> OpenAI strict JSON Schema
  routes/<feature>/   route.ts / routes.ts, db.ts, types.ts, services/
  shared/             cross-feature services and utils (e.g. LaTeX repair)
  tests/              offline vitest tests (fake OpenAI endpoint, no network, no DB)
  scripts/smoke.ts    real-API smoke test
apps/web   Next.js 14 (App Router) frontend, Clerk auth, TanStack Query  (@notetube/web)
docker-compose.yml    local Postgres 16 (notetube/notetube@localhost:5432/notetube)
```

pnpm workspace, one lockfile at the root (`pnpm-lock.yaml`). Node >= 20, pnpm 9.

## Commands (from the repo root)

```
pnpm install                      # install both apps
pnpm setup                        # install + db:up + db:migrate
pnpm dev                          # API on :3001 and web on :3000 (dev:api / dev:web for one)
pnpm test                         # offline API tests (vitest)
pnpm typecheck                    # tsc --noEmit in both apps
pnpm build                        # build both apps
pnpm db:up                        # start local Postgres (docker compose)
pnpm db:migrate                   # apply drizzle migrations to DATABASE_URL
pnpm --filter @notetube/api db:generate   # new migration after editing db/schema.ts
pnpm --filter @notetube/api smoke [videoId]   # REAL OpenAI + Scrape Creators calls; costs money
```

`GET http://localhost:3001/home` returns "Hello World" when the API is up.

## Environment

- `apps/api/.env` and `apps/web/.env.local` are gitignored; `.env.example` in each app
  lists every variable. Never commit env files.
- `DATABASE_URL` must point at the local docker-compose database.
- `SCRAPE_CREATORS_API_KEY` is optional for single videos (falls back to YouTube
  captions + oEmbed) and required for playlists.
- `MAX_VIDEOS_PER_USER` (optional) caps videos per user on a public demo instance.
- Local testing uses the original project's development Clerk instance (pk_test_ keys). Never use production (pk_live_) keys in this repo.

## LLM layer (rules)

- **Never construct a model client outside `apps/api/lib/llm.ts`.** No `new ChatOpenAI`,
  no provider SDKs in routes or services. Use `generateStructured`,
  `generateStructuredWithWebSearch`, `generateText` or `streamText` with an `LLMTask`.
- New task? Add it to `LLM_TASKS` and `TEMPERATURE` in `lib/llm.ts`.
- **Every new structured output gets a Zod schema added to `STRUCTURED_OUTPUT_SCHEMAS`
  in `lib/llmSchemas.ts`**, so `tests/strictSchemas.test.ts` checks it against OpenAI
  strict mode and the smoke script exercises it.
- Models: `LLM_MODEL` (default `gpt-4.1-mini`), per-task `LLM_MODEL_<TASK>` overrides,
  `LLM_REASONING_EFFORT` (default `low`) for reasoning models such as `gpt-6-luna`.
  Temperature is only sent to non-reasoning models.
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
- Never use the DATABASE_URL from ../backend/.env. It's the production database, and migration 0003 drops columns the live site still reads. Only use a local database.
- Don't push, don't add a git remote, and don't create anything on GitHub.
- Never print secret values (API keys, tokens) in your output, and never commit them.
- If a step needs the Clerk keys, pause and ask me to fill them in.
- If something in this prompt doesn't match what you find in the code, stop and tell me instead of guessing.
