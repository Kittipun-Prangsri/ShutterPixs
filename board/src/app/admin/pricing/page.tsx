import { notFound } from 'next/navigation';
import { asc } from 'drizzle-orm';
import { db } from '@/db';
import { packages } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { GROUPS } from '@/lib/pricing';
import { addonKey, getAddonPrices, getTravel } from '@/lib/site-settings';
import { Form, Field } from '@/components/Form';
import { deleteCustomPackage, saveAddons, saveCustomPackage, saveTravel, updatePackage } from '../../pricing-actions';
export const metadata = { title: 'แก้ไขราคา', robots: { index: false } };
export const dynamic = 'force-dynamic';
const TYPE: Record<string, string> = { wedding: '💍 งานแต่ง', ordination: '🙏 งานบวช', graduation: '🎓 รับปริญญา', event: '🎉 อีเวนต์', other: '📷 อื่น ๆ' };

export default async function AdminPricing() {
  const me = await currentUser();
  if (me?.role !== 'admin') notFound();
  const [pkgs, travel, addons] = await Promise.all([db.select().from(packages).orderBy(asc(packages.eventType), asc(packages.price), asc(packages.id)), getTravel(), getAddonPrices()]);
  const addonRows = GROUPS.flatMap((g) => (g.addons ?? []).filter((a) => a.price !== undefined).map((a) => ({ group: g.title, text: a.text, value: addons[addonKey(g, a.text)] ?? a.price ?? '' })));
  return (
    <div className="space-y-8">
      <header><h1 className="text-2xl font-extrabold">แก้ไขราคา</h1>
        <p className="text-sm text-muted">การแก้ไขมีผลกับหน้าราคา ฟอร์มจอง และบอท LINE ทันที การจองที่สร้างไปแล้วยังใช้ราคาเดิมตอนที่จอง</p></header>

      <section aria-labelledby="pk-h" className="space-y-3">
        <h2 id="pk-h" className="text-lg font-bold">ราคาแพ็กเกจ</h2>
        {pkgs.map((p) => (
          <article key={p.id} className="card p-4">
            <Form action={updatePackage} submit="บันทึก" className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="id" value={p.id} />
              <div className="min-w-48 flex-1"><div className="text-xs text-muted">{TYPE[p.eventType] ?? p.eventType}</div><div className="font-semibold">{p.name}</div></div>
              <Field label="ราคา (บาท)"><input name="price" type="number" inputMode="numeric" min={0} max={1000000} step={1} required defaultValue={p.price} className="input w-36" /></Field>
              <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="active" defaultChecked={p.active} className="size-4" />เปิดขาย</label>
            </Form>
            {p.custom && (
              <details className="mt-3 text-sm"><summary className="cursor-pointer font-semibold text-brand">แก้ไขรายละเอียด / ลบ</summary>
                <PkgFields p={p} />
                <form action={deleteCustomPackage} className="mt-2"><input type="hidden" name="id" value={p.id} />
                  <button className="text-xs text-bad underline">ลบแพ็กเกจนี้ (ถ้ามีการจองแล้วจะปิดขายแทน)</button></form></details>)}
          </article>
        ))}
        <article className="card p-4"><h3 className="font-bold">➕ เพิ่มแพ็กเกจใหม่ (หมวดอีเวนต์)</h3>
          <PkgFields /></article>
        {!pkgs.length && <p className="card p-6 text-muted">ยังไม่มีแพ็กเกจ (รัน npm run db:seed)</p>}
        <p className="text-xs text-muted">ถ้าปิดการขาย แพ็กเกจจะหายจากหน้าราคา ฟอร์มจอง และบอท LINE แต่การจองเดิมไม่กระทบ</p>
      </section>

      <section aria-labelledby="tv-h" className="card space-y-3 p-5">
        <h2 id="tv-h" className="text-lg font-bold">ค่าเดินทางนอกพื้นที่</h2>
        <Form action={saveTravel} submit="บันทึกค่าเดินทาง">
          <div className="space-y-2">
            {[1, 2, 3, 4].map((i) => { const t = travel.tiers[i - 1]; return (
              <div key={i} className="flex flex-wrap items-end gap-3">
                <Field label={`ระยะทางไม่เกิน (กม.) ข้อ ${i}`}><input name={`km${i}`} type="number" inputMode="numeric" min={1} max={5000} defaultValue={t?.km ?? ''} className="input w-36" /></Field>
                <Field label="ราคา (บาท)"><input name={`price${i}`} type="number" inputMode="numeric" min={0} max={100000} defaultValue={t?.price ?? ''} className="input w-36" /></Field>
              </div>); })}
            <p className="text-xs text-muted">เว้นว่างทั้งแถวเพื่อไม่ใช้แถวนั้น (ต้องมีอย่างน้อย 1 แถว)</p>
          </div>
          <Field label="หมายเหตุใต้ตาราง (ไม่เกิน 400 ตัวอักษร)"><textarea name="note" rows={3} maxLength={400} defaultValue={travel.note} className="input" /></Field>
        </Form>
      </section>

      <section aria-labelledby="ad-h" className="card space-y-3 p-5">
        <h2 id="ad-h" className="text-lg font-bold">ราคาบริการเสริม (Add-on)</h2>
        <Form action={saveAddons} submit="บันทึกบริการเสริม">
          {addonRows.map((r, i) => (
            <Field key={`${r.group}|${r.text}`} label={`${r.text} · ${r.group}`}><input name={`a${i}`} maxLength={40} defaultValue={r.value} className="input" placeholder="เช่น 2,500 บาท" /></Field>
          ))}
          <p className="text-xs text-muted">พิมพ์เป็นข้อความได้ เช่น &quot;2,500 บาท&quot; หรือ &quot;เริ่มต้น 3,000 บาท&quot;</p>
        </Form>
      </section>
    </div>
  );
}

