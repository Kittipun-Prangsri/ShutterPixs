import { siFacebook, siInstagram, siLine, siTiktok } from 'simple-icons';
import { site } from '@/lib/site';

const Svg = ({ d, label }: { d: string; label: string }) => (
  <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" role="img" aria-label={label}><path d={d} /></svg>
);
const ICONS = { facebook: siFacebook.path, instagram: siInstagram.path, line: siLine.path, tiktok: siTiktok.path } as const;

export function Contact({ className = '' }: { className?: string }) {
  const items = ([['facebook', site.facebook, 'Facebook'], ['instagram', site.instagram, 'Instagram'], ['line', site.line, 'LINE'], ['tiktok', site.tiktok, 'TikTok']] as const).filter(([, url]) => url);
  if (!items.length) return null;
  return (
    <div className={className}>
      <div className="mb-3 flex items-center justify-center gap-3 text-sm font-semibold">
        <span className="h-px w-16 bg-brand-2/50" />ช่องทางติดต่อ<span className="h-px w-16 bg-brand-2/50" />
      </div>
      <ul className="flex justify-center gap-3">
        {items.map(([k, url, label]) => (
          <li key={k}><a href={url} target="_blank" rel="noopener noreferrer" aria-label={label}
            className="grid size-10 place-items-center rounded-xl border border-ink/40 transition hover:border-brand hover:text-brand"><Svg d={ICONS[k]} label={label} /></a></li>
        ))}
      </ul>
    </div>
  );
}
