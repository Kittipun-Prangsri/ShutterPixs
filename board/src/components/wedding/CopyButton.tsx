'use client';
import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
export function CopyButton({ text, label = 'คัดลอก' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="btn btn-ghost !py-1.5 text-sm" onClick={async () => {
      try { await navigator.clipboard.writeText(text); } catch {
        const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
      }
      setDone(true); setTimeout(() => setDone(false), 1800);
    }}>{done ? <Check className="size-4 text-emerald-500" /> : <Copy className="size-4" />}{done ? 'คัดลอกแล้ว' : label}</button>
  );
}
