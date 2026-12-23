'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { and, eq, inArray, or, sql } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, payments } from '@/db/schema';
import { currentUser } from '@/lib/auth';
import { fstr } from '@/lib/cleanq';
import { rateLimit } from '@/lib/rate';
import { notifyAdmins } from '@/lib/notify';
import { pushAdmin } from '@/lib/line';
import { slipFlex } from '@/lib/lineflex';
import { payToken, validPayToken } from '@/lib/paytoken';
import { MAX_SLIP_BYTES, bookingMoney, storeSlip } from '@/lib/payments';
import { issuerSchema, paymentSchema, setSetting } from '@/lib/site-settings';
import { canPay } from '@/lib/payaccess';
import { remove } from '@/lib/storage';
import type { FormState } from './actions';

const digits = (s: string) => s.replace(/\D/g, '');
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
const ipOf = async () => (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
const isAdmin = async () => (await currentUser())?.role === 'admin';

/** Guest re-entry to the pay page: booking id + phone (same proof as the status page) → fresh pay token. */
export async function openPayment(_: FormState, fd: FormData): Promise<FormState> {
  if (!rateLimit(`payopen:${await ipOf()}`, 10, 10 * 60_000)) return { error: 'ลองถี่เกินไป ลองใหม่ใน 10 นาที' };
  const id = fstr(fd.get('id') ?? '').trim().toUpperCase().slice(0, 30), phone = digits(fstr(fd.get('phone') ?? ''));
  const [b] = id ? await db.select({ phone: bookings.customerPhone }).from(bookings).where(eq(bookings.id, id)).limit(1) : [];
  if (!b || phone.length < 9 || digits(b.phone) !== phone) return { error: 'ไม่พบรายการ ตรวจสอบรหัสจองและเบอร์โทรอีกครั้ง' };
  redirect(`/booking/pay?id=${id}&t=${await payToken(id)}`);
}

export async function submitSlip(_: FormState, fd: FormData): Promise<FormState> {
  if (!rateLimit(`slip:${await ipOf()}`, 8, 60 * 60_000)) return { error: 'ส่งถี่เกินไป ลองใหม่ภายหลัง' };
  const id = fstr(fd.get('id') ?? '').trim().toUpperCase().slice(0, 30), token = fstr(fd.get('t') ?? '');
  if (!(await canPay(id, token))) return { error: 'ลิงก์หมดอายุ กรุณาเปิดหน้าชำระเงินใหม่จากรหัสจอง' };
  const m = await bookingMoney(id);
  if (!m) return { error: 'ไม่พบการจอง' };
  if (m.booking.status === 'cancelled') return { error: 'การจองนี้ถูกยกเลิกแล้ว' };
  if (m.remaining <= 0) return { error: 'ชำระครบแล้ว ไม่ต้องส่งสลิปเพิ่ม' };
  const method = fstr(fd.get('method') ?? '');
  if (!['bank', 'promptpay'].includes(method)) return { error: 'เลือกวิธีชำระเงิน' };
  const amount = Number(fstr(fd.get('amount') ?? '').replace(/,/g, ''));
  if (!Number.isInteger(amount) || amount < 1) return { error: 'กรอกยอดที่โอน (บาท)' };
  if (amount > m.remaining) return { error: `ยอดเกินยอดคงเหลือ (${m.remaining.toLocaleString('th-TH')} บาท)` };
  if (m.payments.filter((p) => p.status === 'pending').length >= 5) return { error: 'มีสลิปรอตรวจหลายรายการแล้ว กรุณารอแอดมินตรวจสอบ' };
  const file = fd.get('slip');
  if (!(file instanceof File) || file.size === 0) return { error: 'แนบรูปสลิปโอนเงิน' };
  if (file.size > MAX_SLIP_BYTES) return { error: 'ไฟล์ใหญ่เกิน 10 MB' };
  let key: string;
  try { key = await storeSlip(Buffer.from(await file.arrayBuffer())); } catch (e) { return { error: e instanceof Error && e.message.startsWith('รองรับ') ? e.message : 'อ่านรูปไม่ได้ ลองแนบรูปสลิปอีกครั้ง' }; }
  await db.insert(payments).values({ bookingId: id, kind: m.kindNow, method, amount, slipKey: key });
  const b = m.booking, kindTh = m.kindNow === 'deposit' ? 'มัดจำ' : 'ส่วนที่เหลือ';
  await notifyAdmins('payment-new', `แจ้งโอน${kindTh} ฿${amount.toLocaleString('th-TH')} ${b.customerName} (${id}) รอตรวจสลิป`, `/booking/admin#${id}`).catch(() => {});
  await pushAdmin(`💰 แจ้งโอน${kindTh}\nรหัส: ${id}\nยอดที่แจ้ง: ฿${amount.toLocaleString('th-TH')} (${method === 'promptpay' ? 'พร้อมเพย์' : 'โอนบัญชี'})\nลูกค้า: ${b.customerName} · ${b.customerPhone}\nงานวันที่: ${b.eventDate}\nตรวจสลิปและยืนยัน: ${SITE}/booking/admin#${id}`, slipFlex({ id, kind: m.kindNow, amount, method: method === 'promptpay' ? 'promptpay' : 'bank', name: b.customerName, phone: b.customerPhone, date: b.eventDate, pkg: m.pkg }, SITE));
  revalidatePath('/booking/pay'); revalidatePath('/booking/admin');
  redirect(`/booking/pay/done?id=${id}&t=${encodeURIComponent(await payToken(id))}`);
}

/** Admin decision on one slip. Confirming adds the amount to paid_amount exactly once (guarded by status = 'pending'). */
export async function decidePayment(fd: FormData) {
  if (!(await isAdmin())) return;
  const id = Number(fd.get('id')), decision = fstr(fd.get('decision') ?? ''), note = fstr(fd.get('note') ?? '').trim().slice(0, 200);
  if (!Number.isInteger(id) || !['confirmed', 'rejected'].includes(decision)) return;
  await db.transaction(async (tx) => {
    const done = await tx.update(payments).set({ status: decision, note, decidedAt: new Date() }).where(and(eq(payments.id, id), eq(payments.status, 'pending'))).returning();
    const p = done[0]; if (!p || decision !== 'confirmed') return;
    await tx.update(bookings).set({ paidAmount: sql`least(${bookings.totalPrice}, ${bookings.paidAmount} + ${p.amount})` }).where(eq(bookings.id, p.bookingId));
    const [b] = await tx.select({ s: bookings.status, paid: bookings.paidAmount, dep: bookings.depositAmount }).from(bookings).where(eq(bookings.id, p.bookingId)).limit(1);
    if (b && b.s === 'pending' && p.kind === 'deposit' && b.paid >= (b.dep ?? 1)) await tx.update(bookings).set({ status: 'confirmed' }).where(eq(bookings.id, p.bookingId));
  });
  revalidatePath('/booking/admin'); revalidatePath('/booking/pay'); revalidatePath('/admin');
}

export async function setDepositAmount(fd: FormData) {
  if (!(await isAdmin())) return;
  const id = fstr(fd.get('id') ?? '').slice(0, 30), v = Number(fstr(fd.get('deposit') ?? '').replace(/,/g, ''));
  if (!Number.isInteger(v) || v < 0 || v > 1_000_000) return;
  await db.update(bookings).set({ depositAmount: sql`least(${v}, ${bookings.totalPrice})` }).where(eq(bookings.id, id));
  revalidatePath('/booking/admin'); revalidatePath('/booking/pay');
}

/** Payment settings (deposit %, bank accounts, PromptPay). */
export async function savePaymentConfig(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await isAdmin())) return { error: 'ไม่มีสิทธิ์' };
  const banks: { bank: string; number: string; name: string }[] = [];
  for (let i = 1; i <= 3; i++) {
    const bank = fstr(fd.get(`bank${i}`) ?? '').trim(), number = fstr(fd.get(`number${i}`) ?? '').trim(), name = fstr(fd.get(`name${i}`) ?? '').trim();
    if (!bank && !number && !name) continue;
    if (!bank || !number || !name) return { error: `บัญชีที่ ${i}: กรอกให้ครบทั้งธนาคาร เลขบัญชี และชื่อบัญชี หรือเว้นว่างทั้งแถว` };
    banks.push({ bank, number, name });
  }
  const parsed = paymentSchema.safeParse({ depositPercent: Number(fd.get('depositPercent')), depositFixed: Number(fd.get('depositFixed') || 0), banks, promptpayId: digits(fstr(fd.get('promptpayId') ?? '')), promptpayName: fstr(fd.get('promptpayName') ?? '') });
  if (!parsed.success) return { error: 'ตรวจสอบข้อมูล: มัดจำ 1 – 100%, เลขบัญชีเป็นตัวเลข, พร้อมเพย์เป็นเบอร์มือถือ 10 หลัก หรือเลขบัตร/นิติบุคคล 13 หลัก หรือ e-wallet 15 หลัก' };
  if (!parsed.data.banks.length && !parsed.data.promptpayId) return { error: 'ตั้งอย่างน้อยหนึ่งวิธีชำระ: บัญชีธนาคารหรือพร้อมเพย์' };
  await setSetting('payment', JSON.stringify(parsed.data));
  revalidatePath('/admin/payment'); revalidatePath('/booking/pay'); revalidatePath('/booking/success');
  return { ok: 'บันทึกวิธีชำระเงินแล้ว' };
}

