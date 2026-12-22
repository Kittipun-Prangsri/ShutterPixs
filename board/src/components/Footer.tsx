import { site } from '@/lib/site';
import { Contact } from './Contact';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-surface2">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 text-center">
        <Contact />
        {site.phone && <p className="text-sm text-muted">โทร <a className="hover:text-brand" href={`tel:${site.phone.replace(/[^0-9+]/g, '')}`}>{site.phone}</a></p>}
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-full.png" alt={site.name} width={864} height={840} loading="lazy" className="logo-ink mx-auto h-28 w-auto opacity-80" />
          <div className="mt-1 text-[10px] uppercase tracking-[.3em] text-muted/80">{site.tagline}</div>
        </div>
      </div>
    </footer>
  );
}
