import type { NextConfig } from 'next';
const config: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    const backend = process.env.BACKEND_URL ?? 'http://localhost:8080';
    return [{ source: '/api/:path*', destination: `${backend}/api/:path*` }];
  },
};
export default config;
