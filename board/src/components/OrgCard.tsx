import Link from 'next/link';
import { Camera, MapPin, Star } from 'lucide-react';
import { priceRange, typeLabel, type OrgCard as Org } from '@/lib/organizers';

export function OrgCard({ o }: { o: Org }) {
  const price = priceRange(o.priceMin, o.priceMax);
  return (
    <Link href={`/organizers/${o.slug}`} className="card rise group block overflow-hidden !p-0 transition hover:-translate-y-1 hover:border-brand">
      <div className="relative aspect-[4/3] bg-surface2">
        {o.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/media/${o.cover}`} alt={`ผลงานของ ${o.name}`} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />
        ) : <div className="grid size-full place-items-center text-muted"><Camera className="size-10 opacity-40" /></div>}
        {o.featured && <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur"><Star className="size-3 fill-current" />แนะนำ</span>}
        {o.photos > 0 && <span className="absolute bottom-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-xs text-white backdrop-blur">{o.photos} ภาพ</span>}
      </div>
      <div className="space-y-1.5 p-4">
        <h3 className="text-lg font-bold leading-snug">{o.name}</h3>
        {o.province && <p className="flex items-center gap-1 text-sm text-muted"><MapPin className="size-3.5" />{o.province}</p>}
        <p className="flex flex-wrap gap-1.5 pt-1">{o.eventTypes.map((t) => <span key={t} className="rounded-full bg-surface2 px-2.5 py-0.5 text-xs">{typeLabel(t)}</span>)}</p>
        {price && <p className="pt-1 text-sm font-semibold text-brand">{price}</p>}
      </div>
    </Link>
  );
}
