// Must be the first import: db/index.ts reads DATABASE_URL when it loads.
import 'dotenv/config';

/**
 * Fill an empty database with the read-only demo: the 15 eval videos, a roadmap, goals,
 * notes, notifications, recommendations and a week of progress. Every generated part was
 * made in advance with gpt-6.1-terra and is read from the eval cache; no API calls,
 * nothing to pay. Dates are relative to when it runs.
 *
 *   pnpm demo:seed            # into an empty database
 *   pnpm demo:seed --reset    # replace the demo data this script wrote before
 *
 * Then run both apps with DEMO_MODE=true. See CLAUDE.md, "Demo mode".
 */
import { DEMO_CATEGORIES, DEMO_MODEL, DEMO_VIDEO_IDS } from './content';
import { checkDemoTimestampNotes, loadDemoRecommendations, loadDemoRoadmap, loadDemoVideos } from './build';

function databaseLabel(url: string | undefined): string {
  if (!url) throw new Error('DATABASE_URL is not set');
  const { hostname, port, pathname } = new URL(url); // never print the user or password
  return `${hostname}:${port || '5432'}${pathname}`;
}

async function main() {
  const args = process.argv.slice(2);
  const unknown = args.filter((a) => a !== '--reset');
  if (unknown.length > 0) throw new Error(`Unknown argument ${unknown.join(' ')}. Usage: pnpm demo:seed [--reset]`);
  const reset = args.includes('--reset');

  // Check the cache before touching the database: every generated part must be there.
  const sources = loadDemoVideos();
  const misplaced = checkDemoTimestampNotes(sources);
  if (misplaced.length > 0) throw new Error(`Timestamp notes in demo/content.ts don't fit the videos:\n  ${misplaced.join('\n  ')}`);
  const generated = { roadmap: loadDemoRoadmap(), recommendations: loadDemoRecommendations() };
  console.log(`Eval cache: all ${DEMO_VIDEO_IDS.length} videos have every ${DEMO_MODEL} step; the roadmap and recommendations are there, links checked.`);
  console.log(`Writing to ${databaseLabel(process.env.DATABASE_URL)}`);

  const { seedDemoDatabase } = await import('./database'); // loads db/index.ts, which connects
  const s = await seedDemoDatabase(sources, generated, { reset });

  console.log(
    `Seeded ${s.categories} categories, ${s.collections} collections, ${s.videos} videos, ` +
      `${s.quizQuestions} quiz questions, ${s.readingsKept} readings and ${s.messages} chat messages.`
  );
  console.log(`Categories: ${DEMO_CATEGORIES.map((c) => `${c.name} (${c.collections.length})`).join(', ')}`);
  console.log(`Readings dropped for a broken link: ${s.readingsDropped.length}`);
  for (const d of s.readingsDropped) console.log(`  ${d.youtubeId}: ${d.url} (${d.reason})`);
  const r = s.roadmap;
  console.log(`Roadmap "${r.title}": ${r.topics} topics, ${r.resources} resources (${r.resourcesDone} done, ${r.topicsDone} topics done); links dropped: ${r.linksDropped.length}`);
  for (const d of r.linksDropped) console.log(`  ${d.link} (${d.reason})`);
  console.log(`Recommendations: ${s.recommendations.kept}; links dropped: ${s.recommendations.dropped.length}`);
  console.log(`Goals: ${s.goals.total} (${s.goals.achieved} achieved)`);
  console.log(`Quizzes taken: ${s.quizzesTaken.map((q) => `${q.youtubeId} ${q.correct}/${q.questions} (${Math.round((100 * q.correct) / q.questions)}%)`).join(', ')}`);
  console.log(`Progress: ${s.progress.completed} videos completed, ${s.progress.partlyWatched} partly watched`);
  console.log(`Notes: ${s.notes} rich-text, ${s.timestampNotes} timestamp; notifications: ${s.notifications}`);
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
);
