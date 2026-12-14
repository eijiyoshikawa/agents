import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { appendTo, verifyChain, type AuditEntry } from "../audit";
import { decrypt, encrypt, isEncrypted } from "../crypto";
import { decideIp } from "../ip";
import { clearFailures, isBlocked, MAX_FAILURES, recordFailure } from "../limiter";
import { hashPassword, verifyPassword } from "../password";
import { maskPII, unmaskPII } from "../pii";
import { can } from "../rbac";
import { effectiveRole, newSession, signSession, verifySession } from "../session";

const entry = { actor: "a", role: "管理者", action: "閲覧", target: "x", detail: "", ip: "1.1.1.1" };

describe("操作の記録", () => {
  it("つながった記録は検証を通る", () => {
    const list: AuditEntry[] = [];
    appendTo(list, entry);
    appendTo(list, { ...entry, action: "変更" });
    expect(verifyChain(list)).toEqual({ ok: true, checked: 2 });
  });
  it("1件書き換えると、その番号で検知する", () => {
    const list: AuditEntry[] = [];
    appendTo(list, entry);
    appendTo(list, entry);
    appendTo(list, entry);
    list[1] = { ...list[1], detail: "改ざん" };
    expect(verifyChain(list)).toMatchObject({ ok: false, brokenAt: 2 });
  });
  it("1件消しても検知する", () => {
    const list: AuditEntry[] = [];
    appendTo(list, entry);
    appendTo(list, entry);
    appendTo(list, entry);
    list.splice(1, 1);
    expect(verifyChain(list).ok).toBe(false);
  });
});

describe("暗号化", () => {
  it("暗号化して元に戻せる。毎回ちがう暗号文になる", () => {
    const a = encrypt("000-0000-0101");
    expect(isEncrypted(a)).toBe(true);
    expect(a).not.toContain("0101");
    expect(encrypt("000-0000-0101")).not.toBe(a);
    expect(decrypt(a)).toBe("000-0000-0101");
  });
  it("暗号文を書き換えると復号できない", () => {
    const a = encrypt("秘密");
    const broken = a.slice(0, -2) + (a.endsWith("A") ? "BB" : "AA");
    expect(() => decrypt(broken)).toThrow();
  });
});

describe("伏せ字", () => {
  it("電話・メール・郵便番号・氏名を伏せ、元に戻せる", () => {
    const src = "山本 健一様 000-0000-0101 yamamoto@city.example 〒000-0001 サンプル市中央1-1 付近";
    const m = maskPII(src, ["山本 健一"]);
    expect(m.text).not.toMatch(/山本|0101|yamamoto|000-0001|中央1-1/);
    expect(m.count).toBe(5);
    expect(unmaskPII(m.text, m.map)).toBe(src);
  });
  it("同じ情報は同じ伏せ字になる", () => {
    const m = maskPII("000-0000-0101 と 000-0000-0101");
    expect(m.count).toBe(1);
  });
});

describe("セッション", () => {
  const user = { email: "admin@aigx-demo.example", name: "管理者", role: "admin" as const };
  it("署名したものは検証を通り、書き換えると通らない", async () => {
    const token = await signSession(newSession(user));
    expect((await verifySession(token))?.email).toBe(user.email);
    const [body, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...newSession(user), role: "admin", email: "x@y" })).toString("base64url");
    expect(await verifySession(`${forged}.${sig}`)).toBeNull();
    expect(await verifySession(`${body}.x${sig.slice(1)}`)).toBeNull();
  });
  it("期限切れは通らない", async () => {
    const token = await signSession(newSession(user, Date.now() - 11 * 3600 * 1000));
    expect(await verifySession(token)).toBeNull();
  });
  it("表示の切替は管理者だけ効く", () => {
    expect(effectiveRole({ ...newSession(user), viewAs: "staff" })).toBe("staff");
    expect(effectiveRole({ ...newSession({ ...user, role: "manager" }), viewAs: "viewer" })).toBe("manager");
  });
});

describe("権限・場所・ログイン", () => {
  it("担当者は原価と個人情報を見られない", () => {
    expect(can("staff", "view_cost")).toBe(false);
    expect(can("staff", "view_pii")).toBe(false);
    expect(can("manager", "view_cost")).toBe(true);
    expect(can("viewer", "use_ai")).toBe(false);
  });
  it("デモの制限がオンで外からなら止める", () => {
    expect(decideIp("1.2.3.4", { demoRestriction: true, simulateOutside: true }).allowed).toBe(false);
    expect(decideIp("1.2.3.4", { demoRestriction: true, simulateOutside: false }).allowed).toBe(true);
  });
  it("許可リストにないIPは止める", () => {
    process.env.AIGX_IP_ALLOWLIST = "10.0.0.1";
    expect(decideIp("1.2.3.4", { demoRestriction: false, simulateOutside: false }).allowed).toBe(false);
    expect(decideIp("10.0.0.1", { demoRestriction: false, simulateOutside: false }).allowed).toBe(true);
    delete process.env.AIGX_IP_ALLOWLIST;
  });
  it("失敗が続くと止まる", () => {
    for (let i = 0; i < MAX_FAILURES; i++) recordFailure("ip-x");
    expect(isBlocked("ip-x")).toBe(true);
    clearFailures("ip-x");
    expect(isBlocked("ip-x")).toBe(false);
  });
  it("パスワードはハッシュで照合する", () => {
    const h = hashPassword("correct horse battery");
    expect(verifyPassword("correct horse battery", h)).toBe(true);
    expect(verifyPassword("wrong", h)).toBe(false);
  });
});
