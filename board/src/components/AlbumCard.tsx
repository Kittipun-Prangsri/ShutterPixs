import Link from 'next/link';
import { Images, Star } from 'lucide-react';
import { imgSrc } from '@/lib/imgsrc';
import { CATEGORIES } from '@/lib/images';

type Cover = { key: string; thumbKey: string; externalUrl: string | null } | undefined;
export function AlbumCard({ id, title, owner, category, count, cover, featured, badge }: { id: number; title: string; owner: string; category: string; count: number; cover: Cover; featured?: boolean; badge?: string }) {
  const cat = CATEGORIES.find((c) => c[0] === category)?.[1];
  return (
    <Link href={`/gallery/album/${id}`} className="group card block overflow-hidden !p-0 transition hover:-translate-y-1">
      <div className="relative aspect-[4/5] bg-surface2">
        {cover ? /* eslint-disable-next-line @next/next/no-img-element */
          <img src={imgSrc(cover, 'thumb')} referrerPolicy="no-referrer" alt="" loading="lazy" decoding="async" className="size-full object-cover object-[50%_35%] transition duration-500 group-hover:scale-105" />
          : <div className="grid size-full place-items-center text-muted"><Images className="size-10" /></div>}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent" />
        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-0.5 text-xs font-semibold text-white"><Images className="size-3" />{count}</span>
        {featured && <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-0.5 text-xs font-bold text-on-brand"><Star className="size-3" />คัดสรร</span>}
        {badge && <span className="absolute right-2 top-2 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-bold text-white">{badge}</span>}
      </div>
      <div className="p-3"><h3 className="line-clamp-2 font-bold leading-snug">{title}</h3><p className="mt-0.5 text-xs text-muted">{owner}{cat ? ` · ${cat}` : ''}</p></div>
    </Link>
  );
}
