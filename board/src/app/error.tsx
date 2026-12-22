'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { TriangleAlert } from 'lucide-react';

/** Route-level error boundary. Never shows error.message (could leak internals) — only the opaque digest for support. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="card mx-auto max-w-lg p-10 text-center">
      <TriangleAlert className="mx-auto size-12 text-amber-500" aria-hidden />
      <h1 className="mt-4 text-3xl font-extrabold">เกิดข้อผิดพลาดชั่วคราว</h1>
      <p className="mt-2 text-muted">ขออภัยครับ ระบบขัดข้อง ลองใหม่อีกครั้ง หากยังไม่หายโปรดติดต่อช่างภาพ</p>
      {error.digest && <p className="mt-2 font-mono text-xs text-muted">รหัสอ้างอิง: {error.digest}</p>}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button onClick={reset} className="btn btn-primary">ลองใหม่</button>
        <Link href="/" className="btn btn-ghost">กลับหน้าแรก</Link>
      </div>
    </div>
  );
}
