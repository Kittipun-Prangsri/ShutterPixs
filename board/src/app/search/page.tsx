import { threadRows } from '@/lib/queries';
import { cleanQ } from '@/lib/cleanq';
import { ThreadCard } from '@/components/ThreadCard';
export const dynamic = 'force-dynamic';
export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = cleanQ((await searchParams).q);
  const rows = q ? await threadRows({ q, limit: 40 }) : [];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">ผลการค้นหา “{q}”</h1>
      {rows.map((t) => <ThreadCard key={t.id} t={t} />)}
      {q && !rows.length && <p className="card p-8 text-center text-muted">ไม่พบกระทู้ที่ตรงกับคำค้น</p>}
    </div>
  );
}
