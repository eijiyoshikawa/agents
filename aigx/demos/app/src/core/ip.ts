// 「決まった場所（IP）からだけ使える」の判定
import { ipAllowlist } from "./config";

export function clientIp(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return headers.get("x-real-ip") ?? "unknown";
}

export type IpDecision = { allowed: boolean; reason?: string };

/**
 * 本番の制限（AIGX_IP_ALLOWLIST）と、デモ用の「外から来たことにする」を合わせて判定する
 */
export function decideIp(ip: string, opts: { demoRestriction: boolean; simulateOutside: boolean }): IpDecision {
  const list = ipAllowlist();
  if (list.length > 0 && !list.includes(ip)) {
    return { allowed: false, reason: "許可されていない場所（IPアドレス）からのアクセスです" };
  }
  if (opts.demoRestriction && opts.simulateOutside) {
    return { allowed: false, reason: "（デモ）許可した事務所の外からのアクセスとして止めました" };
  }
  return { allowed: true };
}
