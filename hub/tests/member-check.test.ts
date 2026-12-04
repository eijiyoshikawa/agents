import { beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => ({ findMemberRecord: vi.fn(), findMemberRecordCached: vi.fn() }));
vi.mock("@/lib/member-store", () => store);

import { checkMember, configMembers } from "@/lib/members";

const record = (over: Record<string, unknown> = {}) => ({
  email: "staff@example.com",
  name: "山田",
  role: "manager",
  allow: ["sales"],
  active: true,
  hasPassword: true,
  mustChangePassword: false,
  updatedAt: "",
  passwordHash: null,
  ...over,
});

describe("checkMember（ログイン中のメンバーが、いまも有効か）", () => {
  beforeEach(() => {
    store.findMemberRecord.mockReset();
    store.findMemberRecordCached.mockReset();
    vi.unstubAllEnvs();
    vi.stubEnv("HUB_ALLOWED_DOMAIN", "");
  });

  it("DB で有効なメンバーは、DB の内容（役割・見られるサイト）で有効", async () => {
    store.findMemberRecord.mockResolvedValue(record({ mustChangePassword: true }));
    expect(await checkMember(" Staff@Example.com ")).toEqual({
      status: "active",
      member: { email: "staff@example.com", name: "山田", role: "manager", allow: ["sales"], mustChangePassword: true },
    });
    expect(store.findMemberRecord).toHaveBeenCalledWith("staff@example.com");
  });

  it("DB で無効にされたメンバーは revoked", async () => {
    store.findMemberRecord.mockResolvedValue(record({ active: false }));
    expect(await checkMember("staff@example.com")).toEqual({ status: "revoked" });
  });

  it("設定ファイルのメンバーでも、DB で無効にされていれば revoked（DB を優先）", async () => {
    const exec = configMembers()[0];
    store.findMemberRecord.mockResolvedValue(record({ email: exec.email, active: false }));
    expect(await checkMember(exec.email)).toEqual({ status: "revoked" });
  });

  it("DB から削除され、設定ファイルにも無いメンバーは revoked", async () => {
    store.findMemberRecord.mockResolvedValue(undefined);
    expect(await checkMember("gone@example.com")).toEqual({ status: "revoked" });
  });

  it("DB に無くても、設定ファイルのメンバーは有効", async () => {
    const exec = configMembers()[0];
    store.findMemberRecord.mockResolvedValue(undefined);
    expect(await checkMember(exec.email)).toEqual({ status: "active", member: exec });
  });

  it("許可ドメインのメンバーは、いまの表示名を保ったまま有効", async () => {
    vi.stubEnv("HUB_ALLOWED_DOMAIN", "example.com");
    store.findMemberRecord.mockResolvedValue(undefined);
    expect(await checkMember("someone@example.com", "佐藤")).toEqual({
      status: "active",
      member: { email: "someone@example.com", name: "佐藤", role: "staff", allow: null },
    });
  });

  it("DB を読めなかったときは unknown（障害で全員をログアウトさせない。設定ファイルのメンバーも同じ）", async () => {
    store.findMemberRecord.mockRejectedValue(new Error("connection refused"));
    expect(await checkMember("staff@example.com")).toEqual({ status: "unknown" });
    expect(await checkMember(configMembers()[0].email)).toEqual({ status: "unknown" });
  });

  it("cached を指定するとキャッシュ経由で読む", async () => {
    store.findMemberRecordCached.mockResolvedValue(record({ active: false }));
    expect(await checkMember("staff@example.com", null, { cached: true })).toEqual({ status: "revoked" });
    expect(store.findMemberRecord).not.toHaveBeenCalled();
  });

  it("メールアドレスとして読めない値は revoked（DB も読まない）", async () => {
    expect(await checkMember(null)).toEqual({ status: "revoked" });
    expect(await checkMember("not-an-email")).toEqual({ status: "revoked" });
    expect(store.findMemberRecord).not.toHaveBeenCalled();
  });
});
