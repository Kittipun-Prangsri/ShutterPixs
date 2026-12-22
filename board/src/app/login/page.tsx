import Link from 'next/link';
import { Form, Field } from '@/components/Form';
import { login } from '../actions';
export default function Login() {
  return (
    <div className="card mx-auto max-w-md p-8">
      <h1 className="mb-6 text-2xl font-extrabold">เข้าสู่ระบบ</h1>
      <Form action={login} submit="เข้าสู่ระบบ">
        <Field label="ชื่อผู้ใช้หรืออีเมล"><input name="id" required autoComplete="username" className="input" /></Field>
        <Field label="รหัสผ่าน"><input name="password" type="password" required autoComplete="current-password" className="input" /></Field>
      </Form>
      <p className="mt-4 text-sm text-muted">ยังไม่มีบัญชี? <Link href="/register" className="text-brand underline">สมัครสมาชิก</Link></p>
    </div>
  );
}
