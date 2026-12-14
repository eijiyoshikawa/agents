// セッションの署名・検証（HMAC-SHA256 / Web Crypto）。proxy とサーバーの両方で使う
import { ABSOLUTE_TIMEOUT_SECONDS, sessionSecret } from "./config";
import { isRole, type Role } from "./rbac";

export type Session = {
  email: string;
  name: string;
  role: Role;
  /** 管理者がデモで「別の役割の見え方」に切り替えているとき */
  viewAs?: Role;
  iat: number;
  exp: number;
};

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s: string): Uint8Array {
  const pad = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(pad);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function hmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", enc.encode(sessionSecret()), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

export function newSession(user: { email: string; name: string; role: Role }, now = Date.now()): Session {
  const iat = Math.floor(now / 1000);
  return { ...user, iat, exp: iat + ABSOLUTE_TIMEOUT_SECONDS };
}

export async function signSession(session: Session): Promise<string> {
  const body = b64url(enc.encode(JSON.stringify(session)));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(), enc.encode(body));
  return `${body}.${b64url(new Uint8Array(sig))}`;
}

export async function verifySession(token: string | undefined, now = Date.now()): Promise<Session | null> {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify(
      "HMAC",
      await hmacKey(),
      fromB64url(sig) as BufferSource,
      enc.encode(body),
    );
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64url(body))) as Session;
    if (!data.email || !isRole(data.role) || typeof data.exp !== "number") return null;
    if (data.exp * 1000 <= now) return null;
    if (data.viewAs && !isRole(data.viewAs)) return null;
    return data;
  } catch {
    return null;
  }
}

/** 画面の表示や権限の判定に使う役割（管理者が切り替えているときはその役割） */
export function effectiveRole(s: Session): Role {
  return s.role === "admin" && s.viewAs ? s.viewAs : s.role;
}
