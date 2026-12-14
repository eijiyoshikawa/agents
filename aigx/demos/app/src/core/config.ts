// 環境変数の読み取り。本番で必須の値が無いときは例外で止める（弱い鍵のまま公開しないため）
const isProd = process.env.NODE_ENV === "production";

const DEV_SESSION_SECRET = "aigx-dev-only-session-secret-do-not-use-in-production";

export function sessionSecret(): string {
  const v = process.env.AIGX_SESSION_SECRET;
  if (v && v.length >= 32) return v;
  if (isProd) throw new Error("AIGX_SESSION_SECRET（32文字以上）が未設定です");
  return DEV_SESSION_SECRET;
}

export function ipAllowlist(): string[] {
  return (process.env.AIGX_IP_ALLOWLIST ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function hasAiKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export const SESSION_COOKIE = "aigx_session";
export const SIMULATE_OUTSIDE_COOKIE = "aigx_sim_outside";
/** 操作がないと自動でログアウトするまでの時間 */
export const IDLE_TIMEOUT_SECONDS = 30 * 60;
/** ログインしてから必ず再ログインが必要になるまでの時間 */
export const ABSOLUTE_TIMEOUT_SECONDS = 10 * 60 * 60;
