// GET /sso/genbacareer — ゲンバキャリア管理画面へのログイン引き継ぎ。
// ハブにログイン済みで、いまもゲンバキャリアを開けるメンバーにだけ、60 秒有効のチケットを発行して渡す。
// 未ログインの場合は middleware がログイン画面へ送る（ログイン後にここへ戻る）。
import { auth } from "@/auth";
import { dashboardsForMember } from "@/lib/dashboards";
import {
  GENBA_APP_KEY,
  buildGenbaTicket,
  genbaSsoTarget,
  getGenbaSsoSecret,
  handoffPage,
  messagePage,
  signGenbaTicket,
} from "@/lib/genba-sso";
import { findMember } from "@/lib/members";
import { isRole } from "@/lib/roles";

export const dynamic = "force-dynamic";

function html(body: string, status: number): Response {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      // チケットを含むページをブラウザや中継サーバーに残さない
      "Cache-Control": "no-store",
    },
  });
}

const FORBIDDEN_PAGE = messagePage(
  "このアカウントでは開けません",
  "ゲンバキャリアの管理画面を開く権限がありません。必要な場合は、役員にメンバー管理の「ログインできるサイト」で追加を依頼してください。",
);

export async function GET(): Promise<Response> {
  const session = await auth();
  const sessionUser = session?.user;
  if (!sessionUser?.email || !isRole(sessionUser.role) || sessionUser.mustChange) {
    return html(messagePage("ログインが必要です", "ハブにログインしてから、もう一度お試しください。"), 401);
  }

  // セッションの内容ではなく、いまのメンバー情報で判定する（DB を直接読む。キャッシュは使わない）。
  // セッションの内容は最長 5 分古いことがある（無効化・権限変更の反映は 5 分ごと。lib/member-status.ts）。
  // 公開サービスの管理者権限を渡す場面なので、発行のたびに「いまも有効か・いまも権限があるか」を確かめる。
  const user = await findMember(sessionUser.email);
  if (!user || user.mustChangePassword) return html(FORBIDDEN_PAGE, 403);

  // ハブのカードに出るかどうかと同じ判定（「ログインできるサイト」のチェック、または役割）
  const allowed = dashboardsForMember(user.role, user.allow).some((d) => d.key === GENBA_APP_KEY);
  if (!allowed) return html(FORBIDDEN_PAGE, 403);

  const secret = getGenbaSsoSecret();
  if (!secret) {
    return html(
      messagePage(
        "連携の設定が完了していません",
        "ゲンバキャリアとの連携用の設定（GENBACAREER_SSO_SECRET）がハブに入っていません。設定が済むまでは、ゲンバキャリアの管理画面のログイン画面から直接ログインしてください。",
      ),
      503,
    );
  }

  const ticket = await signGenbaTicket(
    buildGenbaTicket({ email: user.email, name: user.name || user.email, role: user.role }),
    secret,
  );
  return html(handoffPage(genbaSsoTarget(), ticket), 200);
}
