# Notetube

[![CI](https://github.com/Azhar-khann/notetube/actions/workflows/ci.yml/badge.svg)](https://github.com/Azhar-khann/notetube/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Turn YouTube videos and playlists into structured lessons: an AI breakdown with timed chapters, quizzes, readings, a mind map and a tutor chat grounded in the transcript.

**[Live demo](https://www.notetubeai.com)** · **[Eval results](apps/api/evals/RESULTS.md)** · [Run it yourself](#run-it-yourself)

![The read-only demo: dashboard, library, a lesson, its breakdown, quiz and readings, and a roadmap](docs/images/demo.gif)

## What it does

- **Lessons from videos.** Paste a YouTube video or playlist. Notetube fetches the transcript and splits the video into topics and timed chapters.
- **Breakdown.** A title and overview, each topic's key points with timestamps, key takeaways and a mind map.
- **Quizzes** for every topic, with a score and a per-topic performance chart.
- **Readings** for every topic, found with web search.
- **Tutor chat** that answers from the parts of the transcript that matter for the question.
- **Notes.** Timestamped notes that jump to their moment in the video, and a rich-text editor with LaTeX math.
- **Organization and progress.** Categories and collections, AI roadmaps for a subject you want to learn, goals, streaks and a dashboard.

| Dashboard | Breakdown |
|---|---|
| ![Dashboard](docs/images/dashboard.png) | ![Breakdown](docs/images/breakdown.png) |
| **Quiz** | **Roadmap** |
| ![Quiz](docs/images/quiz.png) | ![Roadmap](docs/images/roadmap.png) |

## Background

I built Notetube on my own from 2025 to early 2026 and ran it as a paid hosted product until it closed in November 2026. It had more than 800 sign-ups and around 10 paying customers. When it closed, I open-sourced it as a single-user app that you run on your own machine with your own OpenAI key. Billing and accounts are gone.

## AI engineering

Every model call goes through one file, [`apps/api/lib/llm.ts`](apps/api/lib/llm.ts). The pipeline is measured by an eval harness on 15 videos. The numbers below come from [RESULTS.md](apps/api/evals/RESULTS.md) and [findings.md](apps/api/evals/findings.md).

### The pipeline

```mermaid
flowchart TD
    subgraph onAdd["When a video is added"]
        link["YouTube link"] --> captions["Free YouTube captions<br/>+ oEmbed for the title"]
        captions -- "no captions, key set" --> sc["Scrape Creators<br/>(optional; needed for playlists)"]
        captions --> transcript["Timed transcript"]
        sc --> transcript
        transcript --> long{"Longer than<br/>2 hours?"}
        long -- no --> breakdown["Breakdown: topics and timed chapters"]
        long -- yes --> parts["2-hour parts, in order: each gets its<br/>time range and the previous part's summary"]
        parts --> breakdown
        breakdown --> chapters["Simplified chapters"] --> description["Description"]
    end
    description --> db[("Postgres")]
    subgraph onOpen["When a tab is first opened (saved for next time)"]
        title["Title and overview"] --> enhance["Topic enhancement<br/>one call per topic, in parallel"] --> extras["Key takeaways and mind map<br/>in parallel"]
        quiz["Quiz questions<br/>one call per topic, in parallel"]
        readings["Readings with OpenAI web search<br/>one call per topic, in parallel"]
        routing["Chat: topic routing picks<br/>the topics that answer it"] --> answer["Answer from those topics'<br/>transcript, streamed"]
    end
    db -. "Breakdown" .-> title
    db -. "Quiz" .-> quiz
    db -. "Readings" .-> readings
    db -. "Chat" .-> routing
```

The breakdown is the step every other feature builds on. Videos over 2 hours are broken down in 2-hour parts, one call per part, and each part is repaired to cover exactly its own range (see [the bug the evals found](#bugs-the-evals-caught)).

### Structured output

- Each structured task has a Zod schema in [`lib/llmSchemas.ts`](apps/api/lib/llmSchemas.ts). [`lib/strictJsonSchema.ts`](apps/api/lib/strictJsonSchema.ts) turns it into a JSON Schema that OpenAI's strict mode accepts: every property required, `additionalProperties: false`, optional fields as nullable, and the keywords strict mode rejects (string lengths, most formats, defaults) removed.
- The reply is validated again with the original Zod schema, which keeps those limits. If it fails, one corrective retry sends the model its reply and the validation errors.
- The web-search tasks (readings, recommendations) use the same strict format through the Responses API.
- LaTeX repair: in JSON, `\frac` is a form feed followed by `rac`, and `\times` a tab followed by `imes`. A repair step in [`shared/utils/fixLatexBackslashes.ts`](apps/api/shared/utils/fixLatexBackslashes.ts) turns those characters back into LaTeX commands before validation.
- [`tests/strictSchemas.test.ts`](apps/api/tests/strictSchemas.test.ts) checks every schema against strict mode's rules.

### Choosing a model per task

Both candidate models ran the whole pipeline on all 15 videos (one run each, reasoning effort `low`):

|  | gpt-6-luna | gpt-6.1-terra |
|---|---|---|
| Breakdown: faithful to the transcript (judge, 1-5) | 3.93 | 4.40 |
| Chapters: title and summary match the time range | 4.44 | 4.80 |
| Chapter boundaries exactly on a multiple of 30 s (chance: about 3%) | 48% | 5% |
| Quiz: marked answer is correct | 4.92 | 4.95 |
| Chat: answers the question | 4.69 | 4.91 |
| Readings: source quality | 4.77 | 4.62 |
| Pipeline cost per video | $0.034 | $0.156 |
| Processing time per video (mean) | 29.7 s | 42.5 s |

The app uses gpt-6.1-terra for the breakdown and the description and gpt-6-luna for everything else, which comes to **$0.062 per video** ($0.063 per hour of video).

- **Breakdown.** gpt-6.1-terra's breakdowns were more faithful (all 15 scored 4 or 5, against 12 of 15) and its chapter times followed the content. gpt-6-luna put about half of its chapter boundaries on round numbers. On "Let's build GPT" all 16 were round (7:30, 12:00, 15:00…) and one section started about 4 minutes off.
- **Description.** gpt-6-luna went over the 150-character limit on 3 of 15 videos.
- **Everything else.** On quizzes, chat and readings the two scored close, each ahead on some criteria, and gpt-6-luna costs about a fifth as much.

### Evals

`pnpm eval` runs the app's own functions on [15 public videos](apps/api/evals/videos.json), from a 2:30 explainer to a 4:20:39 course (14.6 hours in total). It records cost from token usage and latency per call, and checks quality three ways:

- **Deterministic checks.** Chapters cover the video with no gaps or overlaps, every quiz question has 4 distinct choices and a valid answer, reading links return HTTP 200, chat routing picks topics that cover the answer, and descriptions stay under 150 characters.
- **An LLM judge.** gpt-6.2-sol, a different and stronger model, scores faithfulness, coverage, chapter accuracy, quiz correctness, chat answers and readings from 1 to 5, with the relevant transcript excerpt as evidence. It's in the same family as the models it grades, so its scores were also checked by hand.
- **A human check.** 30 of the judge's scores were scored again by hand. On a random sample of 20 the hand score was the same 95% of the time and within one point every time. On the judge's 10 lowest scores it was the same 80% of the time. The one real disagreement was a too-strict fail: the judge failed a correct SQL answer because it said `students` where the video's table is `student`, though the question never names the table. Reading all 45 of the judge's chat answer spans against the transcripts found 5 wrong. Correcting them moved routing from 41 to 44 of 45 for gpt-6-luna and from 38 to 41 for gpt-6.1-terra.

On the final run every step succeeded on every video, no reply needed the corrective retry, and every breakdown covered its video with no gaps or overlaps.

#### Bugs the evals caught

- **Long videos.** Each 2-hour part was told to cover the whole video, though it only sees its own transcript. The first part ended with a placeholder chapter for "the rest of the video", and the second made up chapters for the first two hours. The coverage check caught the overlaps (12,684 s and 31,278 s on the two long videos) and the judge gave all four breakdowns 2/5 for faithfulness. Each part is now told its own time range, and a deterministic repair clips its chapters to it. After the fix there was no overlap, and all four scored 4/5 for faithfulness.
- **Stalled calls.** A few calls hung for about 5 minutes before the SDK retried them. `lib/llm.ts` now sets a 2-minute request timeout. The next stall was cut off at 2 minutes, and the retry succeeded in 30 s.

### Reliability

- **Transcripts.** Free YouTube captions first, then Scrape Creators when the key is set. Without a key, the error says how to fix it.
- **Model calls.** A 2-minute timeout and up to 3 transport retries (429, 5xx, timeouts) in the OpenAI SDK, then one corrective retry for invalid output.
- **Long videos.** After each part, a deterministic repair drops chapters outside the part, clips the rest and closes gaps.
- **Generation tasks.** Each long generation is tracked in Postgres with its current step. A second request while one is running gets a 409, and tasks orphaned by a restart are cleaned up at startup.
- **Links.** The app doesn't check links when it generates them. The evals check every reading link: 45 of 47 (gpt-6-luna) and 41 of 47 (gpt-6.1-terra) returned HTTP 200, and most of the rest refused automated clients. The hosted demo's links were checked when its content was built, and dead ones were dropped.

## Architecture

```mermaid
flowchart LR
    browser["Browser"] --> web["apps/web<br/>Next.js 14, App Router<br/>TanStack Query"]
    browser -- "REST, chat streamed over SSE" --> api["apps/api<br/>Express"]
    web -- "server-side rendering" --> api
    api --> db[("Postgres 16<br/>Drizzle ORM")]
    api --> llm["lib/llm.ts<br/>LangChain"] --> openai["OpenAI API<br/>incl. web search"]
    api --> yt["YouTube captions<br/>+ oEmbed"]
    api -.-> sc["Scrape Creators<br/>(optional)"]
```

```
apps/api             Express API (@notetube/api)
  lib/llm.ts         every model client and call
  lib/llmSchemas.ts  Zod schemas for every structured output
  routes/<feature>/  routes, database queries and services for each feature
  db/                Drizzle schema and migrations
  evals/             eval harness, RESULTS.md, findings.md
  tests/             offline tests
  demo/              the hosted demo's seed (not needed to self-host)
apps/web             Next.js frontend (@notetube/web)
docker-compose.yml   local Postgres 16
```

## Run it yourself

You need Node.js 20 or later, pnpm 9 (`corepack enable`), Docker for Postgres, and an OpenAI API key.

```sh
git clone https://github.com/Azhar-khann/notetube.git
cd notetube
cp apps/api/.env.example apps/api/.env          # then set OPENAI_API_KEY
cp apps/web/.env.example apps/web/.env.local
pnpm run setup    # install, start Postgres in Docker, run migrations
pnpm dev          # API on 127.0.0.1:3001, web app on 127.0.0.1:3000
```

Open http://localhost:3000. (`pnpm run setup`, not `pnpm setup`, which is a pnpm built-in.)

> [!WARNING]
> Notetube is a single-user app with no sign-in. Anyone who can reach it can read and change your data and spend your OpenAI credit. Both apps listen on 127.0.0.1 only. Don't put it on a public URL, and only bind it to 0.0.0.0 on a network you trust. The hosted demo is safe online only because it runs in `DEMO_MODE`: a read-only API and no model calls.

**Cost.** With the default models a video costs about $0.06 ($0.062 measured over the 15 eval videos). That covers adding the video, the Breakdown tab, a quiz for every topic, readings for one topic and three chat questions. The Readings tab makes readings for every topic, at about $0.02 per topic, since web search is billed per call.

**Environment.** Every variable is listed in `apps/api/.env.example` and `apps/web/.env.example`. The ones you may want:

| Variable | What it does |
|---|---|
| `OPENAI_API_KEY` | Required. |
| `DATABASE_URL` | Postgres connection string; `.env.example` points at the docker-compose database. |
| `SCRAPE_CREATORS_API_KEY` | Optional. Fallback when the free captions fail; required for playlists. |
| `LLM_MODEL`, `LLM_MODEL_<TASK>` | One model for every task, or one task's model (e.g. `LLM_MODEL_VIDEO_BREAKDOWN`). Unset: the per-task defaults above. |
| `LLM_REASONING_EFFORT`, `LLM_REASONING_EFFORT_<TASK>` | Reasoning effort for reasoning models (default `low`). |
| `MAX_VIDEOS_PER_USER` | Optional cap on the number of videos, playlist imports included. |
| `PORT`, `HOST`, `FRONTEND_URL` | API port (default `3001`), bind address (default `127.0.0.1`), and the web app's origin for CORS (default `http://localhost:3000`). |
| `NEXT_PUBLIC_BACKEND_URL` (web) | The API's URL (`http://localhost:3001` in `.env.example`). |
| `NEXT_PUBLIC_APP_URL` (web) | The site's URL, for canonical links and the sitemap. |

Other commands:

```sh
pnpm test                     # offline API tests
pnpm typecheck                # both apps
pnpm build                    # both apps
pnpm smoke [videoId]          # real OpenAI and Scrape Creators calls; costs money
pnpm eval --dry-run           # estimated cost of an eval run; spends nothing
```

## The hosted demo

[www.notetubeai.com](https://www.notetubeai.com) runs the same code with `DEMO_MODE=true` on Vercel's Hobby plan and Neon's free tier, so it costs nothing to run. It's read-only and makes no model calls. The API serves an allowlist of reads and refuses everything else, and the web app disables the controls that would save or generate. Its content was generated in advance with gpt-6.1-terra: the 15 eval videos, plus a roadmap, readings and recommendations made once with the app's own generators. A nightly cron moves the demo's dates forward, so the streak and charts look the same every day. [`apps/api/demo/`](apps/api/demo) exists only for this; you don't need it to self-host.

## Tests and CI

`pnpm test` runs the API tests offline. Model calls go to a fake OpenAI endpoint and Postgres runs in-process (PGlite), so they need no network, Docker or keys. They cover the strict-schema conversion, the LLM layer's retries and LaTeX repair, transcript fetching, long-video chapter repair, the demo guard and seed, among others. [CI](.github/workflows/ci.yml) runs install, typecheck, the tests and the web build on every push and pull request, with no secrets. The smoke test and the evals call real APIs and only run by hand.

## Tech stack

- **Web:** Next.js 14 (App Router), React 18, TanStack Query, Tailwind CSS, Tiptap, Recharts, KaTeX
- **API:** Node.js, Express, TypeScript, Drizzle ORM, PostgreSQL 16, LangChain with OpenAI, Zod
- **Tests:** Vitest, PGlite
- **Demo hosting:** Vercel, Neon

## License

[MIT](LICENSE)

## Author

Built by Azhar · [LinkedIn](https://www.linkedin.com/in/azhar-uddin-6419152a1) · [azharkhan.work.office@gmail.com](mailto:azharkhan.work.office@gmail.com)
