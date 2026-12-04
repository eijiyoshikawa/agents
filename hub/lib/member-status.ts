// ログイン中のメンバーが「いまも有効か」を middleware から確かめ直すための部品。
// middleware（Edge）は DB を読めないので、Node 側の /api/session/member-status に問い合わせる。
// 問い合わせも回答も AUTH_SECRET で署名し、30 秒で失効させる（回答は問い合わせの通し番号と対にする）。
// このファイルは Edge / Node の両方で動く（Web Crypto と fetch だけを使い、DB には触れない）。
import type { JWT } from "next-auth/jwt";
import { signJson, verifyJson } from "./hub-session";
import type { Member, MemberCheck } from "./members";
import { isRole } from "./roles";

export const MEMBER_STATUS_PATH = "/api/session/member-status";
/** メンバー情報を確かめ直す間隔（秒）。無効化・権限変更がハブに反映されるまでの最長時間 */
export const REVALIDATE_SECONDS = 300;
/** 確かめられなかった（DB 障害・通信失敗）ときに、次に試すまでの間隔（秒） */
export const RETRY_SECONDS = 60;
export const STATUS_TOKEN_TTL_SECONDS = 30;

const REQUEST_AUD = "hub-member-status";
const VERDICT_AUD = "hub-member-verdict";
const FETCH_TIMEOUT_MS = 3000;
const UNKNOWN: MemberCheck = { status: "unknown" };

export type StatusRequest = { email: string; name: string | null; nonce: string };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** 問い合わせの署名に使う秘密。ハブだけが持つ AUTH_SECRET（各ダッシュボードと共有する HUB_SESSION_SECRET は使わない） */
export function memberStatusSecret(env: NodeJS.ProcessEnv = process.env): string | null {
  return (env.AUTH_SECRET || env.NEXTAUTH_SECRET || "").trim() || null;
}

export async function signStatusRequest(
  input: { email: string; name?: string | null },
  secret: string,
  now: number,
  nonce: string = crypto.randomUUID(),
): Promise<string> {
  return signJson({ aud: REQUEST_AUD, email: input.email, name: input.name ?? null, nonce, exp: now + STATUS_TOKEN_TTL_SECONDS }, secret);
}

export async function verifyStatusRequest(token: string | null | undefined, secret: string, now: number): Promise<StatusRequest | null> {
  const p = await verifyJson(token, secret);
  if (!isRecord(p) || p.aud !== REQUEST_AUD) return null;
  if (typeof p.email !== "string" || typeof p.nonce !== "string" || typeof p.exp !== "number" || p.exp <= now) return null;
  return { email: p.email, name: typeof p.name === "string" ? p.name : null, nonce: p.nonce };
}

export async function signVerdict(asked: StatusRequest, check: MemberCheck, secret: string, now: number): Promise<string> {
  // 必要な項目だけを詰める（Member に項目が増えても、意図せず外へ出さない）
  const m = check.status === "active" ? check.member : null;
  const member = m ? { email: m.email, name: m.name, role: m.role, allow: m.allow ?? null, mustChangePassword: Boolean(m.mustChangePassword) } : undefined;
  return signJson({ aud: VERDICT_AUD, email: asked.email, nonce: asked.nonce, exp: now + STATUS_TOKEN_TTL_SECONDS, status: check.status, member }, secret);
}

function parseMember(v: unknown): Member | null {
  if (!isRecord(v) || typeof v.email !== "string" || typeof v.name !== "string" || !isRole(v.role)) return null;
  const allowOk = v.allow === null || (Array.isArray(v.allow) && v.allow.every((a) => typeof a === "string"));
  if (!allowOk || typeof v.mustChangePassword !== "boolean") return null;
  return { email: v.email, name: v.name, role: v.role, allow: v.allow as string[] | null, mustChangePassword: v.mustChangePassword };
}

/** 回答を確かめる。署名・宛先・期限・問い合わせとの対応のどれかが合わなければ unknown（＝信じない） */
export async function verifyVerdict(
  token: unknown,
  asked: { email: string; nonce: string },
  secret: string,
  now: number,
): Promise<MemberCheck> {
  const p = await verifyJson(typeof token === "string" ? token : null, secret);
  if (!isRecord(p) || p.aud !== VERDICT_AUD || p.email !== asked.email || p.nonce !== asked.nonce) return UNKNOWN;
  if (typeof p.exp !== "number" || p.exp <= now) return UNKNOWN;
  if (p.status === "revoked") return { status: "revoked" };
  const member = p.status === "active" ? parseMember(p.member) : null;
  return member ? { status: "active", member } : UNKNOWN;
}

export function needsRevalidation(token: JWT, now: number): boolean {
  if (typeof token.email !== "string" || !token.email) return false;
  const refreshedAt = typeof token.refreshedAt === "number" ? token.refreshedAt : 0;
  return now - refreshedAt > REVALIDATE_SECONDS;
}

/**
 * 確かめ直した結果をトークンに反映する。
 * revoked は null を返す（next-auth がセッション Cookie を消す＝ログインが切れる）。
 * unknown はログインを保ち、RETRY_SECONDS 後にもう一度確かめる。
 */
export function applyMemberCheck(token: JWT, check: MemberCheck, now: number): JWT | null {
  if (check.status === "revoked") return null;
  if (check.status === "unknown") return { ...token, refreshedAt: now - REVALIDATE_SECONDS + RETRY_SECONDS };
  const m = check.member;
  return { ...token, email: m.email, name: m.name, role: m.role, allow: m.allow ?? null, mustChange: Boolean(m.mustChangePassword), refreshedAt: now };
}

type FetchOptions = {
  origin: string;
  email: string;
  name?: string | null;
  now: number;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
};

/** Node 側のルートに問い合わせる。失敗・時間切れ・信じられない回答はすべて unknown（ログインは切らない） */
export async function fetchMemberCheck(opts: FetchOptions): Promise<MemberCheck> {
  const secret = memberStatusSecret();
  if (!secret) return UNKNOWN;
  const nonce = crypto.randomUUID();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? FETCH_TIMEOUT_MS);
  try {
    const request = await signStatusRequest({ email: opts.email, name: opts.name }, secret, opts.now, nonce);
    const res = await (opts.fetchImpl ?? fetch)(`${opts.origin}${MEMBER_STATUS_PATH}`, {
      method: "POST",
      headers: { authorization: `Bearer ${request}` },
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body: unknown = await res.json();
    return await verifyVerdict(isRecord(body) ? body.verdict : null, { email: opts.email, nonce }, secret, opts.now);
  } catch (e) {
    // 個人を特定する値は出さない（原因の切り分け用に種類だけ残す）
    console.warn(`[hub] メンバーの有効確認に失敗しました（ログインは維持）: ${e instanceof Error ? e.message : "unknown"}`);
    return UNKNOWN;
  } finally {
    clearTimeout(timer);
  }
}

/** middleware の jwt コールバック本体。5 分ごとに確かめ直し、無効なら null を返す */
export async function revalidateToken(
  token: JWT,
  opts: { origin: string | null | undefined; now?: number; fetchImpl?: typeof fetch },
): Promise<JWT | null> {
  const now = opts.now ?? Math.floor(Date.now() / 1000);
  if (!opts.origin || !needsRevalidation(token, now)) return token;
  const check = await fetchMemberCheck({ origin: opts.origin, email: token.email as string, name: token.name, now, fetchImpl: opts.fetchImpl });
  return applyMemberCheck(token, check, now);
}
