'use client';
import { useEffect, useState } from 'react';
import { CopyButton } from './wedding/CopyButton';
export function ShareButtons({ path, title }: { path: string; title: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => setUrl(location.origin + path), [path]);
  if (!url) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input readOnly value={url} aria-label="ลิงก์การ์ด" className="input !w-auto min-w-0 flex-1 !py-2 text-sm" onFocus={(e) => e.currentTarget.select()} />
      <CopyButton text={url} label="คัดลอกลิงก์" />
      <a className="btn btn-primary !py-1.5 text-sm" target="_blank" rel="noopener noreferrer" href={`https://line.me/R/msg/text/?${encodeURIComponent(`${title}\n${url}`)}`}>ส่งทาง LINE</a>
    </div>
  );
}
