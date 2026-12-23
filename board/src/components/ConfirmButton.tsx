'use client';
import type { ReactNode } from 'react';

/** A form button that asks for confirmation first (used for destructive admin actions). */
export function ConfirmForm({ action, message, children, className, fields }: { action: (fd: FormData) => Promise<void>; message: string; children: ReactNode; className?: string; fields?: Record<string, string> }) {
  return (
    <form action={action} onSubmit={(e) => { if (!confirm(message)) e.preventDefault(); }}>
      {fields && Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button className={className}>{children}</button>
    </form>
  );
}
