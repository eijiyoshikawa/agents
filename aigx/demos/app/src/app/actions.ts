"use server";
// 全デモ共通の操作（役割の切替・アクセス制限のデモ・記録の改ざん体験・サンプルの初期化）
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { restoreTampered, tamperForDemo } from "@/core/audit";
import { SESSION_COOKIE, SIMULATE_OUTSIDE_COOKIE } from "@/core/config";
import { sessionCookieOptions } from "@/core/cookie";
import { record, requireAction } from "@/core/guard";
import { isRole, ROLE_LABEL } from "@/core/rbac";
import { signSession } from "@/core/session";
import { resetDemoData, settings } from "@/core/store";

export async function setViewAs(formData: FormData) {
  const ctx = await requireAction();
  if (ctx.session.role !== "admin") throw new Error("管理者だけが切り替えられます");
  const v = formData.get("role");
  const viewAs = isRole(v) && v !== "admin" ? v : undefined;
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await signSession({ ...ctx.session, viewAs }), sessionCookieOptions());
  record(ctx, "表示する役割を切替", "画面", viewAs ? ROLE_LABEL[viewAs] : "管理者に戻す");
  revalidatePath("/", "layout");
}

export async function setIpRestrictionDemo(formData: FormData) {
  const ctx = await requireAction("manage_security");
  const on = formData.get("on") === "1";
  settings().ipRestrictionDemo = on;
  record(ctx, "アクセス場所の制限（デモ）", "設定", on ? "オン" : "オフ");
  revalidatePath("/demo/security");
}

export async function setSimulateOutside(formData: FormData) {
  const ctx = await requireAction();
  const on = formData.get("on") === "1";
  const jar = await cookies();
  if (on) jar.set(SIMULATE_OUTSIDE_COOKIE, "1", { httpOnly: true, sameSite: "strict", path: "/", maxAge: 600 });
  else jar.delete(SIMULATE_OUTSIDE_COOKIE);
  record(ctx, on ? "事務所の外からのアクセスを再現" : "再現を終了", "デモ", "");
  redirect(on ? "/demo/security" : "/demo/security#ip");
}

export async function tamperAudit(formData: FormData) {
  const ctx = await requireAction("view_audit");
  tamperForDemo(Number(formData.get("seq")));
  revalidatePath("/demo/security");
  void ctx;
}

export async function restoreAudit() {
  const ctx = await requireAction("view_audit");
  restoreTampered();
  record(ctx, "書き換えた記録を元に戻す（デモ）", "操作の記録", "");
  revalidatePath("/demo/security");
}

export async function resetDemo(formData: FormData) {
  const ctx = await requireAction("edit");
  const key = String(formData.get("key") ?? "");
  resetDemoData(key);
  record(ctx, "サンプルを初期状態に戻す", key, "");
  revalidatePath(`/demo/${key}`, "layout");
}
