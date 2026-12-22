'use client';
import { Form, Field } from './Form';
import { submitRsvp } from '@/app/invitation-actions';
export function RsvpForm({ slug }: { slug: string }) {
  return (
    <Form action={submitRsvp.bind(null, slug)} submit="ส่งคำตอบ">
      <Field label="ชื่อ-นามสกุล"><input name="name" required maxLength={60} className="input" /></Field>
      <fieldset className="flex gap-4 text-sm"><label><input type="radio" name="attending" value="yes" defaultChecked /> ไปร่วมงาน</label><label><input type="radio" name="attending" value="no" /> ไม่สะดวก</label></fieldset>
      <Field label="จำนวนผู้ร่วมงาน (รวมตัวเอง)"><input name="guests" type="number" min={1} max={10} defaultValue={1} className="input" /></Field>
      <Field label="ข้อความถึงคู่บ่าวสาว (ไม่บังคับ)"><input name="note" maxLength={200} className="input" /></Field>
    </Form>
  );
}
