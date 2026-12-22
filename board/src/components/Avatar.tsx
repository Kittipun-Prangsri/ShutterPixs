import { hue } from '@/lib/format';
export function Avatar({ name, username, size = 36 }: { name: string; username: string; size?: number }) {
  const h = hue(username);
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white select-none"
      style={{ width: size, height: size, fontSize: size * 0.42, background: `linear-gradient(135deg, hsl(${h} 75% 55%), hsl(${(h + 50) % 360} 75% 50%))` }}>
      {[...name][0]?.toUpperCase()}
    </span>
  );
}
