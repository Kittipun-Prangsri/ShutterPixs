/** Only same-site absolute paths are allowed as post-login redirect targets (blocks open redirects like //evil.com or /\\evil.com). */
export const safeNext = (v: unknown): string => (typeof v === 'string' && /^\/(?![/\\])[\w\-/?=&%.#]{0,200}$/.test(v) ? v : '/');
