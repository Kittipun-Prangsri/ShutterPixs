const D = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
const P = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน'];
function readInt(n: number, higher = false): string {
  if (n === 0) return '';
  if (n >= 1_000_000) return readInt(Math.floor(n / 1_000_000)) + 'ล้าน' + readInt(n % 1_000_000, true);
  const s = String(n); let out = '';
  for (let i = 0; i < s.length; i++) {
    const d = Number(s[i]), p = s.length - i - 1;
    if (d === 0) continue;
    if (p === 1) out += d === 1 ? 'สิบ' : d === 2 ? 'ยี่สิบ' : D[d] + 'สิบ';
    else if (p === 0) out += d === 1 && (s.length > 1 || higher) ? 'เอ็ด' : D[d];
    else out += D[d] + P[p];
  }
  return out;
}
/** Amount in Thai words for invoices: 8900 → "แปดพันเก้าร้อยบาทถ้วน". */
export function bahtText(amount: number) {
  const baht = Math.floor(amount), satang = Math.round((amount - baht) * 100);
  if (!baht && !satang) return 'ศูนย์บาทถ้วน';
  return (baht ? readInt(baht) + 'บาท' : '') + (satang ? readInt(satang) + 'สตางค์' : 'ถ้วน');
}
