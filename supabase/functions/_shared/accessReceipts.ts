const encoder = new TextEncoder();
const encode = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const decode = (text: string) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function key(secret: string, purpose: string) {
  return crypto.subtle.importKey('raw', encoder.encode(`${purpose}:${secret}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
export async function issueReceipt(secret: string, purpose: string, claims: Record<string, unknown>, lifetimeMs: number) {
  const payload = encode(encoder.encode(JSON.stringify({ ...claims, expires: Date.now() + lifetimeMs })));
  const signature = await crypto.subtle.sign('HMAC', await key(secret, purpose), encoder.encode(payload));
  return `${payload}.${encode(new Uint8Array(signature))}`;
}
export async function verifyReceipt(secret: string, purpose: string, receipt: unknown): Promise<Record<string, unknown> | null> {
  try {
    if (typeof receipt !== 'string' || receipt.length > 2048) return null;
    const [payload, signature, extra] = receipt.split('.');
    if (!payload || !signature || extra) return null;
    if (!await crypto.subtle.verify('HMAC', await key(secret, purpose), decode(signature), encoder.encode(payload))) return null;
    const claims = JSON.parse(new TextDecoder().decode(decode(payload)));
    return typeof claims.expires === 'number' && claims.expires > Date.now() ? claims : null;
  } catch { return null; }
}