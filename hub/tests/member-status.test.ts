import type { JWT } from "next-auth/jwt";
import { beforeEach, describe, expect, it, vi } from "vitest";

const members = vi.hoisted(() => ({ checkMember: vi.fn() }));
vi.mock("@/lib/members", () => members);

import { POST } from "@/app/api/session/member-status/route";
import { signJson } from "@/lib/hub-session";
import {
  MEMBER_STATUS_PATH,
  RETRY_SECONDS,
  REVALIDATE_SECONDS,
  STATUS_TOKEN_TTL_SECONDS,
  applyMemberCheck,
  fetchMemberCheck,
  memberStatusSecret,
  needsRevalidation,
  revalidateToken,
  signStatusRequest,
  signVerdict,
  verifyStatusRequest,
  verifyVerdict,
} from "@/lib/member-status";

// テスト専用の値（本番の秘密とは無関係）
const SECRET = "test-only-auth-secret-0123456789abcdef";
const NOW = 1_800_000_000;
const ORIGIN = "https://hub.example.test";
const ACTIVE = {
  status: "active" as const,
  member: { email: "a@example.com", name: "山田 太郎", role: "manager" as const, allow: ["sales"], mustChangePassword: false },
};
const token = (over: Partial<JWT> = {}): JWT => ({ email: "a@example.com", name: "山田", role: "staff", allow: null, refreshedAt: NOW, ...over });

/** 本物のルート（Node 側）に中継する fetch。middleware からの問い合わせを通しで確かめる */
const routeFetch = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => POST(new Request(String(url), init)));
const asFetch = (fn: unknown) => fn as typeof fetch;

