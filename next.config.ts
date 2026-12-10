import type { NextConfig } from 'next';

// The dashboard is same-origin only: the browser talks to this app, and every
// /api call is proxied to the Express backend. This avoids cross-origin cookie
// and CORS issues entirely.
const apiOrigin = process.env.API_ORIGIN ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiOrigin}/api/:path*` }];
  },
};

export default nextConfig;
