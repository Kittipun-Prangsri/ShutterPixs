'use client';
import { Moon, Sun } from 'lucide-react';
export function ThemeToggle() {
  return (
    <button aria-label="สลับธีมสว่าง/มืด" className="btn btn-ghost !p-2.5"
      onClick={() => { const d = document.documentElement.classList.toggle('dark'); localStorage.setItem('theme', d ? 'dark' : 'light'); }}>
      <Sun className="hidden size-4 dark:block" /><Moon className="size-4 dark:hidden" />
    </button>
  );
}