type PkgRow = typeof packages.$inferSelect;
function PkgFields({ p }: { p?: PkgRow }) {
  return (
    <Form action={saveCustomPackage} submit={p ? 'บันทึกรายละเอียด' : 'เพิ่มแพ็กเกจ'} className="mt-3 space-y-3">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="ชื่อแพ็กเกจ (ไม่ซ้ำกัน)"><input name="name" required maxLength={80} defaultValue={p?.name} className="input" placeholder="เช่น Event Half Day" /></Field>
        <Field label="ชื่อสั้นบนการ์ด"><input name="label" maxLength={60} defaultValue={p?.label} className="input" placeholder="เช่น ครึ่งวัน" /></Field>
        <Field label="ช่วงเวลา"><input name="timeText" required maxLength={80} defaultValue={p?.timeText} className="input" placeholder="เช่น 09:00 – 13:00 น." /></Field>
        <Field label="จำนวนชั่วโมง (ไม่บังคับ)"><input name="hoursText" maxLength={80} defaultValue={p?.hoursText} className="input" placeholder="เช่น 4 ชั่วโมง" /></Field>
        <Field label="ราคา (บาท)"><input name="price" type="number" inputMode="numeric" min={0} max={1000000} step={1} required defaultValue={p?.price} className="input" /></Field>
        <label className="flex items-center gap-2 pt-6 text-sm"><input type="checkbox" name="active" defaultChecked={p ? p.active : true} className="size-4" />เปิดขาย</label>
      </div>
      <Field label="คำอธิบายสั้น (ไม่เกิน 200 ตัวอักษร)"><input name="blurb" maxLength={200} defaultValue={p?.blurb} className="input" /></Field>
      <Field label="สิ่งที่ได้รับ (พิมพ์ทีละบรรทัด สูงสุด 12 ข้อ — แสดงบนการ์ดและในขอบเขตงานของใบเสนอราคา)"><textarea name="bullets" rows={4} defaultValue={p?.bullets} className="input" /></Field>
    </Form>
  );
}
