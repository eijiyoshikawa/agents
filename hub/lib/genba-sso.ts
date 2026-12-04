// ゲンバキャリア管理画面への引き継ぎチケット。
//
// ゲンバキャリアは独自ドメイン（genbacareer.jp）の公開サービスで、共通 Cookie（let_hub・Domain=.let-inc.net）が届かない。
// そこでハブが「ごく短時間だけ有効な署名つきチケット」を発行し、ブラウザ経由でゲンバキャリアへ渡す。
// ゲンバキャリアは署名・期限・宛先・使用済みかどうかを確かめたうえで、自分の管理者セッションを発行する。
//
// - 秘密は専用の GENBACAREER_SSO_SECRET を使う（HUB_SESSION_SECRET は渡さない）。
//   公開サービス側の秘密が漏れても、ほかの社内ダッシュボードの共通 Cookie は偽造できないようにするため。
// - チケットは POST の本文で渡す（URL に載せないので、アクセスログ・履歴・Referer に残らない）。
import { signJson } from "./hub-session";
import type { Role } from "./roles";

/** dashboards.json の key。メンバー管理の「ログインできるサイト」にもこの key で出る */
export const GENBA_APP_KEY = "genbacareer";
/** チケットの宛先。ほかの用途のチケットと取り違えないための印 */
export const GENBA_TICKET_AUDIENCE = "genbacareer-admin";
/** 発行から失効まで（秒）。画面遷移 1 回分だけ持てばよい */
export const GENBA_TICKET_TTL_SECONDS = 60;
export const DEFAULT_GENBA_SSO_TARGET = "https://www.genbacareer.jp/api/admin/hub-login";
/** 短すぎる秘密は総当たりされうるので受け付けない */
const MIN_SECRET_LENGTH = 32;

export type GenbaTicket = {
  v: 1;
  aud: typeof GENBA_TICKET_AUDIENCE;
  email: string;
  name: string;
  role: Role;
  iat: number; // 発行時刻 (unix sec)
  exp: number; // 失効時刻 (unix sec)
  /** 1 回しか使えないようにするための通し番号（ゲンバキャリア側で使用済みを記録する） */
  jti: string;
};

/** 連携用の秘密。未設定・短すぎる場合は null（= 連携は無効） */
export function getGenbaSsoSecret(env: NodeJS.ProcessEnv = process.env): string | null {
  const s = (env.GENBACAREER_SSO_SECRET ?? "").trim();
  return s.length >= MIN_SECRET_LENGTH ? s : null;
}

/** チケットの送り先。https のみ（手元の検証用に http://localhost だけ許す）。不正な値は既定に戻す */
export function genbaSsoTarget(env: NodeJS.ProcessEnv = process.env): string {
  const raw = (env.GENBACAREER_SSO_URL ?? "").trim();
  if (!raw) return DEFAULT_GENBA_SSO_TARGET;
  try {
    const u = new URL(raw);
    const local = u.protocol === "http:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1");
    if (u.protocol === "https:" || local) return u.toString();
  } catch {
    // 下で既定に戻す
  }
  return DEFAULT_GENBA_SSO_TARGET;
}

export function randomJti(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function buildGenbaTicket(
  input: { email: string; name: string; role: Role },
  now: number = Math.floor(Date.now() / 1000),
  jti: string = randomJti(),
): GenbaTicket {
  return {
    v: 1,
    aud: GENBA_TICKET_AUDIENCE,
    email: input.email,
    name: input.name,
    role: input.role,
    iat: now,
    exp: now + GENBA_TICKET_TTL_SECONDS,
    jti,
  };
}

export async function signGenbaTicket(ticket: GenbaTicket, secret: string): Promise<string> {
  return signJson(ticket, secret);
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** チケットを POST で渡すための中継ページ（開いた瞬間に自動で送信する） */
export function handoffPage(target: string, signedTicket: string): string {
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex,nofollow">
<title>ゲンバキャリア管理画面へ移動中…</title>
</head>
<body style="font-family:system-ui,sans-serif;padding:40px;color:#14181b">
<p>ゲンバキャリアの管理画面へ移動しています…</p>
<form id="handoff" method="post" action="${escapeHtml(target)}">
<input type="hidden" name="ticket" value="${escapeHtml(signedTicket)}">
<noscript><button type="submit">管理画面を開く</button></noscript>
</form>
<script>document.getElementById("handoff").submit();</script>
</body>
</html>`;
}

/** 連携できないときに見せる案内ページ */
export function messagePage(title: string, message: string): string {
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex,nofollow">
<title>${escapeHtml(title)}</title>
</head>
<body style="font-family:system-ui,sans-serif;padding:40px;color:#14181b;max-width:640px">
<h1 style="font-size:18px">${escapeHtml(title)}</h1>
<p style="line-height:1.8">${escapeHtml(message)}</p>
<p><a href="/">ハブのトップへ戻る</a></p>
</body>
</html>`;
}
