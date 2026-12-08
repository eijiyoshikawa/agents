import manualsJson from "@/config/manuals.json";

export type Manual = { key: string; title: string; desc: string; url: string };

type Raw = { key: string; title: string; desc: string; urlEnv: string; defaultUrl: string };

function resolveUrl(m: Raw, env: NodeJS.ProcessEnv): string {
  const fromEnv = (env[m.urlEnv] ?? "").trim();
  return fromEnv || m.defaultUrl;
}

/**
 * 全メンバーに出す社内ルール・マニュアル。
 * 役割やメンバー管理の「ログインできるサイト」に関係なく、ログインした全員に表示する。
 * 外部リンクなので https 以外（javascript: など）は表示しない。
 */
export function listManuals(env: NodeJS.ProcessEnv = process.env): Manual[] {
  return (manualsJson.manuals as Raw[])
    .map((m) => ({ key: m.key, title: m.title, desc: m.desc, url: resolveUrl(m, env) }))
    .filter((m) => m.url.startsWith("https://"));
}
