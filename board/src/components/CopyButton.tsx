'use client';
import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="btn btn-ghost !px-3 !py-1.5 text-xs" aria-label={`คัดลอก${label}`}
      onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1800); } catch { /* clipboard blocked: the number is still visible */ } }}>
      {done ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}{done ? 'คัดลอกแล้ว' : 'คัดลอก'}
    </button>
  );
}
