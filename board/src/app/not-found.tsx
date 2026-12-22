import Link from 'next/link';
import { Compass } from 'lucide-react';

export const metadata = { title: 'ไม่พบหน้านี้', robots: { index: false } };

export default function NotFound() {
  return (
    <div className="card mx-auto max-w-lg p-10 text-center">
      <Compass className="mx-auto size-12 text-brand" aria-hidden />
      <h1 className="mt-4 text-3xl font-extrabold">ไม่พบหน้านี้</h1>
      <p className="mt-2 text-muted">ลิงก์อาจผิด ถูกลบไปแล้ว หรือคุณไม่มีสิทธิ์เข้าถึงหน้านี้</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn btn-primary">กลับหน้าแรก</Link>
        <Link href="/pricing" className="btn btn-ghost">ดูเรทราคา</Link>
        <Link href="/booking" className="btn btn-ghost">จองช่างภาพ</Link>
      </div>
    </div>
  );
}