beforeEach(() => {
  members.checkMember.mockReset();
  routeFetch.mockClear();
  vi.unstubAllEnvs();
  vi.stubEnv("AUTH_SECRET", SECRET);
  vi.useFakeTimers({ now: NOW * 1000, toFake: ["Date"] });
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("問い合わせ・回答の署名", () => {
  it("秘密は AUTH_SECRET。未設定なら問い合わせ自体をしない", () => {
    expect(memberStatusSecret({ AUTH_SECRET: ` ${SECRET} ` } as unknown as NodeJS.ProcessEnv)).toBe(SECRET);
    expect(memberStatusSecret({ AUTH_SECRET: "" } as unknown as NodeJS.ProcessEnv)).toBeNull();
  });

  it("問い合わせは、署名・宛先・30 秒の期限が合うものだけ受け付ける", async () => {
    const t = await signStatusRequest({ email: "a@example.com", name: "山田" }, SECRET, NOW, "n-1");
    expect(await verifyStatusRequest(t, SECRET, NOW)).toEqual({ email: "a@example.com", name: "山田", nonce: "n-1" });
    expect(await verifyStatusRequest(t, `${SECRET}x`, NOW)).toBeNull();
    expect(await verifyStatusRequest(t, SECRET, NOW + STATUS_TOKEN_TTL_SECONDS)).toBeNull();
    expect(await verifyStatusRequest(`${t}x`, SECRET, NOW)).toBeNull();
    expect(await verifyStatusRequest(null, SECRET, NOW)).toBeNull();
    expect(STATUS_TOKEN_TTL_SECONDS).toBeLessThanOrEqual(60);
  });

  it("回答は、問い合わせたメールアドレス・通し番号と一致するものだけ信じる", async () => {
    const asked = { email: "a@example.com", name: null, nonce: "n-1" };
    const active = await signVerdict(asked, ACTIVE, SECRET, NOW);
    expect(await verifyVerdict(active, asked, SECRET, NOW)).toEqual(ACTIVE);
    expect(await verifyVerdict(await signVerdict(asked, { status: "revoked" }, SECRET, NOW), asked, SECRET, NOW)).toEqual({ status: "revoked" });

    const unknown = { status: "unknown" };
    expect(await verifyVerdict(active, { ...asked, nonce: "n-2" }, SECRET, NOW)).toEqual(unknown); // 使い回し
    expect(await verifyVerdict(active, { ...asked, email: "b@example.com" }, SECRET, NOW)).toEqual(unknown); // 別人の回答
    expect(await verifyVerdict(active, asked, `${SECRET}x`, NOW)).toEqual(unknown); // 偽の署名
    expect(await verifyVerdict(active, asked, SECRET, NOW + STATUS_TOKEN_TTL_SECONDS)).toEqual(unknown); // 期限切れ
    expect(await verifyVerdict(undefined, asked, SECRET, NOW)).toEqual(unknown);
  });

  it("問い合わせと回答は取り違えられない（宛先が違う）", async () => {
    const asked = { email: "a@example.com", name: null, nonce: "n-1" };
    const request = await signStatusRequest(asked, SECRET, NOW, "n-1");
    const verdict = await signVerdict(asked, ACTIVE, SECRET, NOW);
    expect(await verifyVerdict(request, asked, SECRET, NOW)).toEqual({ status: "unknown" });
    expect(await verifyStatusRequest(verdict, SECRET, NOW)).toBeNull();
  });

  it("形の崩れた回答（役割が不正など）は信じない", async () => {
    const asked = { email: "a@example.com", nonce: "n-1" };
    const base = { aud: "hub-member-verdict", ...asked, exp: NOW + 30, status: "active" };
    for (const member of [undefined, { ...ACTIVE.member, role: "root" }, { ...ACTIVE.member, allow: "sales" }, { ...ACTIVE.member, email: 1 }]) {
      expect(await verifyVerdict(await signJson({ ...base, member }, SECRET), asked, SECRET, NOW)).toEqual({ status: "unknown" });
    }
    expect(await verifyVerdict(await signJson({ ...base, status: "admin" }, SECRET), asked, SECRET, NOW)).toEqual({ status: "unknown" });
  });
});

describe("確かめ直しの判断と反映", () => {
  it("最後に確かめてから 5 分を過ぎたら確かめ直す", () => {
    expect(needsRevalidation(token({ refreshedAt: NOW - REVALIDATE_SECONDS }), NOW)).toBe(false);
    expect(needsRevalidation(token({ refreshedAt: NOW - REVALIDATE_SECONDS - 1 }), NOW)).toBe(true);
    expect(needsRevalidation(token({ refreshedAt: undefined }), NOW)).toBe(true);
    expect(needsRevalidation(token({ email: undefined, refreshedAt: 0 }), NOW)).toBe(false);
  });

  it("無効・削除と分かったら、トークンを捨てる（ログインを切る）", () => {
    expect(applyMemberCheck(token(), { status: "revoked" }, NOW)).toBeNull();
  });

  it("有効なら、いまの氏名・役割・見られるサイトに差し替える（元のトークンは書き換えない）", () => {
    const before = token({ refreshedAt: 1, mustChange: true });
    const after = applyMemberCheck(before, ACTIVE, NOW);
    expect(after).toMatchObject({ email: "a@example.com", name: "山田 太郎", role: "manager", allow: ["sales"], mustChange: false, refreshedAt: NOW });
    expect(before).toMatchObject({ name: "山田", role: "staff", refreshedAt: 1, mustChange: true });
  });

  it("確かめられなかったときはログインを保ち、1 分後にもう一度確かめる", () => {
    const before = token({ refreshedAt: 1 });
    const after = applyMemberCheck(before, { status: "unknown" }, NOW);
    expect(after).toMatchObject({ email: before.email, name: before.name, role: before.role });
    expect(needsRevalidation(after!, NOW + RETRY_SECONDS)).toBe(false);
    expect(needsRevalidation(after!, NOW + RETRY_SECONDS + 1)).toBe(true);
  });
});

describe("middleware から Node 側への問い合わせ", () => {
  const ask = (fetchImpl: unknown) => fetchMemberCheck({ origin: ORIGIN, email: "a@example.com", name: "山田", now: NOW, fetchImpl: asFetch(fetchImpl) });

  it("ルートが返した結果（有効・無効）をそのまま受け取る", async () => {
    members.checkMember.mockResolvedValue(ACTIVE);
    expect(await ask(routeFetch)).toEqual(ACTIVE);
    members.checkMember.mockResolvedValue({ status: "revoked" });
    expect(await ask(routeFetch)).toEqual({ status: "revoked" });
    const [url, init] = routeFetch.mock.calls[0];
    expect(String(url)).toBe(`${ORIGIN}${MEMBER_STATUS_PATH}`);
    expect(init?.method).toBe("POST");
    expect(members.checkMember).toHaveBeenCalledWith("a@example.com", "山田");
  });

  it("失敗（エラー応答・通信不能・JSON でない応答）は unknown", async () => {
    expect(await ask(async () => new Response("error", { status: 500 }))).toEqual({ status: "unknown" });
    expect(await ask(async () => new Response("<html>login</html>", { status: 200 }))).toEqual({ status: "unknown" });
    expect(await ask(async () => Promise.reject(new Error("network")))).toEqual({ status: "unknown" });
  });

  it("応答が遅いときは待ち続けずに unknown", async () => {
    const slow = (_url: unknown, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => init?.signal?.addEventListener("abort", () => reject(new Error("aborted"))));
    const result = await fetchMemberCheck({ origin: ORIGIN, email: "a@example.com", now: NOW, fetchImpl: asFetch(slow), timeoutMs: 10 });
    expect(result).toEqual({ status: "unknown" });
  });

  it("別の秘密で署名された回答・以前の回答の使い回しは信じない", async () => {
    const forged = async () => {
      const verdict = await signVerdict({ email: "a@example.com", name: null, nonce: "guess" }, ACTIVE, "another-secret-0123456789", NOW);
      return Response.json({ verdict });
    };
    expect(await ask(forged)).toEqual({ status: "unknown" });
    const replayed = await signVerdict({ email: "a@example.com", name: null, nonce: "old-nonce" }, ACTIVE, SECRET, NOW);
    expect(await ask(async () => Response.json({ verdict: replayed }))).toEqual({ status: "unknown" });
  });

  it("秘密が無ければ問い合わせない", async () => {
    vi.stubEnv("AUTH_SECRET", "");
    vi.stubEnv("NEXTAUTH_SECRET", "");
    expect(await ask(routeFetch)).toEqual({ status: "unknown" });
    expect(routeFetch).not.toHaveBeenCalled();
  });
});

describe("revalidateToken（middleware の jwt コールバック）", () => {
  const stale = () => token({ refreshedAt: NOW - REVALIDATE_SECONDS - 1 });

  it("確かめたばかりなら問い合わせず、そのまま返す", async () => {
    const t = token();
    expect(await revalidateToken(t, { origin: ORIGIN, fetchImpl: asFetch(routeFetch) })).toBe(t);
    expect(routeFetch).not.toHaveBeenCalled();
  });

  it("無効にされたメンバーは null（セッションが破棄される）", async () => {
    members.checkMember.mockResolvedValue({ status: "revoked" });
    expect(await revalidateToken(stale(), { origin: ORIGIN, fetchImpl: asFetch(routeFetch) })).toBeNull();
  });

  it("有効なメンバーは最新の内容になり、次の確認は 5 分後", async () => {
    members.checkMember.mockResolvedValue(ACTIVE);
    const after = await revalidateToken(stale(), { origin: ORIGIN, fetchImpl: asFetch(routeFetch) });
    expect(after).toMatchObject({ role: "manager", allow: ["sales"], refreshedAt: NOW });
  });

  it("DB を読めなかったときはログインを保つ", async () => {
    members.checkMember.mockResolvedValue({ status: "unknown" });
    const after = await revalidateToken(stale(), { origin: ORIGIN, fetchImpl: asFetch(routeFetch) });
    expect(after).toMatchObject({ email: "a@example.com", role: "staff" });
  });
});

describe("POST /api/session/member-status", () => {
  const call = (authorization?: string) =>
    POST(new Request(`${ORIGIN}${MEMBER_STATUS_PATH}`, { method: "POST", headers: authorization ? { authorization } : {} }));

  it("署名つきの問い合わせが無ければ 401（DB も読まない）", async () => {
    const expired = await signStatusRequest({ email: "a@example.com" }, SECRET, NOW - STATUS_TOKEN_TTL_SECONDS, "n");
    const otherSecret = await signStatusRequest({ email: "a@example.com" }, "another-secret-0123456789", NOW, "n");
    for (const header of [undefined, "Bearer ", "Bearer abc.def", `Bearer ${expired}`, `Bearer ${otherSecret}`]) {
      expect((await call(header)).status).toBe(401);
    }
    expect(members.checkMember).not.toHaveBeenCalled();
  });

  it("秘密が未設定なら常に 401", async () => {
    const t = await signStatusRequest({ email: "a@example.com" }, SECRET, NOW, "n");
    vi.stubEnv("AUTH_SECRET", "");
    vi.stubEnv("NEXTAUTH_SECRET", "");
    expect((await call(`Bearer ${t}`)).status).toBe(401);
  });

  it("正しい問い合わせには、署名つきの回答を返す（キャッシュさせない）", async () => {
    members.checkMember.mockResolvedValue({ status: "revoked" });
    const t = await signStatusRequest({ email: "a@example.com", name: "山田" }, SECRET, NOW, "n-9");
    const res = await call(`Bearer ${t}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const body = (await res.json()) as { verdict: string };
    expect(await verifyVerdict(body.verdict, { email: "a@example.com", nonce: "n-9" }, SECRET, NOW)).toEqual({ status: "revoked" });
  });
});
