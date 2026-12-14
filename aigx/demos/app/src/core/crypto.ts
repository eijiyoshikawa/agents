// 個人情報の列の暗号化（AES-256-GCM）。保存するときは暗号文、画面に出すときだけ平文に戻す
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const PREFIX = "enc:v1:";

function key(): Buffer {
  const v = process.env.AIGX_DATA_KEY;
  if (v) {
    const k = Buffer.from(v, "base64");
    if (k.length === 32) return k;
    throw new Error("AIGX_DATA_KEY は 32 バイトを base64 にした値にしてください");
  }
  if (process.env.NODE_ENV === "production") throw new Error("AIGX_DATA_KEY が未設定です");
  return createHash("sha256").update("aigx-dev-only-data-key").digest();
}

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return PREFIX + [iv, tag, ct].map((b) => b.toString("base64url")).join(".");
}

export function decrypt(stored: string): string {
  if (!stored.startsWith(PREFIX)) return stored;
  const [iv, tag, ct] = stored.slice(PREFIX.length).split(".").map((s) => Buffer.from(s, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
}

export function isEncrypted(v: string): boolean {
  return v.startsWith(PREFIX);
}
