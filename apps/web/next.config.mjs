/** @type {import('next').NextConfig} */
const nextConfig = {
  // Read-only demo (DEMO_MODE=true, from .env.local or the shell). Inlined at build time
  // into server, client and middleware code, so a demo build must be built with it set.
  env: {
    DEMO_MODE: process.env.DEMO_MODE ?? '',
  },
};

export default nextConfig;
