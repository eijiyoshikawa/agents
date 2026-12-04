import NextAuth, { type NextAuthConfig, type NextAuthRequest } from "next-auth";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { authConfig } from "./auth.config";
import { HUB_COOKIE, buildSession, hubCookieOptions, signHubSession, ttlSeconds, verifyHubSession } from "@/lib/hub-session";
import { MEMBER_STATUS_PATH, revalidateToken } from "@/lib/member-status";
import { isRole } from "@/lib/roles";

const PUBLIC_PATHS = ["/login"];

/**
 * Edge 用の設定に「メンバーがいまも有効か」の確認を足す。
 * ここでは DB を読めないので、5 分ごとに Node 側（MEMBER_STATUS_PATH）へ問い合わせる。
 * 無効化・削除されていれば null を返し、next-auth がセッション Cookie を消す（下の処理が未ログインとして扱う）。
 * セッション Cookie を書き戻せるのは middleware だけなので、確認と破棄はここで行う。
 */
function edgeAuthConfig(origin: string): NextAuthConfig {
  return {
    ...authConfig,
    callbacks: {
      ...authConfig.callbacks,
      async jwt(params) {
        const token = (await authConfig.callbacks?.jwt?.(params)) ?? params.token;
        if (params.user) return token;
        return revalidateToken(token, { origin });
      },
    },
  };
}

async function handle(req: NextAuthRequest, _event: NextFetchEvent): Promise<Response> {
  const { pathname } = req.nextUrl;
  // middleware 自身からの問い合わせ（Cookie なし）。認証は署名で行うので、ログイン判定を通さずルートへ渡す
  if (pathname === MEMBER_STATUS_PATH) return NextResponse.next();
  const user = req.auth?.user;
  const authed = Boolean(user?.email && isRole(user?.role));
  // ハブのログインが切れている（ログアウト・期限切れ）のに共通 Cookie が残っていたら、ここで消す。
  // これで「ハブをログアウトしたのに各ダッシュボードには入れる」状態を防ぐ
  const clearHub = (res: NextResponse) => {
    if (!authed && req.cookies.get(HUB_COOKIE)) res.cookies.set(HUB_COOKIE, "", { ...hubCookieOptions(), maxAge: 0 });
    return res;
  };

  if (pathname.startsWith("/api/auth") || PUBLIC_PATHS.includes(pathname)) {
    return clearHub(NextResponse.next());
  }

  if (!user?.email || !isRole(user.role)) {
    if (pathname.startsWith("/api/")) {
      return clearHub(NextResponse.json({ ok: false, error: "認証が必要です" }, { status: 401 }));
    }
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    if (pathname !== "/") url.searchParams.set("next", pathname);
    return clearHub(NextResponse.redirect(url));
  }

  // 初回ログイン（仮パスワード）はパスワード変更が終わるまで他の画面に入れない
  if (user.mustChange && !pathname.startsWith("/account/password")) {
    const url = req.nextUrl.clone();
    url.pathname = "/account/password";
    url.search = "";
    return NextResponse.redirect(url);
  }
  // 管理画面は役員のみ
  if (pathname.startsWith("/admin") && user.role !== "exec") {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // ログイン済み: 共通セッション Cookie（let_hub）を発行・延長する。
  // 残り有効期間が半分を切ったら再発行し、各ダッシュボードへの遷移で切れないようにする。
  const res = NextResponse.next();
  const existing = await verifyHubSession(req.cookies.get(HUB_COOKIE)?.value);
  const now = Math.floor(Date.now() / 1000);
  const ttl = ttlSeconds();
  const apps = Array.isArray(user.allow) ? user.allow : null;
  const stale =
    !existing ||
    existing.email !== user.email ||
    existing.role !== user.role ||
    existing.name !== (user.name ?? user.email) ||
    JSON.stringify(existing.apps ?? null) !== JSON.stringify(apps) ||
    existing.exp - now < ttl / 2;
  if (stale && !user.mustChange) {
    const token = await signHubSession(buildSession({ email: user.email, name: user.name ?? user.email, role: user.role, apps }, now, ttl));
    res.cookies.set(HUB_COOKIE, token, { ...hubCookieOptions(), maxAge: ttl });
  }
  return res;
}

export default function middleware(req: NextRequest, event: NextFetchEvent) {
  const { auth } = NextAuth(edgeAuthConfig(req.nextUrl.origin));
  return auth(handle)(req, event);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
