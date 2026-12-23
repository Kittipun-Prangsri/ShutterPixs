import type { NextConfig } from 'next';
// Without NEXT_PUBLIC_SITE_URL the sitemap, robots.txt and share previews (og:image) silently point at http://localhost:3000.
// It is baked in at build time, so warn loudly during `next build` / `next start` instead of failing quietly.
if (process.env.NODE_ENV === 'production' && !/^https?:\/\//.test(process.env.NEXT_PUBLIC_SITE_URL ?? '')) {
  console.warn('\n⚠️  NEXT_PUBLIC_SITE_URL is not set (e.g. https://board.shutterpixsgallery.site). Sitemap, robots.txt and link previews will use http://localhost:3000. Set it in .env.local and rebuild.\n');
}
const config: NextConfig = {
  serverExternalPackages: ['@electric-sql/pglite', 'pg', 'sharp', 'puppeteer-core'],
  experimental: { serverActions: { bodySizeLimit: '60mb' } }, // multi-photo uploads
};
export default config;