/** Admin completes/corrects the event details printed on the documents. */
export async function updateEventInfo(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await isAdmin())) return { error: 'ไม่มีสิทธิ์' };
  const id = fstr(fd.get('id') ?? '').slice(0, 30);
  const f = (k: string, n: number) => fstr(fd.get(k) ?? '').trim().slice(0, n);
  const hit = await db.update(bookings).set({ hostName: f('hostName', 120), eventName: f('eventName', 120), eventTime: f('eventTime', 200), venue: f('venue', 300) }).where(eq(bookings.id, id)).returning({ id: bookings.id });
  if (!hit.length) return { error: 'ไม่พบการจอง' };
  revalidatePath('/booking/admin'); revalidatePath('/booking/doc');
  return { ok: 'บันทึกแล้ว' };
}

export async function saveIssuer(_: FormState, fd: FormData): Promise<FormState> {
  if (!(await isAdmin())) return { error: 'ไม่มีสิทธิ์' };
  const parsed = issuerSchema.safeParse({ businessName: fstr(fd.get('businessName') ?? ''), email: fstr(fd.get('email') ?? ''), address: fstr(fd.get('address') ?? ''), signerName: fstr(fd.get('signerName') ?? '') });
  if (!parsed.success) return { error: 'ตรวจสอบข้อมูล: ต้องมีชื่อธุรกิจ และข้อความไม่ยาวเกินกำหนด' };
  await setSetting('issuer', JSON.stringify(parsed.data));
  revalidatePath('/admin/payment'); revalidatePath('/booking/doc');
  return { ok: 'บันทึกข้อมูลหัวเอกสารแล้ว' };
}

