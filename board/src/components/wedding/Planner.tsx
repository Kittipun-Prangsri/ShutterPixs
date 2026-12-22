'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { CalendarHeart, Cloud, Plus, Printer, RotateCcw, Trash2 } from 'lucide-react';
import { loadWeddingPlan, saveWeddingPlan } from '@/app/wedding-actions';
import { BUDGET_CATS, CHECKLIST, EMPTY_PLAN, addDays, daysBetween, isEmptyPlan, mergePlans, parsePlan, planKey, shortDate, thaiDate, type Plan } from '@/lib/wedding';

const KEY = 'shutterpixs-wedding-plan-v1';
const OWNER = KEY + '-owner'; // which account the local copy belongs to (prevents leaking a plan across accounts on a shared browser)
const DIRTY = KEY + '-dirty'; // local edits not yet confirmed saved on the server
type Status = 'anon' | 'loading' | 'synced' | 'saving' | 'error' | 'choose';
type Choice = { server: Plan; local: Plan; version: number; conflict: boolean };
const todayLocal = () => new Date().toLocaleDateString('en-CA');
const digits = (v: string) => v.replace(/\D/g, '').slice(0, 10);
const baht = (n: number) => `฿${n.toLocaleString('th-TH')}`;
const n = (s: string) => Number(s || 0);

const groupOf = (offset: number) =>
  offset >= 270 ? '9–12 เดือนก่อนงาน' : offset >= 150 ? '5–8 เดือนก่อนงาน' : offset >= 60 ? '2–4 เดือนก่อนงาน' : offset >= 14 ? '2–8 สัปดาห์ก่อนงาน' : 'สัปดาห์สุดท้าย';
const relText = (o: number) => (o === 0 ? 'วันงาน' : o >= 30 ? `ก่อนงาน ~${Math.round(o / 30)} เดือน` : o >= 7 ? `ก่อนงาน ~${Math.round(o / 7)} สัปดาห์` : `ก่อนงาน ${o} วัน`);

