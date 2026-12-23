/** Thai PromptPay (EMVCo "Thai QR") payload builder. Pure functions; no I/O. */
const tlv = (id: string, v: string) => id + String(v.length).padStart(2, '0') + v;

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF), 4 upper-case hex digits. */
export function crc16(s: string) {
  let c = 0xffff;
  for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (let b = 0; b < 8; b++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; }
  return c.toString(16).toUpperCase().padStart(4, '0');
}

/** id = 10-digit mobile (0xxxxxxxxx), 13-digit national/tax id, or 15-digit e-wallet id. With `amount` the QR is a one-time dynamic code with the amount filled in. */
export function promptPayPayload(id: string, amount?: number) {
  const d = id.replace(/\D/g, '');
  let tag: string, val: string;
  if (d.length === 15) { tag = '03'; val = d; }
  else if (d.length === 13) { tag = '02'; val = d; }
  else if (d.length === 10 && d.startsWith('0')) { tag = '01'; val = ('0066' + d.slice(1)).padStart(13, '0'); }
  else throw new Error('invalid PromptPay id');
  const body = tlv('00', '01') + tlv('01', amount ? '12' : '11') + tlv('29', tlv('00', 'A000000677010111') + tlv(tag, val)) + tlv('53', '764')
    + (amount ? tlv('54', amount.toFixed(2)) : '') + tlv('58', 'TH') + '6304';
  return body + crc16(body);
}
