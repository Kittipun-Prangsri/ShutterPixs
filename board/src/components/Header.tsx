import Link from 'next/link';
import { Bell, MessageSquarePlus, Search } from 'lucide-react';
import { unreadCount } from '@/lib/notify';
import { currentUser } from '@/lib/auth';
import { logout } from '@/app/actions';
import { Avatar } from './Avatar';
import { ThemeToggle } from './ThemeToggle';
import { MobileNav } from './MobileNav';
import { MoreMenu } from './MoreMenu';

export async function Header() {
  const me = await currentUser();
  const unread = me ? await unreadCount(me.id) : 0;
  const main = [{ href: '/', label: 'บอร์ด' }, { href: '/gallery', label: 'แกลเลอรี' }, { href: '/wedding', label: 'งานแต่ง' }, { href: '/pricing', label: 'เรทราคา' }, { href: '/booking', label: 'จองช่างภาพ' }];
  const more = [
    { href: '/booking/calendar', label: 'คิวว่าง' }, { href: '/organizers', label: 'ออแกไนซ์' }, { href: '/invitations', label: 'การ์ดเชิญออนไลน์' },
    ...(me ? [{ href: '/booking/mine', label: 'การจองของฉัน' }] : []),
    ...(me?.role === 'admin' ? [{ href: '/admin', label: 'แอดมิน' }] : []),
  ];
  const links = [...main, ...more];
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-3 sm:gap-3 sm:px-4">
        <MobileNav links={links} logout={me ? logout : undefined} />
        <Link href="/" aria-label="ShutterPixs หน้าแรก" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-mark.png" alt="" width={28} height={40} className="logo-ink h-10 w-auto" />
          <span className="font-serif-brand hidden text-xl font-semibold text-brand min-[440px]:inline">ShutterPixs</span>
        </Link>
        <nav className="ml-4 hidden items-center gap-1 text-sm font-medium text-muted xl:flex">
          {main.map((l) => <Link key={l.href} className="whitespace-nowrap rounded-lg px-3 py-2 hover:bg-surface2 hover:text-ink" href={l.href}>{l.label}</Link>)}
          <MoreMenu links={more} />
        </nav>
        <form action="/search" className="ml-auto hidden max-w-xs flex-1 xl:block">
          <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input name="q" placeholder="ค้นหากระทู้…" className="input !pl-9 !py-2" aria-label="ค้นหา" /></div>
        </form>
        <div className="ml-auto flex items-center gap-2 xl:ml-0">
          <ThemeToggle />
          {me ? (
            <>
              <Link href="/notifications" aria-label={`การแจ้งเตือน${unread ? ` ${unread} รายการใหม่` : ''}`} className="btn btn-ghost relative !p-2.5"><Bell className="size-4" />{unread > 0 && <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-brand2 px-1 text-[10px] font-bold text-on-brand">{unread > 9 ? '9+' : unread}</span>}</Link>
              <Link href="/new" className="btn btn-primary whitespace-nowrap !py-2"><MessageSquarePlus className="size-4" /><span className="hidden whitespace-nowrap sm:inline">ตั้งกระทู้</span></Link>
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
