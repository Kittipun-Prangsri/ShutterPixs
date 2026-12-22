import 'server-only';
import { mkdir, writeFile, readFile, unlink } from 'node:fs/promises';
import path from 'node:path';

/**
 * Storage abstraction. Only the local-disk driver exists today (UPLOAD_DIR, default .data/uploads).
 * To move to S3/R2, implement put/get/remove against the same keys — nothing else needs to change.
 */
const ROOT = path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || './.data/uploads');
const KEY_RE = /^[a-f0-9]{2}\/[a-f0-9-]{36}(-t)?\.webp$/; // keys we generate; also blocks path traversal

export function isValidKey(key: string) { return KEY_RE.test(key); }
const abs = (key: string) => { if (!isValidKey(key)) throw new Error('bad key'); return path.join(/*turbopackIgnore: true*/ ROOT, key); };

export async function put(key: string, data: Buffer) { const p = abs(key); await mkdir(path.dirname(p), { recursive: true }); await writeFile(p, data); }
export async function get(key: string) { return readFile(abs(key)); }
export async function remove(key: string) { if (!isValidKey(key)) return; await unlink(abs(key)).catch(() => {}); } // external (Google Photos) rows have empty keys
