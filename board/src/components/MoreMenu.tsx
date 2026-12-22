'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown } from 'lucide-react';

/** Desktop "เพิ่มเติม" dropdown for secondary nav links (keeps the top bar uncluttered). */
export function MoreMenu({ links }: { links: { href: string; label: string }[] }) {
  const ref = useRef<HTMLDetailsElement>(null); const path = usePathname();
  useEffect(() => { if (ref.current) ref.current.open = false; }, [path]);
  useEffect(() => {
    const close = (e: Event) => { const d = ref.current; if (d?.open && !(e.target instanceof Node && d.contains(e.target))) d.open = false; };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && ref.current) ref.current.open = false; };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, []);
  return (
    <details ref={ref} className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 hover:bg-surface2 hover:text-ink [&::-webkit-details-marker]:hidden">เพิ่มเติม<ChevronDown className="size-4" /></summary>
      <ul className="card absolute left-0 top-full z-50 mt-2 w-48 !rounded-2xl p-2 shadow-xl">
        {links.map((l) => <li key={l.href}><Link href={l.href} className="block rounded-xl px-3 py-2 font-medium text-ink hover:bg-surface2">{l.label}</Link></li>)}
      </ul>
    </details>
  );
}
