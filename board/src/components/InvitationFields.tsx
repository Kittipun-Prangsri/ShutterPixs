import { Field } from './Form';
import { THEMES } from '@/lib/invitations';
type V = { groom?: string; bride?: string; eventDate?: string; eventTime?: string; venue?: string; mapUrl?: string; message?: string; theme?: string };
export function InvitationFields({ v = {} }: { v?: V }) {
  return (<>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="เจ้าบ่าว"><input name="groom" required maxLength={60} defaultValue={v.groom} className="input" /></Field><Field label="เจ้าสาว"><input name="bride" required maxLength={60} defaultValue={v.bride} className="input" /></Field></div>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="วันที่จัดงาน"><input name="eventDate" type="date" required defaultValue={v.eventDate} className="input" /></Field><Field label="เวลา (ไม่บังคับ)"><input name="eventTime" type="time" defaultValue={v.eventTime} className="input" /></Field></div>
    <Field label="สถานที่"><input name="venue" required maxLength={160} defaultValue={v.venue} className="input" /></Field>
    <Field label="ลิงก์แผนที่ (Google Maps, ไม่บังคับ)"><input name="mapUrl" type="url" maxLength={500} defaultValue={v.mapUrl} className="input" /></Field>
    <Field label="ข้อความเพิ่มเติม (ไม่บังคับ)"><textarea name="message" maxLength={600} rows={3} defaultValue={v.message} className="input" /></Field>
    <Field label="ธีมสี"><select name="theme" defaultValue={v.theme ?? 'rose'} className="input">{THEMES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
  </>);
}
