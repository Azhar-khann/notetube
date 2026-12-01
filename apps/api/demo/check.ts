// Read CRON_SECRET from apps/api/.env for --refresh.
import 'dotenv/config';

/**
 * Check a running read-only demo end to end, local or deployed:
 *
 *   pnpm demo:check <api-url> <site-url> [--refresh]
 *   pnpm demo:check https://notetube-demo-api.vercel.app https://notetube-demo.vercel.app
 *
 * - every read the demo pages make returns 200, and a quiz submission is graded but not saved
 * - writes and model calls are refused with the demo's 403
 * - the date refresh endpoint refuses callers without the cron secret
 * - CORS lets the site (and only the site) read the API's answers, refusals included
 * - the site's pages load and show the demo banner
 * Then it prints what the dashboard shows (streak, last 7 days, goal deadlines, notifications).
 * --refresh also calls the date refresh with CRON_SECRET from the environment, which moves
 * the demo's dates if they're behind (routes/demo/db.ts).
 *
 * It sends write requests only after a probe shows the API refuses them, and the probes
 * would fail validation on an API that isn't in demo mode, so nothing is ever written.
 */
import { DEMO_MODE_MESSAGE } from '../lib/demoMode';

type Reply = { status: number; headers: Headers; body: any };

let failures = 0;
function check(name: string, ok: boolean, detail = '') {
  if (!ok) failures++;
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? `  (${detail})` : ''}`);
}

function parseArgs(args: string[]) {
  const refresh = args.includes('--refresh');
  const urls = args.filter((a) => a !== '--refresh');
  if (urls.length !== 2 || !urls.every((u) => /^https?:\/\//.test(u))) {
    throw new Error('Usage: pnpm demo:check <api-url> <site-url> [--refresh]');
  }
  const [api, site] = urls.map((u) => u.replace(/\/+$/, ''));
  return { api, site, refresh };
}

async function main() {
  const { api, site, refresh } = parseArgs(process.argv.slice(2));
  const origin = new URL(site).origin;

  async function call(method: string, path: string, opts: { body?: unknown; headers?: Record<string, string>; base?: string } = {}): Promise<Reply> {
    const res = await fetch(`${opts.base ?? api}${path}`, {
      method,
      headers: { Origin: origin, ...(opts.body === undefined ? {} : { 'Content-Type': 'application/json' }), ...opts.headers },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      redirect: 'manual',
      signal: AbortSignal.timeout(60_000), // a cold start on Vercel and Neon can take a few seconds
    });
    const text = await res.text();
    let body: any = text;
    try {
      body = JSON.parse(text);
    } catch {
      // HTML or plain text
    }
    return { status: res.status, headers: res.headers, body };
  }

  console.log(`API:  ${api}\nSite: ${site}\n`);

  // Refuse to go on unless the API is the read-only demo. POST /categories with an empty
  // body fails validation (400) on an API that isn't, so this probe never writes.
  const probe = await call('POST', '/categories', { body: {} });
  check('the API is in demo mode (refuses writes with the demo message)', probe.status === 403 && probe.body?.message === DEMO_MODE_MESSAGE, `HTTP ${probe.status}`);
  if (probe.status !== 403) throw new Error('Stopping: this API is not the read-only demo, so no write requests will be sent to it.');

  // Ids to build the paths from: the "continue learning" collection and video, a goal, the roadmap.
  const current = (await call('GET', '/user/collections/current')).body;
  const [goal] = (await call('GET', '/goals')).body;
  const [roadmap] = (await call('GET', '/roadmaps')).body;
  const [category] = (await call('GET', '/categories')).body;
  if (!current?.id || !goal?.id || !roadmap?.id || !category?.id) throw new Error('Stopping: the API has no demo data (run pnpm demo:seed).');
  const c = current.id;
  const v = current.lastWatchedVideo.id;

  console.log('\nReads the demo pages make');
  const reads = [
    '/home', '/user', '/user/stats', '/user/collections/current', '/user/knowledge-structure', '/user/weekly-activity',
    '/user/monthly-learning-hours', '/user/recommendations', '/notifications', '/categories', `/collections/${c}`,
    `/collections/${c}/videos`, `/videos/${v}`, `/videos/${v}/breakdown`, `/videos/${v}/quiz`, `/videos/${v}/readings`,
    `/videos/${v}/messages`, `/videos/${v}/notes`, `/videos/${v}/timestamp-notes`, '/goals', `/goals/${goal.id}`,
    '/goals/categories-with-videos', '/roadmaps', `/roadmaps/${roadmap.id}`,
  ];
  for (const path of reads) {
    const res = await call('GET', path);
    check(`GET ${path}`, res.status === 200, `HTTP ${res.status}`);
  }

  const quizBefore = (await call('GET', `/videos/${v}/quiz`)).body;
  const answers = Object.fromEntries(quizBefore.topics.flatMap((t: any) => t.questions.map((q: any) => [String(q.id), 0])));
  const graded = await call('POST', `/videos/${v}/quiz/submit`, { body: { answers } });
  const quizAfter = (await call('GET', `/videos/${v}/quiz`)).body;
  check('POST quiz/submit grades the quiz', graded.status === 200 && graded.body?.quiz?.isSubmitted === true, `HTTP ${graded.status}`);
  check('...and saves nothing', JSON.stringify(quizAfter) === JSON.stringify(quizBefore));

  console.log('\nWrites and model calls (refused with the demo message)');
  const refused: Array<[string, string]> = [
    ['POST', '/videos/add-video'], ['POST', '/videos/add-playlist'], ['PUT', `/videos/${v}/progress`],
    ['POST', '/categories'], ['PUT', '/categories/reorder'], ['PUT', `/categories/${category.id}`], ['DELETE', `/categories/${category.id}`],
    ['POST', `/categories/${category.id}/collections`], ['PUT', `/collections/${c}`], ['DELETE', `/collections/${c}`],
    ['POST', `/videos/${v}/messages`], ['POST', `/videos/${v}/breakdown/generate`], ['GET', `/videos/${v}/breakdown/subtopics/x/details`],
    ['POST', `/videos/${v}/quiz/generate`], ['POST', `/videos/${v}/readings/generate`], ['PATCH', `/videos/${v}/readings/1/status`],
    ['PUT', `/videos/${v}/notes`], ['POST', `/videos/${v}/timestamp-notes`], ['PATCH', '/timestamp-notes/x'], ['DELETE', '/timestamp-notes/x'],
    ['POST', '/goals'], ['PATCH', `/goals/${goal.id}`], ['DELETE', `/goals/${goal.id}`], ['POST', `/goals/${goal.id}/videos`],
    ['DELETE', `/goals/${goal.id}/videos/${v}`], ['PATCH', '/notifications/x/read'], ['PATCH', '/notifications/read-all'],
    ['POST', '/roadmaps'], ['PATCH', `/roadmaps/${roadmap.id}`], ['DELETE', `/roadmaps/${roadmap.id}`],
    ['POST', `/roadmaps/${roadmap.id}/topics`], ['PATCH', `/roadmaps/${roadmap.id}/topics/x/completion`],
    ['PATCH', `/roadmaps/${roadmap.id}/topics/x/resources/y/completion`], ['GET', '/generation-tasks/active'],
  ];
  for (const [method, path] of refused) {
    const res = await call(method, path, method === 'GET' || method === 'DELETE' ? {} : { body: {} });
    check(`${method} ${path}`, res.status === 403 && res.body?.message === DEMO_MODE_MESSAGE, `HTTP ${res.status}`);
  }

  console.log('\nDate refresh endpoint');
  const noSecret = await call('GET', '/demo/refresh-dates');
  check('GET /demo/refresh-dates without the secret is refused', noSecret.status === 401, `HTTP ${noSecret.status}`);
  const wrongSecret = await call('GET', '/demo/refresh-dates', { headers: { Authorization: 'Bearer not-the-secret' } });
  check('...and with a wrong secret', wrongSecret.status === 401, `HTTP ${wrongSecret.status}`);
  const post = await call('POST', '/demo/refresh-dates');
  check('POST /demo/refresh-dates is refused', post.status === 403, `HTTP ${post.status}`);

  console.log('\nCORS');
  const allowed = (r: Reply) => r.headers.get('access-control-allow-origin');
  const home = await call('GET', '/home');
  check(`the API lets ${origin} read its answers`, allowed(home) === origin, `allow-origin: ${allowed(home)}`);
  check('...including the demo refusals', allowed(probe) === origin, `allow-origin: ${allowed(probe)}`);
  const preflight = await call('OPTIONS', '/categories', { headers: { 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' } });
  check('...and answers its preflight requests', preflight.status === 204 && allowed(preflight) === origin, `HTTP ${preflight.status}, allow-origin: ${allowed(preflight)}`);
  const foreign = await call('GET', '/home', { headers: { Origin: 'https://example.com' } });
  check('other origins are not allowed', allowed(foreign) !== 'https://example.com' && allowed(foreign) !== '*', `allow-origin: ${allowed(foreign)}`);

  console.log('\nSite pages (each shows the demo banner)');
  const pages = [
    '/', '/dashboard', '/library', '/goals', '/notifications', '/profile', '/roadmap', `/roadmap/${roadmap.id}`,
    `/collection/${c}`, `/collection/${c}/video/${v}`, `/collection/${c}/video/${v}/breakdown`,
    `/collection/${c}/video/${v}/quiz`, `/collection/${c}/video/${v}/readings`, `/collection/${c}/video/${v}/notes`,
  ];
  for (const path of pages) {
    const res = await call('GET', path, { base: site });
    const banner = typeof res.body === 'string' && res.body.includes('Read-only demo');
    check(`${path}`, res.status === 200 && banner, `HTTP ${res.status}${res.status === 200 && !banner ? ', no demo banner' : ''}`);
  }

  if (refresh) {
    console.log('\nDate refresh (with CRON_SECRET)');
    const secret = process.env.CRON_SECRET;
    if (!secret) {
      check('CRON_SECRET is set (apps/api/.env)', false);
    } else {
      const res = await call('GET', '/demo/refresh-dates', { headers: { Authorization: `Bearer ${secret}` } });
      check('GET /demo/refresh-dates with the secret', res.status === 200, `HTTP ${res.status}`);
      if (res.status === 200) console.log(`  moved ${res.body.days} day(s); today is ${res.body.today}`);
    }
  }

  // What the dashboard shows; it should read the same every day.
  const user = (await call('GET', '/user')).body;
  const week = (await call('GET', '/user/weekly-activity')).body as { date: string; videosCompleted: number }[];
  const today = week[week.length - 1].date;
  const goals = (await call('GET', '/goals')).body as { title: string; targetDate: string }[];
  const notifications = (await call('GET', '/notifications')).body as { title: string; message: string }[];
  const daysLeft = (date: string) => Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
  console.log(`\nDashboard (today is ${today}, UTC)`);
  console.log(`  streak: ${user.streak} days`);
  console.log(`  last 7 days, videos completed: ${week.map((d) => d.videosCompleted).join(' ')}`);
  console.log(`  goals, days left: ${goals.map((g) => `${g.title} ${daysLeft(g.targetDate)}`).join('; ')}`);
  console.log(`  notifications: ${notifications.map((n) => n.message).join(' | ')}`);

  console.log(`\n${failures === 0 ? 'All checks passed.' : `${failures} check(s) failed.`}`);
  if (failures > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
