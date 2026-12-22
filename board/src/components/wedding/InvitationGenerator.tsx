'use client';
import { useEffect, useMemo, useState } from 'react';
import { CopyButton } from './CopyButton';
import { isDate, parsePlan, thaiDate } from '@/lib/wedding';

const KEY = 'shutterpixs-wedding-plan-v1';
const c = (s: string, max: number) => s.trim().slice(0, max);

export function InvitationGenerator() {
  const [f, setF] = useState({ groom: '', bride: '', date: '', time: '', venue: '', map: '', rsvp: '' });
  useEffect(() => {
    const d = parsePlan(localStorage.getItem(KEY)).date; if (d) setF((x) => ({ ...x, date: d }));
    const on = (e: Event) => { const v = (e as CustomEvent<string>).detail; if (typeof v === 'string' && v) setF((x) => ({ ...x, date: v })); };
    window.addEventListener('wedding-plan-date', on); return () => window.removeEventListener('wedding-plan-date', on);
  }, []);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const texts = useMemo(() => {
    const groom = c(f.groom, 60) || '[ชื่อเจ้าบ่าว]', bride = c(f.bride, 60) || '[ชื่อเจ้าสาว]', venue = c(f.venue, 120) || '[สถานที่]';
    const time = c(f.time, 20) || '[เวลา]', rsvp = c(f.rsvp, 80);
    const map = /^https:\/\/[^\s<>"']+$/i.test(f.map.trim()) ? f.map.trim() : '';
    const validDate = isDate(f.date);
    const dTh = validDate ? thaiDate(f.date, true) : '[วัน เดือน ปี]';
    const dEn = validDate ? new Date(`${f.date}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '[date]';
    const mapLine = map ? `\nแผนที่: ${map}` : '', rsvpLine = rsvp ? `\nโปรดแจ้งตอบรับที่ ${rsvp}` : '';
    return [
      ['ทางการ (ไทย)', `ขอเรียนเชิญท่านและครอบครัว\nร่วมเป็นเกียรติในพิธีมงคลสมรส\nระหว่าง\n${groom}\nและ\n${bride}\n\nใน${dTh}\nเวลา ${time} น.\nณ ${venue}${mapLine}${rsvpLine}\n\nด้วยความยินดียิ่ง`],
      ['เป็นกันเอง (ไทย)', `💍 ${groom} & ${bride}\nกำลังจะแต่งงานกันแล้ว!\n\nขอเชิญมาร่วมแสดงความยินดีและแชร์ช่วงเวลาดี ๆ ด้วยกัน\n📅 ${dTh}\n🕐 ${time} น.\n📍 ${venue}${mapLine}${rsvpLine}\n\nแล้วเจอกันนะ ❤️`],
      ['English', `Together with their families\n${bride} & ${groom}\nrequest the pleasure of your company\nat their wedding celebration\n\n${dEn}\n${time}\n${venue}${map ? `\nMap: ${map}` : ''}${rsvp ? `\nRSVP: ${rsvp}` : ''}`],
    ] as const;
  }, [f]);

  const inp = 'input !py-2';
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1"><span className="text-sm text-muted">ชื่อเจ้าบ่าว</span><input className={inp} value={f.groom} onChange={set('groom')} maxLength={60} /></label>
        <label className="space-y-1"><span className="text-sm text-muted">ชื่อเจ้าสาว</span><input className={inp} value={f.bride} onChange={set('bride')} maxLength={60} /></label>
        <label className="space-y-1"><span className="text-sm text-muted">วันที่จัดงาน</span><input type="date" className={inp} value={f.date} onChange={set('date')} /></label>
        <label className="space-y-1"><span className="text-sm text-muted">เวลา (เช่น 11.09)</span><input className={inp} value={f.time} onChange={set('time')} maxLength={20} /></label>
        <label className="space-y-1 sm:col-span-2"><span className="text-sm text-muted">สถานที่</span><input className={inp} value={f.venue} onChange={set('venue')} maxLength={120} /></label>
        <label className="space-y-1"><span className="text-sm text-muted">ลิงก์แผนที่ (https://… ไม่บังคับ)</span><input className={inp} value={f.map} onChange={set('map')} maxLength={300} /></label>
        <label className="space-y-1"><span className="text-sm text-muted">ช่องทางตอบรับ (LINE/เบอร์ ไม่บังคับ)</span><input className={inp} value={f.rsvp} onChange={set('rsvp')} maxLength={80} /></label>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {texts.map(([title, body]) => (
          <div key={title} className="card flex flex-col gap-3 p-4">
            <div className="flex items-center gap-2"><h4 className="font-bold">{title}</h4><span className="ml-auto"><CopyButton text={body} /></span></div>
            <pre data-testid={`tpl-${title}`} className="whitespace-pre-wrap break-words rounded-xl bg-surface2 p-3 font-[inherit] text-sm leading-relaxed">{body}</pre>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted">ข้อความเป็นแบบร่าง ควรปรับคำให้ตรงกับธรรมเนียมของครอบครัวและศาสนาของคุณ (เช่น ลำดับชื่อ ฝ่ายผู้ใหญ่ที่เป็นเจ้าภาพ) ก่อนส่งพิมพ์</p>
    </div>
  );
}
