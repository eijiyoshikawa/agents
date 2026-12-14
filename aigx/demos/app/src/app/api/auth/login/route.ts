import { NextResponse, type NextRequest } from "next/server";
import { audit } from "@/core/audit";
import { SESSION_COOKIE } from "@/core/config";
import { sessionCookieOptions } from "@/core/cookie";
import { clientIp } from "@/core/ip";
import { clearFailures, isBlocked, MAX_FAILURES, recordFailure } from "@/core/limiter";
import { ROLE_LABEL } from "@/core/rbac";
import { newSession, signSession } from "@/core/session";
import { authenticate, loginConfigured } from "@/core/users";

const GENERIC = "メールアドレスまたはパスワードが違います";

export async function POST(req: NextRequest) {
  const ip = clientIp(req.headers);
  if (!loginConfigured()) {
    return NextResponse.json({ error: "ログインの設定がまだです（管理者に連絡してください）" }, { status: 503 });
  }
  if (isBlocked(ip)) {
    return NextResponse.json({ error: "失敗が続いたため、15分間ログインできません" }, { status: 429 });
  }
  const body = (await req.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.slice(0, 200) : "";
  const password = typeof body?.password === "string" ? body.password.slice(0, 200) : "";
  const user = authenticate(email, password);
  if (!user) {
    const n = recordFailure(ip);
    audit({ actor: email || "（空欄）", role: "-", action: "ログイン失敗", target: "ログイン画面", detail: `${n}回目`, ip });
    const rest = Math.max(0, MAX_FAILURES - n);
    return NextResponse.json({ error: `${GENERIC}（あと${rest}回失敗すると15分止まります）` }, { status: 401 });
  }
  clearFailures(ip);
  audit({ actor: user.name, role: ROLE_LABEL[user.role], action: "ログイン", target: "ログイン画面", detail: "", ip });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await signSession(newSession(user)), sessionCookieOptions());
  return res;
}