export function Planner({ userId }: { userId: string | null }) {
  const [plan, setPlan] = useState<Plan>(EMPTY_PLAN);
  const [loaded, setLoaded] = useState(false);
  const [today, setToday] = useState('');
  const [newText, setNewText] = useState(''); const [newDue, setNewDue] = useState('');
  const [status, setStatus] = useState<Status>(userId ? 'loading' : 'anon');
  const [choice, setChoice] = useState<Choice | null>(null);

  const planRef = useRef(plan); planRef.current = plan;
  const ver = useRef(0);               // last server version we know of
  const lastKey = useRef('');          // key of the plan the server is known to hold
  const ready = useRef(false);         // autosave allowed (initial reconciliation finished, no pending choice)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const chain = useRef<Promise<void>>(Promise.resolve()); // saves run one at a time
  const started = useRef(false);

  const save = () => {
    chain.current = chain.current.then(async () => {
      if (!ready.current) return;
      const sent = planRef.current; const sentKey = planKey(sent);
      if (sentKey === lastKey.current) { localStorage.removeItem(DIRTY); setStatus('synced'); return; }
      setStatus('saving');
      try {
        const r = await saveWeddingPlan(sent, ver.current);
        if (r.status === 'ok') {
          ver.current = r.version; lastKey.current = sentKey;
          if (planKey(planRef.current) === sentKey) { localStorage.removeItem(DIRTY); setStatus('synced'); }
        } else if (r.status === 'conflict') {
          ready.current = false; setChoice({ server: r.plan, local: sent, version: r.version, conflict: true }); setStatus('choose');
        } else setStatus('error');
      } catch { setStatus('error'); }
    });
  };

  // Initial load + reconciliation between this device's copy and the account's copy.
  useEffect(() => {
    if (started.current) return; started.current = true;
    setToday(todayLocal());
    const owner = localStorage.getItem(OWNER);
    let local = parsePlan(localStorage.getItem(KEY));
    if (!userId) {
      if (owner) { localStorage.removeItem(KEY); localStorage.removeItem(OWNER); localStorage.removeItem(DIRTY); local = EMPTY_PLAN; } // someone logged out: drop their copy
      setPlan(local); setLoaded(true); return;
    }
    if (owner && owner !== userId) { localStorage.removeItem(DIRTY); local = EMPTY_PLAN; }       // another account's copy: never adopt it
    const sameOwner = owner === userId; const dirty = localStorage.getItem(DIRTY) === '1';
    localStorage.setItem(OWNER, userId);
    setPlan(local); setLoaded(true);
    (async () => {
      try {
        const r = await loadWeddingPlan();
        if (r.status !== 'ok') { setStatus('error'); return; }
        ver.current = r.version;
        if (!r.plan) { // nothing on the server yet: upload what this device has
          lastKey.current = planKey(EMPTY_PLAN); ready.current = true;
          if (!isEmptyPlan(local)) save(); else setStatus('synced');
          return;
        }
        const sk = planKey(r.plan);
        if (isEmptyPlan(local) || planKey(local) === sk || (sameOwner && !dirty)) {
          lastKey.current = sk; setPlan(r.plan); localStorage.removeItem(DIRTY); ready.current = true; setStatus('synced');
        } else { setChoice({ server: r.plan, local, version: r.version, conflict: false }); setStatus('choose'); }
      } catch { setStatus('error'); }
    })();
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Local cache + debounced autosave.
  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(KEY, JSON.stringify(plan));
    window.dispatchEvent(new CustomEvent('wedding-plan-date', { detail: plan.date }));
    if (!userId || !ready.current || planKey(plan) === lastKey.current) return;
    localStorage.setItem(DIRTY, '1'); setStatus('saving');
    clearTimeout(timer.current); timer.current = setTimeout(save, 800);
  }, [plan, loaded]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearTimeout(timer.current), []);

  const resolve = (pick: 'server' | 'local' | 'merge') => {
    if (!choice) return;
    ver.current = choice.version; lastKey.current = planKey(choice.server);
    const next = pick === 'server' ? choice.server : pick === 'merge' ? mergePlans(choice.server, choice.local) : planRef.current;
    ready.current = true; setChoice(null); setStatus('saving');
    if (pick === 'server') localStorage.removeItem(DIRTY);
    if (planKey(next) !== planKey(planRef.current)) setPlan(next); else save();
    if (pick === 'server') setStatus('synced');
  };

  const upd = (f: (p: Plan) => Plan) => setPlan((p) => f(p));
  const daysLeft = plan.date && today ? daysBetween(today, plan.date) : null;

  const groups = useMemo(() => {
    const m = new Map<string, typeof CHECKLIST>();
    for (const t of CHECKLIST) { const g = groupOf(t.offset); m.set(g, [...(m.get(g) ?? []), t]); }
    return [...m.entries()];
  }, []);

  const totalTasks = CHECKLIST.length + plan.custom.length;
  const doneTasks = CHECKLIST.filter((t) => plan.done[t.id]).length + plan.custom.filter((c) => c.done).length;
  const pct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const planned = BUDGET_CATS.reduce((s, [k]) => s + n(plan.budget[k]?.planned ?? ''), 0);
  const actual = BUDGET_CATS.reduce((s, [k]) => s + n(plan.budget[k]?.actual ?? ''), 0);
  const total = n(plan.budgetTotal);
  const usedPct = total ? Math.min(100, Math.round((actual / total) * 100)) : 0;

  if (!loaded) return <div className="card h-64 animate-pulse" aria-busy="true" />;

  const banner = (
    <div className="no-print" role="status" aria-live="polite">
      {status === 'anon' && <p className="flex flex-wrap items-center gap-x-2 rounded-xl border border-line bg-surface2 px-4 py-3 text-sm"><Cloud className="size-4 text-muted" />แผนนี้เก็บในเบราว์เซอร์นี้เท่านั้น <Link href="/login?next=/wedding" className="font-semibold text-brand underline">เข้าสู่ระบบ</Link> หรือ <Link href="/register?next=/wedding" className="font-semibold text-brand underline">สมัครสมาชิก</Link> เพื่อซิงก์แผนไว้ในบัญชี ดูได้จากทุกเครื่อง</p>}
      {status === 'loading' && <p className="px-1 text-sm text-muted">กำลังโหลดแผนจากบัญชี…</p>}
      {status === 'saving' && <p className="px-1 text-sm text-muted"><Cloud className="mr-1 inline size-4" />กำลังบันทึก…</p>}
      {status === 'synced' && <p className="px-1 text-sm text-muted"><Cloud className="mr-1 inline size-4 text-brand" />ซิงก์กับบัญชีแล้ว</p>}
      {status === 'error' && <p className="flex flex-wrap items-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm">บันทึกเข้าบัญชีไม่สำเร็จ (ข้อมูลยังอยู่ในเครื่องนี้) <button type="button" className="btn btn-ghost !py-1 text-sm" onClick={() => { if (!ready.current) { location.reload(); return; } setStatus('saving'); save(); }}>ลองอีกครั้ง</button></p>}
      {status === 'choose' && choice && (
        <div className="space-y-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-4 text-sm">
          <p className="font-semibold">{choice.conflict ? 'แผนในบัญชีถูกแก้จากอีกเครื่อง' : 'พบแผนในบัญชีที่ต่างจากแผนในเครื่องนี้'} — เลือกว่าจะใช้อันไหน (จะยังไม่บันทึกทับจนกว่าคุณจะเลือก)</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary !py-2 text-sm" onClick={() => resolve('merge')}>รวมสองแผน (แนะนำ)</button>
            <button type="button" className="btn btn-ghost !py-2 text-sm" onClick={() => resolve('server')}>ใช้แผนในบัญชี</button>
            <button type="button" className="btn btn-ghost !py-2 text-sm" onClick={() => resolve('local')}>ใช้แผนในเครื่องนี้ (ทับบัญชี)</button>
          </div>
        </div>
      )}
    </div>
  );

  const dueBadge = (offset: number, done: boolean) => {
    if (!plan.date) return <span className="text-xs text-muted">{relText(offset)}</span>;
    const due = addDays(plan.date, -offset);
    const late = !done && today && due < today;
    const soon = !done && today && !late && daysBetween(today, due) <= 14;
    return <span className={`whitespace-nowrap text-xs ${late ? 'font-semibold text-red-500' : soon ? 'font-semibold text-amber-600' : 'text-muted'}`}>{late ? 'เลยกำหนด · ' : soon ? 'ใกล้ถึง · ' : ''}{shortDate(due)}</span>;
  };

  return (
    <div className="space-y-8" id="planner">
      {banner}
      {/* date + progress */}
      <section className="card p-6 sm:p-8">
        <div className="flex flex-wrap items-end gap-6">
          <label className="block space-y-1.5"><span className="text-sm font-medium text-muted">วันจัดงานแต่ง</span>
            <input type="date" min={today} value={plan.date} onChange={(e) => upd((p) => ({ ...p, date: e.target.value }))} className="input" aria-label="วันจัดงานแต่ง" /></label>
          <div aria-live="polite" className="text-lg font-bold">
            {daysLeft === null ? <span className="text-muted">เลือกวันงานเพื่อสร้างไทม์ไลน์อัตโนมัติ</span>
              : daysLeft > 0 ? <><CalendarHeart className="mr-2 inline size-5 text-brand" />อีก {daysLeft.toLocaleString('th-TH')} วัน <span className="text-sm font-normal text-muted">(~{Math.ceil(daysLeft / 7)} สัปดาห์ · {thaiDate(plan.date, true)})</span></>
              : daysLeft === 0 ? '🎉 วันนี้คือวันงาน!' : <span className="text-muted">วันงานผ่านไปแล้ว — ขอให้มีความสุขครับ</span>}
          </div>
          <div className="no-print ml-auto flex gap-2">
            <button type="button" className="btn btn-ghost !py-2 text-sm" onClick={() => window.print()}><Printer className="size-4" />พิมพ์ / PDF</button>
            <button type="button" className="btn btn-ghost !py-2 text-sm" onClick={() => { if (confirm(userId ? 'ล้างแผนทั้งหมด? (จะล้างในบัญชีและทุกเครื่องด้วย)' : 'ล้างแผนทั้งหมดในเครื่องนี้?')) setPlan(EMPTY_PLAN); }}><RotateCcw className="size-4" />ล้าง</button>
          </div>
        </div>
        {plan.date && daysLeft !== null && daysLeft < 60 && daysLeft >= 0 && (
          <p className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">เหลือเวลาไม่ถึง 2 เดือน — งานที่ขึ้น “เลยกำหนด” ให้เร่งจัดลำดับ โดยเฉพาะสถานที่ ช่างภาพ และการ์ดเชิญ (เช็ก <Link href="/booking/calendar" className="text-brand underline">คิวว่างช่างภาพ</Link> ก่อน)</p>
        )}
        <div className="mt-5" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="ความคืบหน้าแผนงาน">
          <div className="mb-1 flex justify-between text-sm"><span className="text-muted">ความคืบหน้า</span><span className="font-semibold">{doneTasks}/{totalTasks} งาน · {pct}%</span></div>
          <div className="h-2.5 overflow-hidden rounded-full bg-surface2"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${pct}%` }} /></div>
        </div>
      </section>

      {/* checklist */}
      <section aria-labelledby="chk" className="space-y-4">
        <h2 id="chk" className="text-2xl font-extrabold text-brand">เช็กลิสต์งานแต่ง</h2>
        {groups.map(([g, tasks]) => (
          <div key={g} className="card p-5">
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">{g}</h3>
            <ul className="divide-y divide-line">
              {tasks.map((t) => (
                <li key={t.id} className="flex items-start gap-3 py-2.5">
                  <input id={`t-${t.id}`} type="checkbox" checked={!!plan.done[t.id]} onChange={(e) => upd((p) => ({ ...p, done: { ...p.done, [t.id]: e.target.checked } }))} className="mt-1 size-4 accent-[var(--brand)]" />
                  <label htmlFor={`t-${t.id}`} className={`min-w-0 flex-1 ${plan.done[t.id] ? 'text-muted line-through' : ''}`}>{t.text}
                    {t.href && <Link href={t.href} className="no-print ml-2 text-sm text-brand underline">{t.hrefLabel}</Link>}</label>
                  {dueBadge(t.offset, !!plan.done[t.id])}
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="card p-5">
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">งานของฉัน</h3>
          <ul className="divide-y divide-line">
            {plan.custom.map((c) => (
              <li key={c.id} className="flex items-start gap-3 py-2.5">
                <input id={`c-${c.id}`} type="checkbox" checked={c.done} onChange={(e) => upd((p) => ({ ...p, custom: p.custom.map((x) => (x.id === c.id ? { ...x, done: e.target.checked } : x)) }))} className="mt-1 size-4 accent-[var(--brand)]" />
                <label htmlFor={`c-${c.id}`} className={`min-w-0 flex-1 ${c.done ? 'text-muted line-through' : ''}`}>{c.text}</label>
                {c.due && <span className="whitespace-nowrap text-xs text-muted">{shortDate(c.due)}</span>}
                <button type="button" aria-label={`ลบ ${c.text}`} className="no-print text-muted hover:text-red-500" onClick={() => upd((p) => ({ ...p, custom: p.custom.filter((x) => x.id !== c.id) }))}><Trash2 className="size-4" /></button>
              </li>
            ))}
          </ul>
          <form className="no-print mt-3 flex flex-wrap gap-2" onSubmit={(e) => {
            e.preventDefault(); const text = newText.trim(); if (!text || plan.custom.length >= 100) return;
            upd((p) => ({ ...p, custom: [...p.custom, { id: crypto.randomUUID(), text: text.slice(0, 200), due: newDue, done: false }] })); setNewText(''); setNewDue('');
          }}>
            <input value={newText} onChange={(e) => setNewText(e.target.value)} maxLength={200} placeholder="เพิ่มงานของคุณ…" aria-label="งานใหม่" className="input !w-auto min-w-0 flex-1 !py-2" />
            <input type="date" value={newDue} onChange={(e) => setNewDue(e.target.value)} aria-label="กำหนดเสร็จ" className="input !w-auto !py-2" />
            <button className="btn btn-primary !py-2 text-sm"><Plus className="size-4" />เพิ่ม</button>
          </form>
        </div>
      </section>

      {/* budget */}
      <section aria-labelledby="bud" className="space-y-4">
        <h2 id="bud" className="text-2xl font-extrabold text-brand">งบประมาณ</h2>
        <div className="card p-5 sm:p-6">
          <label className="mb-5 block max-w-xs space-y-1.5"><span className="text-sm font-medium text-muted">งบรวมที่ตั้งไว้ (บาท)</span>
            <input inputMode="numeric" value={plan.budgetTotal} onChange={(e) => upd((p) => ({ ...p, budgetTotal: digits(e.target.value) }))} className="input" /></label>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead className="text-muted"><tr><th className="py-2 font-medium">หมวด</th><th className="py-2 font-medium">ประมาณการ</th><th className="py-2 font-medium">จ่ายจริง</th></tr></thead>
              <tbody>
                {BUDGET_CATS.map(([k, label]) => (
                  <tr key={k} className="border-t border-line">
                    <th scope="row" className="py-2 pr-3 font-medium">{label}</th>
                    {(['planned', 'actual'] as const).map((f) => (
                      <td key={f} className="py-1.5 pr-3"><input inputMode="numeric" aria-label={`${label} ${f === 'planned' ? 'ประมาณการ' : 'จ่ายจริง'}`} value={plan.budget[k]?.[f] ?? ''} onChange={(e) => upd((p) => ({ ...p, budget: { ...p.budget, [k]: { planned: p.budget[k]?.planned ?? '', actual: p.budget[k]?.actual ?? '', [f]: digits(e.target.value) } } }))} className="input !py-1.5" /></td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot><tr className="border-t-2 border-line font-bold"><td className="py-2">รวม</td><td className="py-2" data-testid="sum-planned">{baht(planned)}</td><td className="py-2" data-testid="sum-actual">{baht(actual)}</td></tr></tfoot>
            </table>
          </div>
          {total > 0 && (
            <div className="mt-5 space-y-2" aria-live="polite">
              <div className="h-2.5 overflow-hidden rounded-full bg-surface2"><div className={`h-full rounded-full ${actual > total ? 'bg-red-500' : 'bg-brand'}`} style={{ width: `${usedPct}%` }} /></div>
              <p className="text-sm" data-testid="budget-remaining">{actual > total ? <span className="font-semibold text-red-500">เกินงบ {baht(actual - total)}</span> : <>เหลือจากงบ <b>{baht(total - actual)}</b> (ใช้ไปแล้ว {usedPct}%)</>}
                {planned > total && <span className="ml-2 text-amber-600">· ประมาณการรวมเกินงบ {baht(planned - total)}</span>}</p>
            </div>
          )}
        </div>
      </section>
      <p className="no-print text-center text-xs text-muted">{userId ? 'แผนของคุณซิงก์ไว้ในบัญชี เห็นได้เฉพาะคุณเท่านั้น และมีสำเนาในเบราว์เซอร์ไว้ใช้ตอนไม่มีเน็ต' : 'ข้อมูลแผนและงบเก็บไว้ในเบราว์เซอร์ของคุณเท่านั้น ไม่ถูกส่งไปที่เซิร์ฟเวอร์ (ล้างข้อมูลเบราว์เซอร์แล้วจะหาย)'}</p>
    </div>
  );
}
