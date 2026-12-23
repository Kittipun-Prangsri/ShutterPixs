import { get, isPublicKey } from '@/lib/storage';

export async function GET(_: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join('/');
  if (!isPublicKey(key)) return new Response('Not found', { status: 404 });
  try {
    const data = await get(key);
    return new Response(new Uint8Array(data), { headers: {
      'Content-Type': 'image/webp', 'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=31536000, immutable', // keys are random UUIDs, never reused
    } });
  } catch { return new Response('Not found', { status: 404 }); }
}
