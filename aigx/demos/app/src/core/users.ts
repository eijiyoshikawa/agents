// デモ用アカウント。パスワードは環境変数のハッシュだけで管理し、平文はどこにも置かない
import { hashPassword, verifyPassword } from "./password";
import type { Role } from "./rbac";

export type DemoUser = { email: string; name: string; role: Role };

export const DEMO_USERS: DemoUser[] = [
  { email: "admin@aigx-demo.example", name: "サンプル 管理者", role: "admin" },
  { email: "manager@aigx-demo.example", name: "サンプル 責任者", role: "manager" },
  { email: "staff@aigx-demo.example", name: "サンプル 担当者", role: "staff" },
  { email: "viewer@aigx-demo.example", name: "サンプル 閲覧者", role: "viewer" },
];

/** 開発環境だけで使うパスワード。本番では AIGX_DEMO_PASSWORD_HASH が無いとログインできない */
export const DEV_PASSWORD = "aigx-demo-dev-2026";
let devHash: string | undefined;

function passwordHash(): string | undefined {
  const v = process.env.AIGX_DEMO_PASSWORD_HASH;
  if (v) return v;
  if (process.env.NODE_ENV === "production") return undefined;
  devHash ??= hashPassword(DEV_PASSWORD);
  return devHash;
}

export function loginConfigured(): boolean {
  return Boolean(passwordHash());
}

export function authenticate(email: string, password: string): DemoUser | null {
  const user = DEMO_USERS.find((u) => u.email === email.trim().toLowerCase());
  const hash = passwordHash();
  // ユーザーが存在しなくても同じ計算をして、応答時間から存在を推測されにくくする
  const ok = verifyPassword(password, hash ?? "scrypt$16384$AAAA$AAAA");
  return user && hash && ok ? user : null;
}
