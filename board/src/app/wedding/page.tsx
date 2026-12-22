import Link from 'next/link';
import type { Metadata } from 'next';
import { and, asc, eq } from 'drizzle-orm';
import { CalendarCheck, Check, Users } from 'lucide-react';
import { db } from '@/db';
import { packages } from '@/db/schema';
import { baht } from '@/lib/format';
import { approvedCards } from '@/lib/organizers';
import { OrgCard } from '@/components/OrgCard';
import { currentUser } from '@/lib/auth';
import { Planner } from '@/components/wedding/Planner';
import { InvitationGenerator } from '@/components/wedding/InvitationGenerator';

export const metadata: Metadata = {
  title: 'วางแผนงานแต่ง',
  description: 'เช็กลิสต์งานแต่งย้อนหลังจากวันงาน งบประมาณ คู่มือและตัวช่วยร่างการ์ดเชิญ พร้อมจองช่างภาพและหาออแกไนซ์',
};
export const dynamic = 'force-dynamic';

const CARD_MUST_HAVE = [
  'ชื่อเจ้าบ่าว-เจ้าสาว (และชื่อผู้ใหญ่ที่เป็นเจ้าภาพ ถ้าจัดแบบทางการ)',
  'วัน เวลา และสถานที่ พร้อมลิงก์หรือ QR แผนที่',
  'กำหนดการ (พิธีเช้า/ช่วงรับประทานอาหาร/งานเลี้ยง)',
  'การแต่งกาย (ถ้ามีธีมสี) และข้อมูลที่จอดรถ',
  'ช่องทางตอบรับและวันสุดท้ายที่ต้องตอบ (RSVP)',
  'ข้อควรทราบ เช่น งดเด็ก/ไม่มีที่นั่งเพิ่ม (ถ้ามี) เขียนให้สุภาพและชัดเจน',
];

