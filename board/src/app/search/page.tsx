import { threadRows } from '@/lib/queries';
import { cleanQ } from '@/lib/cleanq';
import { searchAlbums, searchOrganizers } from '@/lib/search';
import { ThreadCard } from '@/components/ThreadCard';
import { AlbumCard } from '@/components/AlbumCard';
import { OrgCard } from '@/components/OrgCard';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'ค้นหา', robots: { index: false } };

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = cleanQ((await searchParams).q);
  const [rows, albumRows, orgs] = q ? await Promise.all([threadRows({ q, limit: 40 }), searchAlbums(q), searchOrganizers(q)]) : [[], [], []];
  const none = q && !rows.length && !albumRows.length && !orgs.length;
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold">ผลการค้นหา “{q}”</h1>
      {albumRows.length > 0 && (
        <section aria-labelledby="s-albums" className="space-y-3">
          <h2 id="s-albums" className="text-lg font-bold text-brand">อัลบั้มผลงาน ({albumRows.length})</h2>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {albumRows.map(({ a, name, n, cover }) => <li key={a.id}><AlbumCard id={a.id} title={a.title} owner={name} category={a.category} count={n} cover={cover} featured={a.featured} /></li>)}
          </ul>
        </section>
      )}
      {orgs.length > 0 && (
        <section aria-labelledby="s-orgs" className="space-y-3">
          <h2 id="s-orgs" className="text-lg font-bold text-brand">ออแกไนซ์ ({orgs.length})</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{orgs.map((o) => <OrgCard key={o.id} o={o} />)}</div>
        </section>
      )}
      {rows.length > 0 && (
        <section aria-labelledby="s-threads" className="space-y-3">
          <h2 id="s-threads" className="text-lg font-bold text-brand">กระทู้ ({rows.length})</h2>
          {rows.map((t) => <ThreadCard key={t.id} t={t} />)}
        </section>
      )}
      {none && <p className="card p-8 text-center text-muted">ไม่พบอัลบั้ม ออแกไนซ์ หรือกระทู้ที่ตรงกับคำค้น</p>}
    </div>
  );
}
