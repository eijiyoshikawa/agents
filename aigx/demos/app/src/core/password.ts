// パスワードのハッシュ化・検証（scrypt）。Node ランタイム専用
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const N = 16384;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64, { N });
  return `scrypt$${N}$${salt.toString("base64")}$${hash.toString("base64")}`;
}

export function verifyPassword(password: string, stored: string | undefined): boolean {
  if (!password || !stored) return false;
  const [algo, nStr, saltB64, hashB64] = stored.split("$");
  const n = Number(nStr);
  if (algo !== "scrypt" || !saltB64 || !hashB64 || !Number.isInteger(n) || n <= 0) return false;
  try {
    const expected = Buffer.from(hashB64, "base64");
    const actual = scryptSync(password, Buffer.from(saltB64, "base64"), expected.length, { N: n });
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}
