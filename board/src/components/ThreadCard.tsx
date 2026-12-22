import Link from 'next/link';
import { Heart, Lock, MessageCircle, Eye, Pin } from 'lucide-react';
import { Avatar } from './Avatar';
import { timeAgo } from '@/lib/format';
import type { ThreadRow } from '@/lib/queries';

export function ThreadCard({ t }: { t: ThreadRow }) {
  return (
    <article className="card rise group relative flex gap-4 p-4 transition hover:-translate-y-0.5 hover:border-brand">
      <Avatar name={t.authorName} username={t.authorUsername} size={44} />
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
          <Link href={`/c/${t.catSlug}`} className="relative z-10 rounded-full px-2.5 py-0.5 font-semibold text-white" style={{ background: t.catColor }}>{t.catEmoji} {t.catName}</Link>
          {t.pinned && <span className="inline-flex items-center gap-1 text-brand"><Pin className="size-3" />ปักหมุด</span>}
          {t.locked && <span className="inline-flex items-center gap-1 text-muted"><Lock className="size-3" />ล็อก</span>}
        </div>
        <h3 className="text-lg font-bold leading-snug"><Link href={`/t/${t.id}`} className="after:absolute after:inset-0">{t.title}</Link></h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted">{t.body.replace(/[#>*`_\[\]]/g, '').slice(0, 220)}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          <span>{t.authorName} · {timeAgo(t.lastActivityAt)}</span>
          <span className="inline-flex items-center gap-1"><MessageCircle className="size-3.5" />{t.replies}</span>
          <span className="inline-flex items-center gap-1"><Heart className="size-3.5" />{t.likes}</span>
          <span className="inline-flex items-center gap-1"><Eye className="size-3.5" />{t.views}</span>
        </div>
      </div>
    </article>
  );
}
