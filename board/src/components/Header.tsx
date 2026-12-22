import Link from 'next/link';
import { Bell, Camera, MessageSquarePlus, Search } from 'lucide-react';
import { unreadCount } from '@/lib/notify';
import { currentUser } from '@/lib/auth';
import { logout } from '@/app/actions';
import { Avatar } from './Avatar';
import { ThemeToggle } from './ThemeToggle';
import { MobileNav } from './MobileNav';

export async function Header() {
  const me = await currentUser();
  const unread = me ? await unreadCount(me.id) : 0;
  const links = [
    { href: '/', label: 'บอร์ด' }, { href: '/gallery', label: 'แกลเลอรี' }, { href: '/wedding', label: 'งานแต่ง' },
    { href: '/booking', label: 'จองช่างภาพ' }, { href: '/booking/calendar', label: 'คิวว่าง' }, { href: '/organizers', label: 'ออแกไนซ์' },
    ...(me?.role === 'admin' ? [{ href: '/admin', label: 'แอดมิน' }] : []),
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-3 sm:gap-3 sm:px-4">
        <MobileNav links={links} logout={me ? logout : undefined} />
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-full border border-brand/40 text-brand"><Camera className="size-[18px]" /></span>
          <span className="font-serif-brand hidden text-xl font-semibold text-brand min-[440px]:inline">ShutterPixs</span>
        </Link>
        <nav className="ml-4 hidden items-center gap-1 text-sm font-medium text-muted md:flex">
          <Link className="rounded-lg px-3 py-2 hover:bg-surface2 hover:text-ink" href="/">บอร์ด</Link>
          <Link className="rounded-lg px-3 py-2 hover:bg-surface2 hover:text-ink" href="/gallery">แกลเลอรี</Link>
          <Link className="rounded-lg px-3 py-2 hover:bg-surface2 hover:text-ink" href="/wedding">งานแต่ง</Link>
          <Link className="rounded-lg px-3 py-2 hover:bg-surface2 hover:text-ink" href="/booking">จองช่างภาพ</Link>
          <Link className="rounded-lg px-3 py-2 hover:bg-surface2 hover:text-ink" href="/booking/calendar">คิวว่าง</Link>
          <Link className="rounded-lg px-3 py-2 hover:bg-surface2 hover:text-ink" href="/organizers">ออแกไนซ์</Link>
          {me?.role === 'admin' && <Link className="rounded-lg px-3 py-2 hover:bg-surface2 hover:text-ink" href="/admin">แอดมิน</Link>}
        </nav>
        <form action="/search" className="ml-auto hidden flex-1 max-w-xs sm:block">
          <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input name="q" placeholder="ค้นหากระทู้…" className="input !pl-9 !py-2" aria-label="ค้นหา" /></div>
        </form>
        <div className="ml-auto flex items-center gap-2 sm:ml-0">
          <ThemeToggle />
          {me ? (
            <>
              <Link href="/notifications" aria-label={`การแจ้งเตือน${unread ? ` ${unread} รายการใหม่` : ''}`} className="btn btn-ghost relative !p-2.5"><Bell className="size-4" />{unread > 0 && <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-brand2 px-1 text-[10px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>}</Link>
              <Link href="/new" className="btn btn-primary !py-2"><MessageSquarePlus className="size-4" /><span className="hidden sm:inline">ตั้งกระทู้</span></Link>
              <Link href={`/u/${me.username}`} aria-label="โปรไฟล์"><Avatar name={me.displayName} username={me.username} /></Link>
              <form action={logout} className="hidden sm:block"><button className="btn btn-ghost !py-2 text-sm">ออก</button></form>
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost !px-3 !py-2 whitespace-nowrap">เข้าสู่ระบบ</Link>
              <Link href="/register" className="btn btn-primary !px-3 !py-2 whitespace-nowrap">สมัคร</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
