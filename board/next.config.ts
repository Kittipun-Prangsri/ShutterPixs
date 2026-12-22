import type { NextConfig } from 'next';
const config: NextConfig = {
  serverExternalPackages: ['@electric-sql/pglite', 'pg', 'sharp'],
  experimental: { serverActions: { bodySizeLimit: '60mb' } }, // multi-photo uploads
};
export default config;
