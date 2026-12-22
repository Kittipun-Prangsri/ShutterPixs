import { approvedReviews, reviewStats } from '@/lib/reviews';
import { timeAgo } from '@/lib/format';
import { Stars } from './Stars';

/** Public customer reviews (admin-approved only). Renders nothing until there is at least one. */
export async function ReviewsSection({ limit = 3 }: { limit?: number }) {
  const [list, stats] = await Promise.all([approvedReviews(limit), reviewStats()]);
  if (!list.length) return null;
  return (
    <section aria-labelledby="reviews-h" className="space-y-4">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 id="reviews-h" className="text-2xl font-extrabold">เสียงจากลูกค้า</h2>
        <p className="flex items-center gap-2 text-sm text-muted"><Stars n={stats.avg} /><b className="text-ink">{stats.avg.toFixed(1)}</b> จาก {stats.count} รีวิว</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {list.map((r) => (
          <figure key={r.id} className="card flex flex-col gap-3 p-5">
            <Stars n={r.rating} />
            <blockquote className="whitespace-pre-line text-sm leading-relaxed">{r.comment}</blockquote>
            <figcaption className="mt-auto text-xs text-muted"><b className="text-ink">{r.name}</b> · {r.pkg} · {timeAgo(r.createdAt)}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
