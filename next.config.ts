import type { NextConfig } from 'next';

// The dashboard is same-origin only: the browser talks to this app, and every
// /api call is proxied to the Express backend. This avoids cross-origin cookie
// and CORS issues entirely.
// API_ORIGIN overrides the backend origin (set locally in .env.local). When
// running on Vercel without it, fall back to the deployed backend so the
// dashboard works out of the box.
const apiOrigin =
  process.env.API_ORIGIN ??
  (process.env.VERCEL === '1' ? 'https://prime-doctors-backend.vercel.app' : 'http://localhost:4000');

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiOrigin}/api/:path*` }];
  },
};

export default nextConfig;
