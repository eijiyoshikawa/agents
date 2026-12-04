// POST /api/session/member-status — middleware（Edge）からの「このメンバーはいまも有効か」の問い合わせに答える。
// ブラウザ向けではない。AUTH_SECRET で署名された 30 秒有効の問い合わせだけを受け付け、回答にも署名する。
// DB はキャッシュを通さず直接読む（無効化・削除・権限変更を、次の確認で確実に反映するため）。
import { checkMember } from "@/lib/members";
import { memberStatusSecret, signVerdict, verifyStatusRequest } from "@/lib/member-status";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function json(body: unknown, status: number): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request): Promise<Response> {
  const secret = memberStatusSecret();
  const now = Math.floor(Date.now() / 1000);
  const bearer = /^Bearer (\S+)$/.exec(req.headers.get("authorization") ?? "")?.[1];
  const asked = secret ? await verifyStatusRequest(bearer, secret, now) : null;
  if (!secret || !asked) return json({ ok: false, error: "認証が必要です" }, 401);
  const check = await checkMember(asked.email, asked.name);
  // 個人を特定する値は出さない（障害に気づくための記録）
  if (check.status === "unknown") console.warn("[hub] メンバーの有効確認: DB を読めませんでした（ログインは維持）");
  return json({ ok: true, verdict: await signVerdict(asked, check, secret, now) }, 200);
}
