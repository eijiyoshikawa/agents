import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_GENBA_SSO_TARGET,
  GENBA_APP_KEY,
  GENBA_TICKET_AUDIENCE,
  GENBA_TICKET_TTL_SECONDS,
  buildGenbaTicket,
  genbaSsoTarget,
  getGenbaSsoSecret,
  handoffPage,
  signGenbaTicket,
} from "@/lib/genba-sso";
import { dashboardsForMember } from "@/lib/dashboards";

// テスト専用の値（本番の秘密とは無関係）
const SECRET = "test-only-genba-sso-secret-0123456789abcdef";
const NOW = 1_800_000_000;
const env = (v: Record<string, string>) => v as unknown as NodeJS.ProcessEnv;

/** ゲンバキャリア側（Node の crypto）と同じ手順で検証する */
function verifyLikeGenba(token: string, secret: string): Record<string, unknown> | null {
  const [payload, sig] = token.split(".");
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  if (sig !== expected) return null;
  return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
}

describe("ゲンバキャリア引き継ぎチケット", () => {
  it("宛先・発行時刻・60 秒の期限・通し番号が入る", () => {
    const t = buildGenbaTicket({ email: "a@example.com", name: "山田", role: "exec" }, NOW, "jti-1");
    expect(t).toEqual({
      v: 1,
      aud: GENBA_TICKET_AUDIENCE,
      email: "a@example.com",
      name: "山田",
      role: "exec",
      iat: NOW,
      exp: NOW + GENBA_TICKET_TTL_SECONDS,
      jti: "jti-1",
    });
    expect(GENBA_TICKET_TTL_SECONDS).toBeLessThanOrEqual(60);
  });

  it("通し番号は毎回変わる（同じチケットを二度発行しない）", () => {
    const a = buildGenbaTicket({ email: "a@example.com", name: "A", role: "exec" }, NOW);
    const b = buildGenbaTicket({ email: "a@example.com", name: "A", role: "exec" }, NOW);
    expect(a.jti).toMatch(/^[0-9a-f]{32}$/);
    expect(a.jti).not.toBe(b.jti);
  });

  it("署名はゲンバキャリア側の検証手順（HMAC-SHA256・base64url）で確かめられる", async () => {
    const t = buildGenbaTicket({ email: "a@example.com", name: "山田 太郎", role: "exec" }, NOW, "jti-1");
    const token = await signGenbaTicket(t, SECRET);
    expect(verifyLikeGenba(token, SECRET)).toEqual(t);
    expect(verifyLikeGenba(token, `${SECRET}x`)).toBeNull();
  });

  it("ゲンバキャリア側のテストと共有する固定値（署名の形式を変えるときは両方を直す）", async () => {
    const t = buildGenbaTicket({ email: "admin@example.com", name: "Hub Admin", role: "exec" }, NOW, "0123456789abcdef0123456789abcdef");
    expect(await signGenbaTicket(t, SECRET)).toBe(
      "eyJ2IjoxLCJhdWQiOiJnZW5iYWNhcmVlci1hZG1pbiIsImVtYWlsIjoiYWRtaW5AZXhhbXBsZS5jb20iLCJuYW1lIjoiSHViIEFkbWluIiwicm9sZSI6ImV4ZWMiLCJpYXQiOjE4MDAwMDAwMDAsImV4cCI6MTgwMDAwMDA2MCwianRpIjoiMDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWYifQ.G-U04wdttn2tQAqvFUssvehtIlZJLgEYGdXy9_d2IOE",
    );
  });
});

