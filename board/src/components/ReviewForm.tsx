'use client';
import { Form, Field } from './Form';
import { submitReview } from '@/app/review-actions';

export function ReviewForm({ bookingId }: { bookingId: string }) {
  return (
    <details className="rounded-xl bg-surface2 p-3">
      <summary className="cursor-pointer text-sm font-semibold text-brand">เขียนรีวิวงานนี้</summary>
      <Form action={submitReview} submit="ส่งรีวิว" className="mt-3 space-y-3">
        <input type="hidden" name="bookingId" value={bookingId} />
        <Field label="ความพึงพอใจ">
          <select name="rating" defaultValue="5" className="input">
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}{'☆'.repeat(5 - n)} ({n})</option>)}
          </select>
        </Field>
        <Field label="รีวิว (10-600 ตัวอักษร)"><textarea name="comment" required minLength={10} maxLength={600} rows={4} className="input" /></Field>
      </Form>
    </details>
  );
}
