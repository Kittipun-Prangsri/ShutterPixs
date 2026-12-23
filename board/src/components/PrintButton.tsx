'use client';
import { useEffect, useState } from 'react';

/** window.print() is unreliable on phones (and does nothing in in-app browsers such as LINE/Facebook), so also offer share / copy-link and say what to do. */
export function PrintButton() {
  const [mobile, setMobile] = useState(false), [inApp, setInApp] = useState(false), [canShare, setCanShare] = useState(false), [msg, setMsg] = useState('');
  useEffect(() => {
    const ua = navigator.userAgent;
    setMobile(/Android|iPhone|iPad|iPod/i.test(ua) || navigator.maxTouchPoints > 1);
    setInApp(/Line\/|FBAN|FBAV|Instagram|MicroMessenger|TikTok/i.test(ua));
    setCanShare(typeof navigator.share === 'function');
  }, []);
  const copy = async () => {
    try { await navigator.clipboard.writeText(location.href); setMsg('คัดลอกลิงก์แล้ว นำไปเปิดใน Safari หรือ Chrome ได้'); }
    catch { setMsg('คัดลอกไม่สำเร็จ กรุณากดค้างที่แถบที่อยู่เพื่อคัดลอก'); }
  };
  const print = () => { setMsg(mobile ? 'ถ้าไม่มีหน้าต่างพิมพ์ขึ้น ให้ดูวิธีด้านล่าง' : ''); window.print(); };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={print} className="btn btn-primary">พิมพ์ / บันทึกเป็น PDF</button>
        {mobile && <button type="button" onClick={copy} className="btn btn-ghost">คัดลอกลิงก์</button>}
        {mobile && canShare && <button type="button" onClick={() => navigator.share({ title: document.title, url: location.href }).catch(() => {})} className="btn btn-ghost">แชร์</button>}
      </div>
      {mobile && (
        <div role="note" className="max-w-md rounded-xl bg-surface2 p-3 text-xs text-muted">
          {inApp && <p className="mb-1 font-semibold text-warn">ตอนนี้เปิดอยู่ในเบราว์เซอร์ของแอป ซึ่งมักสั่งพิมพ์ไม่ได้ ให้กด &quot;คัดลอกลิงก์&quot; แล้วเปิดใน Safari หรือ Chrome</p>}
          <p><b>บันทึกเป็น PDF บนมือถือ:</b> iPhone (Safari) แตะปุ่มแชร์ → &quot;พิมพ์&quot; แล้วใช้สองนิ้วขยายหน้าตัวอย่าง หรือแตะ &quot;บันทึกลงไฟล์&quot; · Android (Chrome) เมนู ⋮ → แชร์ → &quot;พิมพ์&quot; → เลือก &quot;บันทึกเป็น PDF&quot;</p>
        </div>
      )}
      {msg && <p role="status" className="text-xs text-muted">{msg}</p>}
    </div>
  );
}
