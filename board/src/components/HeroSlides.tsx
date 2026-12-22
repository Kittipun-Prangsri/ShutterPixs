'use client';
import { useEffect, useRef, useState } from 'react';

/** Crossfading cover. Auto-advances every 6s; pauses on hover/focus; no auto-advance for prefers-reduced-motion. */
export function HeroSlides({ slides }: { slides: { src: string; alt: string }[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches); }, []);
  // Pause while the pointer or keyboard focus is anywhere on the cover (the title/buttons overlay sits above the slides).
  useEffect(() => {
    const host = box.current?.parentElement; if (!host) return;
    const on = () => setPaused(true), off = () => setPaused(false);
    host.addEventListener('mouseenter', on); host.addEventListener('mouseleave', off); host.addEventListener('focusin', on); host.addEventListener('focusout', off);
    return () => { host.removeEventListener('mouseenter', on); host.removeEventListener('mouseleave', off); host.removeEventListener('focusin', on); host.removeEventListener('focusout', off); };
  }, []);
  useEffect(() => {
    if (slides.length < 2 || paused || reduced) return;
    const t = setInterval(() => setI((x) => (x + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [slides.length, paused, reduced]);
  return (
    <div ref={box} className="absolute inset-0">
      {slides.map((s, n) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={s.src} src={s.src} referrerPolicy="no-referrer" alt={n === i ? s.alt : ''} aria-hidden={n !== i} loading={n === 0 ? 'eager' : 'lazy'} fetchPriority={n === 0 ? 'high' : 'auto'}
          className={`absolute inset-0 size-full object-cover object-[50%_30%] transition-opacity duration-1000 ${n === i ? 'opacity-100' : 'opacity-0'}`} />
      ))}
      {slides.length > 1 && (
        <div className="absolute right-4 top-4 z-10 flex gap-1.5 sm:right-6 sm:top-6" role="group" aria-label="เลือกรูปปก">
          {slides.map((_, n) => (
            <button key={n} type="button" aria-label={`รูปที่ ${n + 1}`} aria-current={n === i} onClick={() => setI(n)}
              className={`h-1.5 rounded-full transition-all ${n === i ? 'w-6 bg-white' : 'w-2.5 bg-white/50 hover:bg-white/80'}`} />
          ))}
        </div>
      )}
    </div>
  );
}
