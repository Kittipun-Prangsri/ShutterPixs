'use client';
import { cancelMyBooking } from '@/app/actions';

export function CancelBooking({ id }: { id: string }) {
  return (
    <form action={cancelMyBooking.bind(null, id)} onSubmit={(e) => { if (!confirm(`ยกเลิกการจอง ${id}?`)) e.preventDefault(); }}>
      <button className="btn btn-ghost !py-2 text-sm text-red-500">ยกเลิกการจอง</button>
    </form>
  );
}
