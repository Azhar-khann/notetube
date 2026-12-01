// Must be the first import: db/index.ts reads DATABASE_URL when it loads.
import 'dotenv/config';

/**
 * Move the demo's dates by hand, in the database DATABASE_URL points to:
 *
 *   pnpm --filter @notetube/api demo:dates            # forward to today, as the nightly job does
 *   pnpm --filter @notetube/api demo:dates --age 2    # back 2 days, as if 2 nightly runs were missed
 *
 * Only the demo user's rows move (routes/demo/db.ts). No API calls.
 */
function databaseLabel(url: string | undefined): string {
  if (!url) throw new Error('DATABASE_URL is not set');
  const { hostname, port, pathname } = new URL(url); // never print the user or password
  return `${hostname}:${port || '5432'}${pathname}`;
}

function parseArgs(args: string[]): { age?: number } {
  if (args.length === 0) return {};
  const days = Number(args[1]);
  if (args[0] === '--age' && args.length === 2 && Number.isInteger(days) && days > 0) return { age: days };
  throw new Error('Usage: pnpm --filter @notetube/api demo:dates [--age <days>]');
}

async function main() {
  const { age } = parseArgs(process.argv.slice(2));
  console.log(`Database: ${databaseLabel(process.env.DATABASE_URL)}`);

  const { ageDemoDates, refreshDemoDates } = await import('../routes/demo/db'); // loads db/index.ts, which connects
  const shift = age ? await ageDemoDates(age) : await refreshDemoDates();

  const moved = Object.entries(shift.rows).filter(([, n]) => n > 0);
  if (shift.days === 0) {
    console.log(`Nothing to move: the demo's latest activity is already today (${shift.today}), or there's no demo data.`);
  } else {
    console.log(`Moved every demo date ${Math.abs(shift.days)} day(s) ${shift.days > 0 ? 'forward' : 'back'}; today is ${shift.today}.`);
    console.log(`Rows: ${moved.map(([table, n]) => `${table} ${n}`).join(', ')}`);
  }
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
);
