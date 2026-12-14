import { NextResponse, type NextRequest } from "next/server";
import { audit } from "@/core/audit";
import { SESSION_COOKIE } from "@/core/config";
import { clientIp } from "@/core/ip";
import { ROLE_LABEL } from "@/core/rbac";
import { verifySession } from "@/core/session";

export async function POST(req: NextRequest) {
  const s = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (s) {
    audit({ actor: s.name, role: ROLE_LABEL[s.role], action: "ログアウト", target: "-", detail: "", ip: clientIp(req.headers) });
  }
  const res = NextResponse.redirect(new URL("/login", req.url), 303);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
