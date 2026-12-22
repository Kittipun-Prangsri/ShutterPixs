'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';

/** No-JS-friendly <details> dropdown; closes itself after navigation and on outside tap / Escape. */
export function MobileNav({ links, logout }: { links: { href: string; label: string }[]; logout?: () => Promise<void> }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const path = usePathname();
  useEffect(() => { if (ref.current) ref.current.open = false; }, [path]);
  useEffect(() => {
    const close = (e: Event) => { const d = ref.current; if (d?.open && !(e.target instanceof Node && d.contains(e.target))) d.open = false; };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && ref.current) ref.current.open = false; };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, []);
  return (
    <details ref={ref} className="relative xl:hidden">
      <summary aria-label="เมนู" className="btn btn-ghost !p-2.5 list-none [&::-webkit-details-marker]:hidden"><Menu className="size-5" /></summary>
      <nav aria-label="เมนูหลัก" className="card absolute left-0 top-full z-50 mt-2 w-56 !rounded-2xl p-2 shadow-xl">
        <form action="/search" className="p-1"><input name="q" placeholder="ค้นหากระทู้…" className="input !py-2" aria-label="ค้นหา" /></form>
        <ul>{links.map((l) => <li key={l.href}><Link href={l.href} className="block rounded-xl px-3 py-2.5 font-medium hover:bg-surface2">{l.label}</Link></li>)}</ul>
        {logout && <form action={logout} className="mt-1 border-t border-line pt-1"><button className="w-full rounded-xl px-3 py-2.5 text-left font-medium text-muted hover:bg-surface2">ออกจากระบบ</button></form>}
      </nav>
    </details>
  );
}
