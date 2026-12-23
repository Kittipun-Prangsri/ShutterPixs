import 'server-only';
import { and, asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { packages, settings } from '@/db/schema';
import { GROUPS, TRAVEL, type Group } from './pricing';

/** Everything the admin can edit lives in the DB; every reader falls back to the code defaults, so a missing table/row never breaks a public page. */
export const travelSchema = z.object({
  tiers: z.array(z.object({ km: z.number().int().min(1).max(5000), price: z.number().int().min(0).max(100_000) })).min(1).max(4),
  note: z.string().max(400),
});
export type Travel = { title: string; lead: string; tiers: { km: number; price: number }[]; note: string };

async function getSetting(key: string): Promise<string | null> {
  try { const [r] = await db.select({ v: settings.value }).from(settings).where(eq(settings.key, key)).limit(1); return r?.v ?? null; } catch { return null; }
}
export async function setSetting(key: string, value: string) {
  await db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
}

export async function getTravel(): Promise<Travel> {
  const raw = await getSetting('travel');
  if (raw) { try { const t = travelSchema.parse(JSON.parse(raw)); return { title: TRAVEL.title, lead: TRAVEL.lead, tiers: [...t.tiers].sort((a, b) => a.km - b.km), note: t.note }; } catch { /* corrupt → defaults */ } }
  return { title: TRAVEL.title, lead: TRAVEL.lead, tiers: TRAVEL.tiers, note: TRAVEL.note };
}

/** Add-on prices are free text ("2,500 บาท"), keyed by "<group id>|<add-on text>". */
export const addonKey = (g: Group, text: string) => `${g.id}|${text}`;
export async function getAddonPrices(): Promise<Record<string, string>> {
  const raw = await getSetting('addons');
  if (!raw) return {};
  try { const o = JSON.parse(raw) as unknown; return o && typeof o === 'object' ? Object.fromEntries(Object.entries(o as Record<string, unknown>).filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, (v as string).slice(0, 40)])) : {}; } catch { return {}; }
}

/** The public rate card: code layout/text, with prices and visibility taken from the packages table and add-on prices from settings. */
export async function pricedGroups(): Promise<Group[]> {
  try {
    const [rows, addons] = await Promise.all([db.select({ name: packages.name, price: packages.price, active: packages.active }).from(packages), getAddonPrices()]);
    const by = new Map(rows.map((r) => [r.name, r]));
    const custom = await db.select().from(packages).where(and(eq(packages.custom, true), eq(packages.active, true))).orderBy(asc(packages.price), asc(packages.id));
    const eventGroup: Group[] = custom.length ? [{
      id: 'event', eventType: 'event', title: 'อีเวนต์', subtitle: 'ถ่ายภาพงานอีเวนต์ งานเลี้ยง สัมมนา และงานองค์กร — ราคาตามแพ็กเกจด้านล่าง',
      pkgs: custom.map((c) => ({ name: c.name, label: c.label || c.name, price: c.price, time: c.timeText, hours: c.hoursText || undefined, blurb: c.blurb,
        bullets: c.bullets ? c.bullets.split('\n').map((x) => x.trim()).filter(Boolean) : undefined })),
    }] : [];
    return [...GROUPS.map((g) => ({
      ...g,
      pkgs: g.pkgs.filter((p) => by.get(p.name)?.active !== false).map((p) => ({ ...p, price: by.get(p.name)?.price ?? p.price })),
      addons: g.addons?.map((a) => ({ ...a, price: a.price !== undefined ? (addons[addonKey(g, a.text)] ?? a.price) : a.price })),
    })).filter((g) => g.pkgs.length > 0), ...eventGroup];
  } catch { return GROUPS; }
}

/** How customers pay. Bank/PromptPay details are business data typed in by the admin (never in git). */
export const paymentSchema = z.object({
  depositPercent: z.number().int().min(1).max(100),
  depositFixed: z.number().int().min(0).max(1_000_000).default(0),
  banks: z.array(z.object({ bank: z.string().trim().min(1).max(40), number: z.string().trim().regex(/^[0-9][0-9\- ]{4,29}$/), name: z.string().trim().min(1).max(80) })).max(3),
  promptpayId: z.string().regex(/^(\d{10}|\d{13}|\d{15})?$/),
  promptpayName: z.string().trim().max(80),
});
export type PaymentConfig = z.infer<typeof paymentSchema>;
export const PAYMENT_DEFAULT: PaymentConfig = { depositPercent: 30, depositFixed: 0, banks: [], promptpayId: '', promptpayName: '' };
export async function getPaymentConfig(): Promise<PaymentConfig> {
  const raw = await getSetting('payment');
  if (raw) { try { return paymentSchema.parse(JSON.parse(raw)); } catch { /* corrupt → defaults */ } }
  return PAYMENT_DEFAULT;
}
/** A fixed baht amount (depositFixed > 0) wins over the percentage. Otherwise rounded UP to the next 100 baht (a clean number for the customer), never above the total. */
export const depositFor = (total: number, percent: number, fixed = 0) => fixed > 0 ? Math.min(total, fixed) : Math.min(total, Math.ceil((total * percent) / 100 / 100) * 100);

/** Who issues the documents. Phone / LINE come from the NEXT_PUBLIC_* contact env vars, so only name, email, address and signer live here. */
export const issuerSchema = z.object({ businessName: z.string().trim().min(1).max(80), email: z.string().trim().max(80), address: z.string().trim().max(200), signerName: z.string().trim().max(80) });
export type Issuer = z.infer<typeof issuerSchema>;
export const ISSUER_DEFAULT: Issuer = { businessName: 'SHUTTER PIX PHOTOGRAPHY', email: '', address: '', signerName: '' };
export async function getIssuer(): Promise<Issuer> {
  const raw = await getSetting('issuer');
  if (raw) { try { return issuerSchema.parse(JSON.parse(raw)); } catch { /* corrupt → defaults */ } }
  return ISSUER_DEFAULT;
}
