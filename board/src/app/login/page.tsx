import Link from 'next/link';
import { safeNext } from '@/lib/next-path';
import { Form, Field } from '@/components/Form';
import { login } from '../actions';
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  return (
    <div className="card mx-auto max-w-md p-8">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-mark.png" alt="" width={28} height={40} className="logo-ink mx-auto mb-4 h-14 w-auto" />
      <h1 className="mb-6 text-2xl font-extrabold">เข้าสู่ระบบ</h1>
      <Form action={login} submit="เข้าสู่ระบบ">
        {next !== '/' && <input type="hidden" name="next" value={next} />}
        <Field label="ชื่อผู้ใช้หรืออีเมล"><input name="id" required autoComplete="username" className="input" /></Field>
        <Field label="รหัสผ่าน"><input name="password" type="password" required autoComplete="current-password" className="input" /></Field>
      </Form>
      <p className="mt-4 text-sm text-muted">ยังไม่มีบัญชี? <Link href={next !== '/' ? `/register?next=${encodeURIComponent(next)}` : '/register'} className="text-brand underline">สมัครสมาชิก</Link></p>
    </div>
  );
}
