import Link from 'next/link';
import { Form, Field } from '@/components/Form';
import { lookupBooking } from '../../actions';
export const metadata = { title: 'เช็คสถานะการจอง' };

export default function Status() {
  return (
    <div className="card mx-auto max-w-md p-8">
      <h1 className="mb-1 text-2xl font-extrabold">เช็คสถานะการจอง</h1>
      <p className="mb-6 text-sm text-muted">กรอกรหัสจอง (SP-…) และเบอร์โทรที่ใช้จอง</p>
      <Form action={lookupBooking} submit="ตรวจสอบ">
        <Field label="รหัสจอง"><input name="id" required placeholder="SP-20300101-123456" className="input font-mono" /></Field>
        <Field label="เบอร์โทร"><input name="phone" required inputMode="tel" className="input" /></Field>
      </Form>
      <p className="mt-4 text-sm text-muted"><Link href="/booking/calendar" className="text-brand underline">ดูปฏิทินคิวว่าง</Link></p>
    </div>
  );
}
