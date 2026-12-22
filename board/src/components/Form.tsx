'use client';
import { useActionState, startTransition, type FormEvent, type ReactNode } from 'react';
import type { FormState } from '@/app/actions';
export function Form({ action, children, submit, className }: {
  action: (s: FormState, fd: FormData) => Promise<FormState>; children: ReactNode; submit: string; className?: string;
}) {
  const [state, run, pending] = useActionState(action, undefined);
  return (
    <form onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => run(fd)); }} className={className ?? 'space-y-4'}>
      {children}
      {state?.error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-500">{state.error}</p>}
      {state?.ok && <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-500">{state.ok}</p>}
      <button className="btn btn-primary" disabled={pending}>{pending ? 'กำลังส่ง…' : submit}</button>
    </form>
  );
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1.5"><span className="text-sm font-medium text-muted">{label}</span>{children}</label>;
}