describe("連携の設定", () => {
  it("秘密が未設定・短すぎるときは無効（null）", () => {
    expect(getGenbaSsoSecret(env({}))).toBeNull();
    expect(getGenbaSsoSecret(env({ GENBACAREER_SSO_SECRET: "short" }))).toBeNull();
    expect(getGenbaSsoSecret(env({ GENBACAREER_SSO_SECRET: `  ${SECRET}  ` }))).toBe(SECRET);
  });

  it("送り先は https のみ。不正な値は既定に戻す", () => {
    expect(genbaSsoTarget(env({}))).toBe(DEFAULT_GENBA_SSO_TARGET);
    expect(genbaSsoTarget(env({ GENBACAREER_SSO_URL: "https://staging.genbacareer.jp/api/admin/hub-login" }))).toBe(
      "https://staging.genbacareer.jp/api/admin/hub-login",
    );
    expect(genbaSsoTarget(env({ GENBACAREER_SSO_URL: "http://localhost:3000/api/admin/hub-login" }))).toBe(
      "http://localhost:3000/api/admin/hub-login",
    );
    expect(genbaSsoTarget(env({ GENBACAREER_SSO_URL: "http://evil.example/collect" }))).toBe(DEFAULT_GENBA_SSO_TARGET);
    expect(genbaSsoTarget(env({ GENBACAREER_SSO_URL: "javascript:alert(1)" }))).toBe(DEFAULT_GENBA_SSO_TARGET);
    expect(genbaSsoTarget(env({ GENBACAREER_SSO_URL: "not a url" }))).toBe(DEFAULT_GENBA_SSO_TARGET);
  });

  it("中継ページは値をエスケープして POST で渡す（URL にチケットを載せない）", () => {
    const html = handoffPage('https://example.com/a?x="1"&y=<2>', 'abc"><script>alert(1)</script>');
    expect(html).toContain('method="post"');
    expect(html).toContain('action="https://example.com/a?x=&quot;1&quot;&amp;y=&lt;2&gt;"');
    expect(html).toContain('value="abc&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;"');
    expect(html).not.toContain("<script>alert(1)</script>");
  });
});

describe("ハブのカード", () => {
  const e = env({ HUB_URL_CONSOLE: "" });
  it("役員には出る。管理職・一般には「ログインできるサイト」でチェックしたときだけ出る", () => {
    const keys = (role: "exec" | "manager" | "staff", allow: string[] | null) => dashboardsForMember(role, allow, e).map((d) => d.key);
    expect(keys("exec", null)).toContain(GENBA_APP_KEY);
    expect(keys("manager", null)).not.toContain(GENBA_APP_KEY);
    expect(keys("staff", null)).not.toContain(GENBA_APP_KEY);
    expect(keys("staff", [GENBA_APP_KEY])).toEqual([GENBA_APP_KEY]);
    expect(keys("exec", ["sales"])).not.toContain(GENBA_APP_KEY);
  });
  it("リンク先はハブ内の引き継ぎ用 URL（管理画面の URL を直接は開かない）", () => {
    expect(dashboardsForMember("exec", null, e).find((d) => d.key === GENBA_APP_KEY)?.url).toBe("/sso/genbacareer");
  });
});

