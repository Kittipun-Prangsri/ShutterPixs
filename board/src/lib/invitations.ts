import { todayTH } from './dates';
export const THEMES = [
  ['rose', 'กุหลาบ', 'from-rose-100 to-amber-50 text-rose-900'],
  ['sage', 'เขียวเซจ', 'from-emerald-100 to-lime-50 text-emerald-900'],
  ['night', 'ราตรี', 'from-slate-800 to-slate-950 text-amber-100'],
] as const;
export const themeClass = (k: string) => (THEMES.find((t) => t[0] === k) ?? THEMES[0])[2];
export const MAX_INVITATIONS = 5;
export const MAX_RSVPS = 500;
/** Only http(s) links are allowed (blocks javascript:/data: URLs rendered into href). */
export const safeUrl = (v: string) => { try { const u = new URL(v); return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : ''; } catch { return ''; } };
/** RSVPs are accepted while the owner has them open AND the event day has not passed (Thailand date). */
export const rsvpAccepting = (inv: { rsvpOpen: boolean; eventDate: string }) => inv.rsvpOpen && inv.eventDate >= todayTH();
