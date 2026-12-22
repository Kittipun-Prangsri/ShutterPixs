import Link from 'next/link';
import type { Metadata } from 'next';
import { approvedCards, provinces, ORG_EVENT_TYPES, ORG_EVENT_KEYS } from '@/lib/organizers';
import { OrgCard } from '@/components/OrgCard';
export const metadata: Metadata = { title: 'ออแกไนซ์', description: 'รวมออแกไนซ์งานแต่งและงานอีเวนต์ พร้อมผลงานและช่องทางติดต่อ' };
export const dynamic = 'force-dynamic';
const PAGE = 24;

export default async function Organizers({ searchParams }: { searchParams: Promise<{ type?: string; province?: string; page?: string }> }) {
  const sp = await searchParams;
  const type = ORG_EVENT_KEYS.includes(sp.type ?? '') ? sp.type : undefined;
  const provList = await provinces();
  const province = provList.includes(sp.province ?? '') ? sp.province : undefined;
  const page = Math.max(1, Number(sp.page) || 1);
  const rows = await approvedCards({ type, province, limit: PAGE + 1, offset: (page - 1) * PAGE });
  const q = (o: Record<string, string | undefined>) => `?${new URLSearchParams(Object.entries({ type, province, ...o }).filter(([, v]) => v) as [string, string][])}`;
  const chip = (on: boolean) => `rounded-full px-3.5 py-1.5 font-semibold ${on ? 'bg-brand text-[color:var(--on-brand)]' : 'bg-surface2 text-muted hover:text-ink'}`;
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-3">
        <div><h1 className="text-3xl font-extrabold">ออแกไนซ์</h1><p className="text-muted">ทีมจัดงานแต่งและอีเวนต์ พร้อมผลงานจริง</p></div>
        <Link href="/organizers/me" className="btn btn-primary ml-auto">ฝากผลงานของคุณ (ฟรี)</Link>
      </header>
      <nav aria-label="ประเภทงาน" className="flex flex-wrap gap-2 text-sm">
        <Link href={q({ type: undefined, page: undefined })} className={chip(!type)}>ทั้งหมด</Link>
        {ORG_EVENT_TYPES.map(([k, l]) => <Link key={k} href={q({ type: k, page: undefined })} className={chip(type === k)}>{l}</Link>)}
      </nav>
      {provList.length > 0 && (
        <nav aria-label="จังหวัด" className="flex flex-wrap gap-2 text-xs">
          <Link href={q({ province: undefined, page: undefined })} className={chip(!province)}>ทุกจังหวัด</Link>
          {provList.map((p) => <Link key={p} href={q({ province: p, page: undefined })} className={chip(province === p)}>{p}</Link>)}
        </nav>
      )}
      {rows.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{rows.slice(0, PAGE).map((o) => <OrgCard key={o.id} o={o} />)}</div>
        : <p className="card p-10 text-center text-muted">ยังไม่มีออแกไนซ์ในเงื่อนไขนี้</p>}
      <nav className="flex justify-between">
        {page > 1 ? <Link className="btn btn-ghost" href={q({ page: String(page - 1) })}>← ก่อนหน้า</Link> : <span />}
        {rows.length > PAGE && <Link className="btn btn-ghost" href={q({ page: String(page + 1) })}>ถัดไป →</Link>}
      </nav>
    </div>
  );
}
