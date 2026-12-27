import type { NextConfig } from 'next';
// BACKEND_URL is server-only; browser requests stay on the Next.js origin.
const config: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    const backend = process.env.BACKEND_URL ?? 'http://localhost:8081';
    return [{ source: '/api/:path*', destination: `${backend}/api/:path*` }];
  },
};
export default config;
