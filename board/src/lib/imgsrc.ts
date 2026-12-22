/** Where to load an image from: our own disk (/media/…) or a hotlinked Google Photos URL (no file stored on our side). */
type Img = { key: string; thumbKey: string; externalUrl: string | null };
export const GP_IMG_RE = /^https:\/\/lh3\.googleusercontent\.com\/pw\/[A-Za-z0-9_-]{20,600}$/;
export const imgSrc = (i: Img, size: 'thumb' | 'full') =>
  i.externalUrl ? `${i.externalUrl}=w${size === 'thumb' ? 640 : 2000}` : `/media/${size === 'thumb' ? i.thumbKey : i.key}`;