// ---- Trial bookings: mark, delete one, clear all ----
const isAdmin2 = async () => (await currentUser())?.role === 'admin';
const refreshBookings = () => { for (const p of ['/booking/admin', '/admin', '/booking', '/booking/calendar']) revalidatePath(p); };

/** Delete bookings (payments cascade) and their private slip images. Callers pass only ids already checked as deletable. */
async function purge(ids: string[]) {
  if (!ids.length) return 0;
  const slips = await db.select({ k: payments.slipKey }).from(payments).where(inArray(payments.bookingId, ids));
  await db.delete(bookings).where(inArray(bookings.id, ids));
  await Promise.all(slips.map((s) => remove(s.k).catch(() => {})));
  return ids.length;
}

export async function setBookingTest(fd: FormData): Promise<void> {
  if (!(await isAdmin2())) return;
  const id = fstr(fd.get('id') ?? '').slice(0, 30);
  await db.update(bookings).set({ isTest: fd.get('test') === '1' }).where(eq(bookings.id, id));
  refreshBookings();
}

/** Only trial or cancelled bookings can be deleted, so a live customer booking can't be removed by a stray click. */
export async function deleteBooking(fd: FormData): Promise<void> {
  if (!(await isAdmin2())) return;
  const id = fstr(fd.get('id') ?? '').slice(0, 30);
  const [b] = await db.select({ id: bookings.id }).from(bookings).where(and(eq(bookings.id, id), or(eq(bookings.isTest, true), eq(bookings.status, 'cancelled')))).limit(1);
  if (b) await purge([b.id]);
  refreshBookings();
}

export async function deleteTestBookings(): Promise<void> {
  if (!(await isAdmin2())) return;
  const rows = await db.select({ id: bookings.id }).from(bookings).where(eq(bookings.isTest, true));
  await purge(rows.map((r) => r.id));
  refreshBookings();
}
