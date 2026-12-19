import "server-only";

import { site } from "./site";
import type { Subscription } from "./watch";
import type { PushKeys } from "./watch-book";

/** Browsers name the address their messages go to, so only the browser makers' own services are written to. */
const SERVICES =
  /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*(push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com))$/;

export function isPushService(endpoint: string): boolean {
  try {
    const { protocol, hostname } = new URL(endpoint);
    if (process.env.NODE_ENV === "development" && hostname === "127.0.0.1") return true;
    return protocol === "https:" && SERVICES.test(hostname);
  } catch {
    return false;
  }
}

const text = new TextEncoder();
const DAY_SECONDS = 24 * 3600;

const fromBase64url = (value: string) =>
  Uint8Array.from(atob(value.replaceAll("-", "+").replaceAll("_", "/")), (letter) => letter.charCodeAt(0));
const toBase64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");

function join(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const whole = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    whole.set(part, at);
    at += part.length;
  }
  return whole;
}

async function hkdf(salt: Uint8Array<ArrayBuffer>, secret: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, bytes: number) {
  const key = await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, bytes * 8));
}

/** Only the browser can open it (RFC 8291). The service that carries it cannot. */
async function seal(message: string, to: Subscription): Promise<Uint8Array<ArrayBuffer>> {
  const theirs = fromBase64url(to.p256dh);
  const pair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const ours = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const their = await crypto.subtle.importKey("raw", theirs, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: their }, pair.privateKey, 256));
  const base = await hkdf(fromBase64url(to.auth), secret, join(text.encode("WebPush: info\0"), theirs, ours), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await hkdf(salt, base, join(text.encode("Content-Encoding: aes128gcm\0")), 16);
  const iv = await hkdf(salt, base, join(text.encode("Content-Encoding: nonce\0")), 12);
  const aes = await crypto.subtle.importKey("raw", key, "AES-GCM", false, ["encrypt"]);
  const closed = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aes, join(text.encode(message), new Uint8Array([2])));
  return join(salt, new Uint8Array([0, 0, 16, 0, ours.length]), ours, new Uint8Array(closed));
}

/** Says which site is writing, as the services ask (RFC 8292). */
async function introduce(endpoint: string, keys: PushKeys): Promise<string> {
  const part = (value: object) => toBase64url(text.encode(JSON.stringify(value)));
  const claims = { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + DAY_SECONDS / 2, sub: site.url };
  const said = `${part({ typ: "JWT", alg: "ES256" })}.${part(claims)}`;
  const key = await crypto.subtle.importKey("jwk", keys.privateKey, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, text.encode(said));
  return `vapid t=${said}.${toBase64url(new Uint8Array(signature))}, k=${keys.publicKey}`;
}

/** "gone" means the browser stopped taking messages, and its address can be forgotten. */
export async function push(
  to: Subscription,
  message: { title: string; body: string; tag?: string },
  keys: PushKeys,
): Promise<"sent" | "gone" | "failed"> {
  if (!isPushService(to.endpoint)) return "gone";
  try {
    const response = await fetch(to.endpoint, {
      method: "POST",
      headers: {
        authorization: await introduce(to.endpoint, keys),
        "content-encoding": "aes128gcm",
        "content-type": "application/octet-stream",
        ttl: String(DAY_SECONDS / 2),
        urgency: "normal",
      },
      body: await seal(JSON.stringify(message), to),
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) return "sent";
    console.error("message not taken", new URL(to.endpoint).host, response.status);
    return response.status === 404 || response.status === 410 ? "gone" : "failed";
  } catch (error) {
    console.error("message not sent", (error as Error).message);
    return "failed";
  }
}
