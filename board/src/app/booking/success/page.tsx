import Link from 'next/link';
import { CircleCheck } from 'lucide-react';
export default async function Success({ searchParams }: { searchParams: Promise<{ id?: string; t?: string }> }) {
  const sp = await searchParams;
  const id = (sp.id ?? '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 30), t = (sp.t ?? '').slice(0, 600);
  return (
    <div className="card mx-auto max-w-md p-10 text-center">
      <CircleCheck className="mx-auto size-14 text-ok" />
      <h1 className="mt-4 text-2xl font-extrabold">ส่งคำขอจองแล้ว</h1>
      <p className="mt-2 text-muted">เก็บรหัสนี้ไว้อ้างอิงเมื่อติดต่อเรา</p>
      <div className="my-5 rounded-xl bg-surface2 p-3 font-mono text-lg font-bold tracking-wider">{id}</div>
      <Link href={`/booking/pay?id=${id}${t ? `&t=${encodeURIComponent(t)}` : ''}`} className="btn btn-primary mb-4 w-full justify-center">ชำระมัดจำเพื่อล็อกคิว</Link>
      <p className="mb-5 text-sm text-muted">ติดตามสถานะและลำดับคิวได้ที่ <Link href="/booking/status" className="text-brand underline">เช็คสถานะการจอง</Link> (ใช้รหัสนี้ + เบอร์โทร) หรือดู <Link href="/booking/mine" className="text-brand underline">การจองของฉัน</Link> หากเข้าสู่ระบบอยู่</p>
      <Link href="/" className="btn btn-primary">กลับหน้าบอร์ด</Link>
    </div>
  );
}
