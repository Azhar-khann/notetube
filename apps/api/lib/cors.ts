import type { CorsOptions } from 'cors';

/**
 * The web app's origins, from FRONTEND_URL: one origin, or several separated by commas
 * (e.g. a custom domain and the project's vercel.app address). Trailing slashes are
 * dropped, since a browser's Origin header never has one.
 */
export function frontendOrigins(value = process.env.FRONTEND_URL): string[] {
  return (value || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

/** CORS for the web app: the browser may read answers only on pages from these exact origins. */
export function corsOptions(): CorsOptions {
  return {
    origin: frontendOrigins(),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true,
  };
}
