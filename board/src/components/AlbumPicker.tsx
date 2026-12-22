import { Field } from './Form';
/** Choose an existing album of the signed-in user, or create a new one by typing a title. */
export function AlbumPicker({ mine, selected }: { mine: { id: number; title: string }[]; selected?: number }) {
  return (<>
    <Field label="อัลบั้ม"><select name="albumId" defaultValue={selected ? String(selected) : 'new'} className="input">
      <option value="new">＋ สร้างอัลบั้มใหม่</option>
      {mine.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
    </select></Field>
    <Field label="ชื่ออัลบั้มใหม่ (ใช้เมื่อเลือก “สร้างอัลบั้มใหม่”)"><input name="albumTitle" maxLength={80} placeholder="เช่น งานแต่งคุณเอ & คุณบี" className="input" /></Field>
  </>);
}
