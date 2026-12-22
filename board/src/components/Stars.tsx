import { Star } from 'lucide-react';
export function Stars({ n, className = 'size-4' }: { n: number; className?: string }) {
  return (
    <span role="img" aria-label={`${n} จาก 5 ดาว`} className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} aria-hidden className={`${className} ${i <= Math.round(n) ? 'fill-amber-400 text-amber-400' : 'text-line'}`} />)}
    </span>
  );
}
