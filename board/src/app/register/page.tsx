import Link from 'next/link';
import { safeNext } from '@/lib/next-path';
import { Form, Field } from '@/components/Form';
import { register } from '../actions';
export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  return (
    <div className="card mx-auto max-w-md p-8">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo-mark.png" alt="" width={28} height={40} className="logo-ink mx-auto mb-4 h-14 w-auto" />
      <h1 className="mb-6 text-2xl font-extrabold">สมัครสมาชิก</h1>
      <Form action={register} submit="สร้างบัญชี">
        {next !== '/' && <input type="hidden" name="next" value={next} />}
        <Field label="ชื่อที่แสดง"><input name="displayName" required maxLength={40} className="input" /></Field>
        <Field label="ชื่อผู้ใช้ (a-z, 0-9, _)"><input name="username" required pattern="[a-zA-Z0-9_]{3,20}" autoComplete="username" className="input" /></Field>
        <Field label="อีเมล"><input name="email" type="email" required autoComplete="email" className="input" /></Field>
        <Field label="รหัสผ่าน (อย่างน้อย 8 ตัว)"><input name="password" type="password" required minLength={8} autoComplete="new-password" className="input" /></Field>
      </Form>
      <p className="mt-4 text-sm text-muted">มีบัญชีแล้ว? <Link href={next !== '/' ? `/login?next=${encodeURIComponent(next)}` : '/login'} className="text-brand underline">เข้าสู่ระบบ</Link></p>
    </div>
  );
}
