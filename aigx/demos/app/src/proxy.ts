// すべてのページの手前で動く。ログインしていなければログイン画面へ。
// ログイン中はCookieの期限を延ばす（30分操作がなければ自動でログアウトされる）
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/core/config";
import { sessionCookieOptions } from "@/core/cookie";
import { verifySession } from "@/core/session";

const PUBLIC = ["/login", "/api/auth/login", "/robots.txt"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname === p)) return NextResponse.next();
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);
  if (!session) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "ログインが必要です" }, { status: 401 });
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    const res = NextResponse.redirect(url);
    if (token) res.cookies.delete(SESSION_COOKIE);
    return res;
  }
  const res = NextResponse.next();
  res.cookies.set(SESSION_COOKIE, token!, sessionCookieOptions());
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