export default async function Wedding() {
  const me = await currentUser();
  const [pkgs, orgs] = await Promise.all([
    db.select().from(packages).where(and(eq(packages.eventType, 'wedding'), eq(packages.active, true))).orderBy(asc(packages.price)),
    approvedCards({ type: 'wedding', limit: 3 }),
  ]);
  return (
    <div className="space-y-14">
      <header className="card relative overflow-hidden p-8 sm:p-12" style={{ background: 'linear-gradient(135deg, color-mix(in srgb, var(--brand-2) 18%, var(--surface)), var(--surface))' }}>
        <p className="font-serif-brand text-sm text-brand-2">Wedding Planner</p>
        <h1 className="mt-2 max-w-2xl text-4xl font-extrabold leading-tight text-brand sm:text-5xl">วางแผนงานแต่ง<br />ให้ครบ ไม่พลาดคิวสำคัญ</h1>
        <p className="mt-3 max-w-xl text-muted">ใส่วันงานแล้วระบบเรียงเช็กลิสต์ย้อนหลังให้ พร้อมงบประมาณ คู่มือการ์ดเชิญ และตัวช่วยร่างข้อความ — ใช้ฟรี ไม่ต้องสมัครสมาชิก</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="#planner" className="btn btn-primary">เริ่มวางแผน</a>
          <a href="#invitation" className="btn btn-ghost">คู่มือการ์ดเชิญ</a>
          <Link href="/booking/calendar" className="btn btn-ghost"><CalendarCheck className="size-4" />เช็กคิวช่างภาพ</Link>
        </div>
      </header>

      <Planner userId={me?.id ?? null} />

      <section id="invitation" aria-labelledby="inv" className="scroll-mt-24 space-y-6">
        <div><h2 id="inv" className="text-2xl font-extrabold text-brand">คู่มือทำการ์ดเชิญงานแต่ง</h2>
          <p className="text-muted">ทำให้ครบตั้งแต่ข้อมูล จังหวะเวลา ไปจนถึงการสั่งพิมพ์</p></div>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="card p-5"><h3 className="mb-3 font-bold">1) ข้อมูลที่ควรมีในการ์ด</h3>
            <ul className="space-y-2 text-sm">{CARD_MUST_HAVE.map((t) => <li key={t} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-emerald-500" />{t}</li>)}</ul></div>
          <div className="card p-5"><h3 className="mb-3 font-bold">2) จังหวะเวลา</h3>
            <ul className="space-y-2 text-sm text-muted">
              <li><b className="text-ink">~4 เดือนก่อน</b> ออกแบบการ์ดและสรุปรายชื่อแขก</li>
              <li><b className="text-ink">~3 เดือนก่อน</b> สั่งพิมพ์ (โดยทั่วไปโรงพิมพ์ใช้เวลาออกแบบ พิสูจน์อักษร และพิมพ์ รวมหลายสัปดาห์)</li>
              <li><b className="text-ink">6–8 สัปดาห์ก่อน</b> ส่งการ์ด/ลิงก์ออนไลน์ให้แขก</li>
              <li><b className="text-ink">~3 สัปดาห์ก่อน</b> ปิดรับตอบรับและยืนยันจำนวนแขก</li>
            </ul></div>
          <div className="card p-5"><h3 className="mb-3 font-bold">3) เคล็ดลับการพิมพ์</h3>
            <ul className="space-y-2 text-sm text-muted">
              <li>ขนาดที่นิยมคือ 5×7 นิ้ว หรือ 4×6 นิ้ว ถามโรงพิมพ์เรื่องซองที่พอดีกัน</li>
              <li>สั่งเผื่อจากรายชื่อแขกราว 10% สำหรับการแก้ไขหรือแขกเพิ่ม</li>
              <li>ตรวจชื่อ วัน เวลา และเบอร์โทรซ้ำอย่างน้อยสองคน ก่อนยืนยันพิมพ์</li>
              <li>ใช้รูปพรีเวดดิ้งความละเอียดสูง — ขอไฟล์จากช่างภาพล่วงหน้า</li>
              <li>ทำคู่กับการ์ดออนไลน์ส่งทาง LINE เพื่อประหยัดและแก้ข้อมูลได้ทันที</li>
            </ul></div>
        </div>
        <div className="card p-5 sm:p-6"><h3 className="mb-4 text-lg font-bold">ตัวช่วยร่างข้อความการ์ดเชิญ</h3><InvitationGenerator /></div>
        <p className="no-print mt-3 text-center text-sm"><Link href="/invitations" className="font-semibold text-brand underline">สร้างการ์ดเชิญออนไลน์ แชร์ทาง LINE และรับตอบรับ →</Link></p>
      </section>

      <section aria-labelledby="photo" className="space-y-4">
        <h2 id="photo" className="text-2xl font-extrabold text-brand">จองช่างภาพงานแต่ง</h2>
        {pkgs.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {pkgs.map((p) => (
              <div key={p.id} className="card p-5"><h3 className="font-bold">{p.name}</h3><div className="my-1 text-2xl font-extrabold text-brand">{baht(p.price)}</div>
                <p className="text-sm text-muted">{p.description}</p></div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          <Link href="/booking/calendar" className="btn btn-primary"><CalendarCheck className="size-4" />ดูคิวว่างและจอง</Link>
          <Link href="/gallery?cat=wedding" className="btn btn-ghost">ดูผลงานงานแต่ง</Link>
        </div>
      </section>

      {orgs.length > 0 && (
        <section aria-labelledby="orgs" className="space-y-4">
          <div className="flex items-end gap-3"><h2 id="orgs" className="text-2xl font-extrabold text-brand">ออแกไนซ์งานแต่ง</h2>
            <Link href="/organizers?type=wedding" className="ml-auto text-sm text-brand underline"><Users className="mr-1 inline size-4" />ดูทั้งหมด</Link></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{orgs.map((o) => <OrgCard key={o.id} o={o} />)}</div>
        </section>
      )}
    </div>
  );
}
