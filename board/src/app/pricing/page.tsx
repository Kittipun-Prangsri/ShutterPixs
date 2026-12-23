import Link from 'next/link';
import type { Metadata } from 'next';
import { BedDouble, CalendarCheck, Car, Check, Clock, Plus, Star } from 'lucide-react';
import { pricedGroups, getTravel } from '@/lib/site-settings';
import { baht } from '@/lib/format';
import { site } from '@/lib/site';
import { Contact } from '@/components/Contact';
import { ReviewsSection } from '@/components/ReviewsSection';

export const dynamic = 'force-dynamic'; // shows live reviews; avoids needing the DB at build time

export const metadata: Metadata = {
  title: 'เรทราคา & แพ็กเกจ',
  description: 'แพ็กเกจถ่ายภาพงานแต่ง วิดีโองานแต่ง และงานบวช พร้อมรายละเอียดสิ่งที่ได้รับ บริการเสริม และเงื่อนไขการจอง',
};

export default async function Pricing() {
  const [groups, travel] = await Promise.all([pricedGroups(), getTravel()]);
  return (
    <div className="space-y-14">
      <header className="card p-8 sm:p-12" style={{ background: 'linear-gradient(135deg, color-mix(in srgb, var(--brand-2) 18%, var(--surface)), var(--surface))' }}>
        <p className="font-serif-brand text-sm text-brand-2">Packages &amp; Rates</p>
        <h1 className="mt-2 text-4xl font-extrabold leading-tight text-brand sm:text-5xl">เรทราคา &amp; แพ็กเกจ</h1>
        <p className="mt-3 max-w-xl text-muted">เลือกแพ็กเกจที่ตรงกับช่วงเวลาของงาน ราคาชัดเจน ไม่มีค่าใช้จ่ายแอบแฝง เช็กคิวว่างแล้วจองได้ในไม่กี่ขั้นตอน</p>
        <nav aria-label="ข้ามไปยังหมวด" className="mt-6 flex flex-wrap gap-2 text-sm">
          {groups.map((g) => <a key={g.id} href={`#${g.id}`} className="rounded-full bg-surface2 px-3.5 py-1.5 font-semibold text-muted hover:text-ink">{g.title}</a>)}
        </nav>
      </header>

      {groups.map((g) => (
        <section key={g.id} id={g.id} aria-labelledby={`${g.id}-h`} className="scroll-mt-24 space-y-5">
          <div><h2 id={`${g.id}-h`} className="text-2xl font-extrabold text-brand">{g.title}</h2><p className="text-muted">{g.subtitle}</p></div>
          <div className={`grid gap-4 sm:grid-cols-2 ${g.pkgs.length >= 4 && g.id !== 'ordination' ? 'lg:grid-cols-4' : ''} ${g.pkgs.length === 5 ? 'xl:grid-cols-5' : ''}`}>
            {g.pkgs.map((p) => (
              <article key={p.name} className={`card relative flex flex-col p-5 ${p.featured ? 'ring-2 ring-brand' : ''}`}>
                {p.badge && <span className="absolute -top-3 right-4 inline-flex items-center gap-1 rounded-full bg-brand px-3 py-0.5 text-xs font-bold text-on-brand"><Star className="size-3" />{p.badge}</span>}
                <p className="text-xs font-bold uppercase tracking-wider text-brand-2">{p.tag ? `${g.id === 'ordination' ? 'No.' : 'Package'} ${p.tag}` : g.id === 'wedding-video' ? 'Video' : g.id === 'event' ? 'Event' : 'Photo Team'}</p>
                <h3 className="mt-1 text-lg font-extrabold">{p.label}</h3>
                <p className="mt-1 text-sm text-muted">{p.blurb}</p>
                <p className="mt-3 flex items-start gap-1.5 text-sm"><Clock className="mt-0.5 size-4 shrink-0 text-brand" /><span>{p.time}{p.hours && <span className="block text-xs text-muted">{p.hours}</span>}</span></p>
                {p.bullets && <ul className="mt-3 space-y-1.5 text-sm">{p.bullets.map((b) => <li key={b} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-ok" /><span>{b}</span></li>)}</ul>}
                <div className="mt-auto pt-4">
                  <div className="text-3xl font-extrabold text-brand">{baht(p.price)}</div>
                  <Link href={`/booking?pkg=${encodeURIComponent(p.name)}#form`} className="btn btn-primary mt-3 w-full justify-center !py-2 text-sm"><CalendarCheck className="size-4" />จองแพ็กเกจนี้</Link>
                </div>
              </article>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {g.includes && (
              <div className="card p-5"><h3 className="mb-3 font-bold">{g.includesTitle}</h3>
                <ul className="space-y-1.5 text-sm">{g.includes.map((t) => <li key={t} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-ok" />{t}</li>)}</ul></div>
            )}
            {g.addons && (
              <div className="card p-5"><h3 className="mb-3 font-bold">บริการเสริม (Add-on)</h3>
                <ul className="space-y-2 text-sm">{g.addons.map((a) => <li key={a.text} className="flex items-start gap-2"><Plus className="mt-0.5 size-4 shrink-0 text-brand" /><span className="flex-1">{a.text}</span>{a.price && <b className="whitespace-nowrap text-brand">{a.price}</b>}</li>)}</ul></div>
            )}
            {g.terms && (
              <div className="card p-5 lg:col-span-2"><h3 className="mb-3 font-bold">เงื่อนไขการจองและการให้บริการ</h3>
                <ul className="grid gap-1.5 text-sm text-muted sm:grid-cols-2">{g.terms.map((t) => <li key={t} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand-2" />{t}</li>)}</ul></div>
            )}
          </div>
        </section>
      ))}

      <section aria-labelledby="travel-h" className="card overflow-hidden p-0">
        <div className="grid gap-0 md:grid-cols-[1.1fr_1fr]">
          <div className="p-6 sm:p-8">
            <div className="flex items-center gap-2 text-sm font-bold text-brand2"><Car className="size-4" aria-hidden />ค่าเดินทาง</div>
            <h2 id="travel-h" className="mt-1 text-2xl font-extrabold">{travel.title}</h2>
            <p className="mt-2 text-muted">{travel.lead}</p>
            <p className="mt-4 flex gap-2 text-sm text-muted"><BedDouble className="mt-0.5 size-4 shrink-0 text-brand2" aria-hidden /><span>{travel.note}</span></p>
          </div>
          <ul className="grid content-center gap-3 border-t border-line bg-[color-mix(in_srgb,var(--brand)_6%,transparent)] p-6 sm:p-8 md:border-l md:border-t-0">
            {travel.tiers.map((t) => (
              <li key={t.km} className="flex items-baseline justify-between gap-4 rounded-2xl border border-line bg-bg px-5 py-4">
                <span className="text-sm text-muted">ระยะทางไม่เกิน <b className="text-lg text-ink">{t.km}</b> กม.</span>
                <b className="text-2xl text-brand">{baht(t.price)}</b>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ReviewsSection />

      <section className="card p-8 text-center">
        <h2 className="text-2xl font-extrabold text-brand">สนใจจองคิว / สอบถามรายละเอียดเพิ่มเติม</h2>
        <p className="mx-auto mt-2 max-w-xl text-muted">ดูวันที่ว่างในปฏิทินก่อน แล้วส่งคำขอจอง ทีมงานจะติดต่อกลับเพื่อยืนยันคิว (ราคาอาจเปลี่ยนตามรายละเอียดงานและค่าเดินทาง)</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link href="/booking/calendar" className="btn btn-primary"><CalendarCheck className="size-4" />ดูคิวว่างและจอง</Link>
          <Link href="/gallery" className="btn btn-ghost">ดูผลงาน</Link>
          {site.phone && <a href={`tel:${site.phone}`} className="btn btn-ghost">โทร {site.phone}</a>}
        </div>
        <Contact className="mt-8" />
      </section>
    </div>
  );
}
