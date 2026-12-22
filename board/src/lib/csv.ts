/** Escape one CSV cell. Cells that start with = + - @ tab or CR are prefixed with ' so spreadsheets never run them as formulas. */
export function csvCell(v: string | number): string {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export const csvRow = (cells: (string | number)[]) => cells.map(csvCell).join(',');
