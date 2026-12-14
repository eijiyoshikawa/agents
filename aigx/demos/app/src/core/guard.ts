// サーバー側の入口チェック。各ページ・各操作の先頭で呼ぶ
import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SIMULATE_OUTSIDE_COOKIE } from "./config";
import { clientIp, decideIp } from "./ip";
import { can, ROLE_LABEL, type Permission, type Role } from "./rbac";
import { effectiveRole, verifySession, type Session } from "./session";
import { settings } from "./store";
import { audit } from "./audit";

export type Ctx = { session: Session; role: Role; ip: string };

export async function currentCtx(): Promise<Ctx | null> {
  const jar = await cookies();
  const session = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const ip = clientIp(await headers());
  return { session, role: effectiveRole(session), ip };
}

/** ログインと場所（IP）を確かめる。permission を渡すと権限も確かめる */
export async function requireCtx(permission?: Permission): Promise<Ctx> {
  const ctx = await currentCtx();
  if (!ctx) redirect("/login");
  const jar = await cookies();
  const decision = decideIp(ctx.ip, {
    demoRestriction: settings().ipRestrictionDemo,
    simulateOutside: jar.get(SIMULATE_OUTSIDE_COOKIE)?.value === "1",
  });
  if (!decision.allowed) redirect("/blocked");
  if (permission && !can(ctx.role, permission)) redirect("/forbidden");
  return ctx;
}

/** Server Action 用：画面遷移ではなくエラーで止める */
export async function requireAction(permission?: Permission): Promise<Ctx> {
  const ctx = await currentCtx();
  if (!ctx) throw new Error("ログインが切れました。もう一度ログインしてください");
  if (permission && !can(ctx.role, permission)) {
    record(ctx, "権限なしで操作しようとした", permission, "拒否");
    throw new Error(`この操作は「${ROLE_LABEL[ctx.role]}」ではできません`);
  }
  return ctx;
}

export function record(ctx: Ctx, action: string, target: string, detail = ""): void {
  audit({
    actor: ctx.session.name,
    role: ROLE_LABEL[ctx.role],
    action,
    target,
    detail,
    ip: ctx.ip,
  });
}
