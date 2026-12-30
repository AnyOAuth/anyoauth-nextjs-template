import type { NextConfig } from 'next';
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';

const nextConfig: NextConfig = {
  // OpenNext builds a standalone server; this keeps the local build the same shape.
  output: 'standalone',
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;

// Makes the D1 `DB` binding available to `next dev` through Wrangler's local proxy.
initOpenNextCloudflareForDev();
