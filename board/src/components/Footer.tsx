import { site } from '@/lib/site';
import { Contact } from './Contact';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-surface2">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 text-center">
        <Contact />
        {site.phone && <p className="text-sm text-muted">โทร <a className="hover:text-brand" href={`tel:${site.phone.replace(/[^0-9+]/g, '')}`}>{site.phone}</a></p>}
        <div>
          <div className="font-serif-brand text-2xl font-semibold text-muted">{site.name}</div>
          <div className="mt-1 text-[10px] uppercase tracking-[.3em] text-muted/80">{site.tagline}</div>
        </div>
      </div>
    </footer>
  );
}