describe("GET /sso/genbacareer", () => {
  const authMock = vi.fn();
  const findMemberMock = vi.fn();
  vi.doMock("@/auth", () => ({ auth: authMock }));
  vi.doMock("@/lib/members", () => ({ findMember: findMemberMock }));
  const load = async () => (await import("@/app/sso/genbacareer/route")).GET;
  const member = (user: Record<string, unknown>) => ({ email: "a@example.com", name: "山田", ...user });
  /** ログイン中で、セッションの内容といまのメンバー情報が同じ状態 */
  const session = (user: Record<string, unknown>) => {
    findMemberMock.mockResolvedValue(member(user));
    return { user: member(user) };
  };

  beforeEach(() => {
    authMock.mockReset();
    findMemberMock.mockReset();
    vi.unstubAllEnvs();
    vi.stubEnv("HUB_URL_GENBACAREER", "");
    vi.stubEnv("GENBACAREER_SSO_URL", "");
    vi.stubEnv("GENBACAREER_SSO_SECRET", SECRET);
  });

  it("役員には、署名つきチケットを POST する中継ページを返す（キャッシュさせない）", async () => {
    authMock.mockResolvedValue(session({ role: "exec", allow: null }));
    const res = await (await load())();
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const html = await res.text();
    expect(html).toContain(`action="${DEFAULT_GENBA_SSO_TARGET}"`);
    const token = /name="ticket" value="([^"]+)"/.exec(html)?.[1] ?? "";
    const t = verifyLikeGenba(token, SECRET);
    expect(t).toMatchObject({ v: 1, aud: GENBA_TICKET_AUDIENCE, email: "a@example.com", name: "山田", role: "exec" });
    expect((t!.exp as number) - (t!.iat as number)).toBe(GENBA_TICKET_TTL_SECONDS);
  });

  it("「ログインできるサイト」に入っていれば、役員以外でも発行する", async () => {
    authMock.mockResolvedValue(session({ role: "staff", allow: [GENBA_APP_KEY] }));
    const res = await (await load())();
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('name="ticket"');
  });

  it("権限が無いメンバーにはチケットを出さない", async () => {
    for (const user of [
      { role: "manager", allow: null },
      { role: "staff", allow: null },
      { role: "exec", allow: ["sales"] },
    ]) {
      authMock.mockResolvedValue(session(user));
      const res = await (await load())();
      expect(res.status).toBe(403);
      expect(await res.text()).not.toContain('name="ticket"');
    }
  });

  it("未ログイン・初回パスワード変更前にはチケットを出さない", async () => {
    for (const s of [null, { user: {} }, session({ role: "exec", allow: null, mustChange: true }), session({ role: "unknown" })]) {
      authMock.mockResolvedValue(s);
      const res = await (await load())();
      expect(res.status).toBe(401);
      expect(await res.text()).not.toContain('name="ticket"');
    }
  });

  it("ログイン中でも、ハブで無効化・削除されたメンバーにはチケットを出さない", async () => {
    authMock.mockResolvedValue(session({ role: "exec", allow: null }));
    findMemberMock.mockResolvedValue(null);
    const res = await (await load())();
    expect(res.status).toBe(403);
    expect(await res.text()).not.toContain('name="ticket"');
    expect(findMemberMock).toHaveBeenCalledWith("a@example.com");
  });

  it("セッションが古くても、いまの権限で判定する（外されたら出さない・役割と名前は最新を載せる）", async () => {
    // ログイン後に「ログインできるサイト」から外された
    authMock.mockResolvedValue(session({ role: "exec", allow: null }));
    findMemberMock.mockResolvedValue(member({ role: "exec", allow: ["sales"] }));
    expect((await (await load())()).status).toBe(403);

    // ログイン後に役員から管理職へ変わった
    findMemberMock.mockResolvedValue(member({ role: "manager", allow: null }));
    expect((await (await load())()).status).toBe(403);

    // ログイン後に追加された（セッションにはまだ無い）
    authMock.mockResolvedValue({ user: member({ role: "staff", allow: null }) });
    findMemberMock.mockResolvedValue(member({ name: "山田 花子", role: "staff", allow: [GENBA_APP_KEY] }));
    const res = await (await load())();
    expect(res.status).toBe(200);
    const token = /name="ticket" value="([^"]+)"/.exec(await res.text())?.[1] ?? "";
    expect(verifyLikeGenba(token, SECRET)).toMatchObject({ name: "山田 花子", role: "staff" });

    // 仮パスワードに戻された（再発行）
    findMemberMock.mockResolvedValue(member({ role: "exec", allow: null, mustChangePassword: true }));
    expect((await (await load())()).status).toBe(403);
  });

  it("秘密が未設定なら発行せず、設定が必要だと案内する", async () => {
    vi.stubEnv("GENBACAREER_SSO_SECRET", "");
    authMock.mockResolvedValue(session({ role: "exec", allow: null }));
    const res = await (await load())();
    expect(res.status).toBe(503);
    const html = await res.text();
    expect(html).not.toContain('name="ticket"');
    expect(html).toContain("GENBACAREER_SSO_SECRET");
  });
});
