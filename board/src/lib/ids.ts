/** Parse a numeric id from a URL segment. Returns null unless it is a positive integer that fits a Postgres `integer`
 *  (otherwise an out-of-range id such as 99999999999999999999 reaches the DB and becomes a 500 instead of a 404). */
export function toId(raw: string | undefined): number | null {
  if (!raw || !/^\d{1,10}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 1 && n <= 2147483647 ? n : null;
}
