/** Normalise a user search string: control characters (notably NUL, which Postgres rejects with an error) become spaces. */
export const cleanQ = (s: string | undefined, max = 100) => (s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

/** Stringify a form value with NUL bytes removed — Postgres text columns reject \u0000 with an error (a 500 otherwise). */
export const fstr = (v: unknown) => String(v ?? '').replace(/\u0000/g, '');
/** Object.fromEntries(FormData) with NUL bytes stripped from every string value (files untouched). */
export const formObj = (fd: FormData) => Object.fromEntries([...fd.entries()].map(([k, v]) => [k, typeof v === 'string' ? v.replace(/\u0000/g, '') : v]));

/** `%term%` LIKE pattern with the wildcard characters in the user's text escaped. */
export const likePattern = (q: string) => `%${q.replace(/[%_\\]/g, '\\$&')}%`;
