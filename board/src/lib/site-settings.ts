import 'server-only';
import { eq } from 'drizzle-orm';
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
    return GROUPS.map((g) => ({
      ...g,
      pkgs: g.pkgs.filter((p) => by.get(p.name)?.active !== false).map((p) => ({ ...p, price: by.get(p.name)?.price ?? p.price })),
      addons: g.addons?.map((a) => ({ ...a, price: a.price !== undefined ? (addons[addonKey(g, a.text)] ?? a.price) : a.price })),
    })).filter((g) => g.pkgs.length > 0);
  } catch { return GROUPS; }
}
