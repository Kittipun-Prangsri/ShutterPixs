import { redirect } from 'next/navigation';
import Link from 'next/link';
import { eq, desc } from 'drizzle-orm';
import { db } from '@/db';
import { images } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { myOrganizer, ORG_EVENT_TYPES, MAX_ORG_IMAGES } from '@/lib/organizers';
import { Form, Field } from '@/components/Form';
import { saveOrganizer } from '../../organizer-actions';
export const metadata = { title: 'โปรไฟล์ออแกไนซ์ของฉัน', robots: { index: false } };
export const dynamic = 'force-dynamic';

const BADGE = { pending: ['รอตรวจสอบ', 'bg-amber-500/15 text-amber-600'], approved: ['แสดงต่อสาธารณะแล้ว', 'bg-emerald-500/15 text-emerald-600'], rejected: ['ไม่ผ่านการอนุมัติ', 'bg-red-500/15 text-red-500'] } as const;

export default async function MyOrganizer() {
  const me = await currentUser(); if (!me) redirect('/login');
  const o = await myOrganizer(me.id);
  const pics = o ? await db.select().from(images).where(eq(images.organizerId, o.id)).orderBy(desc(images.createdAt)) : [];
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold">โปรไฟล์ออแกไนซ์</h1>
        <p className="text-muted">ฝากผลงานของคุณให้คู่รักและลูกค้าเห็น (ลงรายชื่อฟรี)</p>
      </header>
      {o && (
        <div className="card p-4">
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${BADGE[o.status][1]}`}>{BADGE[o.status][0]}</span>
          {o.status === 'rejected' && o.rejectReason && <p className="mt-2 text-sm">เหตุผล: {o.rejectReason} — แก้ไขแล้วบันทึกอีกครั้งเพื่อส่งตรวจใหม่</p>}
          {o.status === 'pending' && <p className="mt-2 text-sm text-muted">ผู้ดูแลจะตรวจสอบก่อนแสดงโปรไฟล์และรูปผลงานต่อสาธารณะ</p>}
        </div>
      )}
      <div className="card p-6">
        <Form action={saveOrganizer} submit={o ? 'บันทึก (ส่งตรวจใหม่)' : 'สร้างโปรไฟล์'}>
          <Field label="ชื่อออแกไนซ์ / ทีมงาน"><input name="name" required maxLength={80} defaultValue={o?.name} className="input" /></Field>
          <Field label="แนะนำตัว / จุดเด่น"><textarea name="bio" rows={4} maxLength={2000} defaultValue={o?.bio} className="input" /></Field>
          <Field label="จังหวัด / พื้นที่ให้บริการ"><input name="province" maxLength={40} defaultValue={o?.province} className="input" /></Field>
          <fieldset className="space-y-2"><legend className="text-sm font-medium text-muted">ประเภทงาน</legend>
            <div className="flex flex-wrap gap-3">{ORG_EVENT_TYPES.map(([k, l]) => (
              <label key={k} className="flex items-center gap-2 rounded-xl border border-line bg-surface2 px-3 py-2 text-sm"><input type="checkbox" name="eventTypes" value={k} defaultChecked={o?.eventTypes.includes(k)} />{l}</label>
            ))}</div></fieldset>
          <div className="grid grid-cols-2 gap-3">
            <Field label="ราคาเริ่มต้น (บาท)"><input name="priceMin" inputMode="numeric" defaultValue={o?.priceMin ?? ''} className="input" /></Field>
            <Field label="ราคาสูงสุด (บาท)"><input name="priceMax" inputMode="numeric" defaultValue={o?.priceMax ?? ''} className="input" /></Field>
          </div>
          <p className="text-sm text-muted">ช่องทางติดต่อด้านล่างจะแสดงต่อสาธารณะบนหน้าโปรไฟล์ของคุณ</p>
          <Field label="LINE (ลิงก์ https://…)"><input name="lineUrl" defaultValue={o?.lineUrl} placeholder="https://line.me/ti/p/…" className="input" /></Field>
          <Field label="เบอร์โทร"><input name="phone" inputMode="tel" defaultValue={o?.phone} className="input" /></Field>
          <Field label="Facebook (ลิงก์ https://…)"><input name="facebookUrl" defaultValue={o?.facebookUrl} className="input" /></Field>
          <Field label="Instagram (ลิงก์ https://…)"><input name="instagramUrl" defaultValue={o?.instagramUrl} className="input" /></Field>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="rights" required className="mt-1" />
            <span>ฉันยืนยันว่ามีลิขสิทธิ์และได้รับอนุญาตให้เผยแพร่ภาพผลงานที่อัปโหลด (รวมถึงภาพที่มีใบหน้าบุคคล) และยินยอมให้ลบภาพหากมีผู้ร้องเรียน</span></label>
        </Form>
      </div>
      {o && (
        <section className="card p-6">
          <div className="mb-4 flex items-center gap-3"><h2 className="font-bold">ผลงานของฉัน ({pics.length}/{MAX_ORG_IMAGES})</h2>
            <Link href="/gallery/upload?org=1" className="btn btn-primary ml-auto !py-2 text-sm">อัปโหลดผลงาน</Link></div>
          {pics.length ? <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">{pics.map((i) => (
            <li key={i.id}><Link href={`/gallery/${i.id}`}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`/media/${i.thumbKey}`} alt={i.caption || 'ผลงาน'} loading="lazy" className="aspect-square w-full rounded-xl object-cover" /></Link></li>
          ))}</ul> : <p className="text-sm text-muted">ยังไม่มีผลงาน</p>}
        </section>
      )}
    </div>
  );
}
