const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Self-contained server bundle for the Docker image
  output: 'standalone',
  transpilePackages: ['@realtime-collab/shared'],
  experimental: {
    // Trace files from the monorepo root so the shared package is included
    outputFileTracingRoot: path.join(__dirname, '../../'),
    serverComponentsExternalPackages: ['yjs'],
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/:path*`,
      },
    ];
  },
};

module.exports = nextConfig;
