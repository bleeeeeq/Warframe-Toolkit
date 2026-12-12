'use strict';
// Export/import code: WFI1<z|u>.<base64url(deflate-raw JSON)>.<crc32 hex>
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32hex(u8) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
  return ((c ^ 0xFFFFFFFF) >>> 0).toString(16).padStart(8, '0');
}

function toB64Url(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64Url(str) {
  let b = str.replace(/-/g, '+').replace(/_/g, '/');
  while (b.length % 4) b += '=';
  const bin = atob(b);
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}

async function streamBytes(u8, transform) {
  const stream = new Blob([u8]).stream().pipeThrough(transform);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function encodeCode(payload) {
  const raw = new TextEncoder().encode(JSON.stringify(payload));
  let body = raw;
  let flag = 'u';
  if (typeof CompressionStream !== 'undefined') {
    body = await streamBytes(raw, new CompressionStream('deflate-raw'));
    flag = 'z';
  }
  return `WFI1${flag}.${toB64Url(body)}.${crc32hex(body)}`;
}

// Throws Error with a message key (the caller translates it)
export async function decodeCode(text) {
  const t = String(text).trim().replace(/\s+/g, '');
  const m = /^WFI1([zu])\.([A-Za-z0-9_-]+)\.([0-9a-f]{8})$/.exec(t);
  if (!m) throw new Error('code.invalid');
  let body;
  try { body = fromB64Url(m[2]); } catch (e) { throw new Error('code.corrupt'); }
  if (crc32hex(body) !== m[3]) throw new Error('code.checksum');
  let raw = body;
  if (m[1] === 'z') {
    if (typeof DecompressionStream === 'undefined') throw new Error('code.nodecompress');
    try { raw = await streamBytes(body, new DecompressionStream('deflate-raw')); } catch (e) { throw new Error('code.corrupt'); }
  }
  if (raw.length > 5 * 1024 * 1024) throw new Error('code.corrupt');
  try { return JSON.parse(new TextDecoder().decode(raw)); } catch (e) { throw new Error('code.corrupt'); }
}
