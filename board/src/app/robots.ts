import type { MetadataRoute } from 'next';
const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
// Private/utility areas are kept out of search results (they are also behind login or unguessable links).
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/booking/admin', '/booking/success', '/booking/status', '/notifications', '/invitations', '/i/', '/gallery/mine', '/gallery/review', '/gallery/upload', '/gallery/import', '/organizers/admin', '/organizers/me', '/new', '/login', '/register', '/media/'] }], sitemap: `${base}/sitemap.xml` };
}
