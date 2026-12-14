import { restoreAudit, setIpRestrictionDemo, setSimulateOutside, tamperAudit } from "@/app/actions";
import { Badge, btn, btnGhost, Card, Hidden, Table } from "@/components/ui";
import { auditEntries, verifyChain } from "@/core/audit";
import { ipAllowlist, IDLE_TIMEOUT_SECONDS } from "@/core/config";
import { decrypt } from "@/core/crypto";
import { jpDateTime, man } from "@/core/format";
import type { Ctx } from "@/core/guard";
import { MAX_FAILURES } from "@/core/limiter";
import { can, PERMISSIONS, permissionsOf, ROLE_LABEL, ROLES, type Permission } from "@/core/rbac";
import { settings } from "@/core/store";
import type { Customer } from "@/demos/security/data";

const PROTECT = [
  "LETが作ったシステムへのログイン（パスワード・失敗回数の制限・自動ログアウト）",
  "役割ごとに見られる画面・項目・操作の制限",
  "誰が・いつ・何をしたかの記録と、記録の書き換えの検知",
  "個人情報の暗号化保存",
  "AIに送る前の個人情報の伏せ字",
  "許可した場所（IP）からだけ使える設定、データのオフライン保管（オプション）",
];
const OUT_OF_SCOPE = [
  "社内ネットワーク全体（Wi-Fi・ルーターなど）",
  "社員のPC・スマートフォン、メール",
  "既存のホームページ、ほかの会社のSaaS",
  "パスワードの使い回しなど、使う人の運用に起因する事故",
];

export function ScopeSection() {
  return (
    <Card title="LETが守る範囲と、守らない範囲" id="scope">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Badge tone="green">守る範囲（作ったシステムに特化）</Badge>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{PROTECT.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
        <div>
          <Badge tone="gray">対象外</Badge>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{OUT_OF_SCOPE.map((t) => <li key={t}>{t}</li>)}</ul>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">どんな対策でも「絶対に破られない」ことはありません。守る範囲を決めて、起きたときに追える状態にします。</p>
      <Architecture />
    </Card>
  );
}

function Architecture() {
  return (
    <figure className="mt-4 overflow-x-auto rounded border border-line bg-surface p-3">
      <svg viewBox="0 0 720 200" className="min-w-[600px]" role="img" aria-label="構成図：事務所の許可したPCから、社内の小型サーバーとLETの管理用PCへつながる">
        <g fontSize="12" fill="#1a1a1a">
          <rect x="10" y="60" width="150" height="80" rx="8" fill="#fff" stroke="#3a5a87" />
          <text x="85" y="92" textAnchor="middle" fontWeight="bold">事務所の許可したPC</text>
          <text x="85" y="112" textAnchor="middle">ログイン＋場所の制限</text>
          <rect x="285" y="40" width="160" height="120" rx="8" fill="#fff" stroke="#3a5a87" strokeWidth="2" />
          <text x="365" y="70" textAnchor="middle" fontWeight="bold">社内の小型サーバー</text>
          <text x="365" y="92" textAnchor="middle">顧客データ（暗号化）</text>
          <text x="365" y="112" textAnchor="middle">操作の記録</text>
          <text x="365" y="132" textAnchor="middle">インターネットに出さない</text>
          <rect x="560" y="10" width="150" height="70" rx="8" fill="#fff" stroke="#9ca3af" />
          <text x="635" y="40" textAnchor="middle" fontWeight="bold">AI（Claude）</text>
          <text x="635" y="60" textAnchor="middle">伏せ字にした文章だけ</text>
          <rect x="560" y="120" width="150" height="70" rx="8" fill="#fff" stroke="#9ca3af" />
          <text x="635" y="150" textAnchor="middle" fontWeight="bold">LETの保守用PC</text>
          <text x="635" y="170" textAnchor="middle">決まった1台だけ</text>
        </g>
        <g stroke="#3a5a87" strokeWidth="2" fill="none">
          <line x1="160" y1="100" x2="285" y2="100" />
          <line x1="445" y1="80" x2="560" y2="45" strokeDasharray="6 4" />
          <line x1="445" y1="130" x2="560" y2="155" />
        </g>
      </svg>
      <figcaption className="mt-1 text-xs text-muted">オフライン保管のオプション構成。今日の画面はクラウド上のデモで、データはすべて架空です。</figcaption>
    </figure>
  );
}

export function RoleSection({ ctx, rows }: { ctx: Ctx; rows: Customer[] }) {
  const pii = can(ctx.role, "view_pii");
  const cost = can(ctx.role, "view_cost");
  return (
    <Card title="権限の分け方" id="roles" aside={<Badge tone="blue">いまの役割：{ROLE_LABEL[ctx.role]}</Badge>}>
      <p className="mb-3 text-sm text-muted">右上の「〇〇で見る」で役割を切り替えると、見える列とできる操作が変わります。</p>
      <Table head={["取引先", "担当者", "電話", "メール", "取引額", "粗利"]}>
        {rows.map((c) => (
          <tr key={c.id}>
            <td className="px-2 py-2">{c.company}</td>
            <td className="px-2 py-2">{c.person}</td>
            <td className="px-2 py-2">{pii ? decrypt(c.phone) : <Hidden />}</td>
            <td className="px-2 py-2">{pii ? decrypt(c.email) : <Hidden />}</td>
            <td className="px-2 py-2">{cost ? man(c.dealAmount) : <Hidden />}</td>
            <td className="px-2 py-2">{cost ? man(c.grossMargin) : <Hidden />}</td>
          </tr>
        ))}
      </Table>
      <PermissionMatrix current={ctx.role} />
    </Card>
  );
}

function PermissionMatrix({ current }: { current: (typeof ROLES)[number] }) {
  const perms = Object.keys(PERMISSIONS) as Permission[];
  return (
    <details className="mt-4">
      <summary className="cursor-pointer text-sm font-bold">役割ごとにできること（一覧）</summary>
      <Table head={["できること", ...ROLES.map((r) => ROLE_LABEL[r])]}>
        {perms.map((p) => (
          <tr key={p}>
            <td className="px-2 py-1.5">{PERMISSIONS[p]}</td>
            {ROLES.map((r) => (
              <td key={r} className={`px-2 py-1.5 text-center ${r === current ? "bg-amber-50" : ""}`}>
                {permissionsOf(r).includes(p) ? "○" : "－"}
              </td>
            ))}
          </tr>
        ))}
      </Table>
    </details>
  );
}

export function CryptoSection({ ctx, rows }: { ctx: Ctx; rows: Customer[] }) {
  const pii = can(ctx.role, "view_pii");
  return (
    <Card title="個人情報の暗号化" id="crypto">
      <p className="mb-3 text-sm text-muted">データベースには読めない形（暗号文）で保存し、権限のある人の画面に出すときだけ元に戻します。</p>
      <Table head={["項目", "保存されている形（データベースの中身）", "画面での表示"]}>
        {rows.slice(0, 2).flatMap((c) => [
          <tr key={`${c.id}-p`}>
            <td className="px-2 py-2">{c.person} の電話</td>
            <td className="break-all px-2 py-2 font-mono text-xs text-muted">{c.phone.slice(0, 64)}…</td>
            <td className="px-2 py-2">{pii ? decrypt(c.phone) : <Hidden />}</td>
          </tr>,
          <tr key={`${c.id}-a`}>
            <td className="px-2 py-2">{c.person} の住所</td>
            <td className="break-all px-2 py-2 font-mono text-xs text-muted">{c.address.slice(0, 64)}…</td>
            <td className="px-2 py-2">{pii ? decrypt(c.address) : <Hidden />}</td>
          </tr>,
        ])}
      </Table>
      <p className="mt-2 text-xs text-muted">方式：AES-256-GCM。鍵はデータとは別の場所（環境変数）で管理します。</p>
    </Card>
  );
}

export function AuditSection({ ctx }: { ctx: Ctx }) {
  if (!can(ctx.role, "view_audit")) {
    return <Card title="操作の記録" id="audit"><Hidden label="操作の記録は管理者だけが見られます" /></Card>;
  }
  const entries = auditEntries();
  const check = verifyChain(entries);
  const recent = [...entries].reverse().slice(0, 25);
  return (
    <Card title="操作の記録（監査ログ）" id="audit"
      aside={check.ok
        ? <Badge tone="green">書き換えなし（{check.checked}件を確認）</Badge>
        : <Badge tone="red">No.{check.brokenAt} で書き換えを検知</Badge>}>
      <p className="mb-3 text-sm text-muted">ログイン・閲覧・変更・出力・AIへの送信をすべて残します。1件ごとに前の記録とつないでいるため、あとから1件でも書き換えると検知できます。</p>
      <Table head={["No.", "日時", "誰が", "役割", "操作", "対象", "内容", ""]}>
        {recent.map((e) => (
          <tr key={e.seq} className={!check.ok && e.seq === check.brokenAt ? "bg-red-50" : ""}>
            <td className="px-2 py-1.5 text-xs">{e.seq}</td>
            <td className="px-2 py-1.5 text-xs">{jpDateTime(e.at)}</td>
            <td className="px-2 py-1.5 text-xs">{e.actor}</td>
            <td className="px-2 py-1.5 text-xs">{e.role}</td>
            <td className="px-2 py-1.5 text-xs">{e.action}</td>
            <td className="px-2 py-1.5 text-xs">{e.target}</td>
            <td className="px-2 py-1.5 text-xs">{e.detail}</td>
            <td className="px-2 py-1.5">
              <form action={tamperAudit}><input type="hidden" name="seq" value={e.seq} />
                <button className="text-xs text-red-700 underline">書き換えてみる</button></form>
            </td>
          </tr>
        ))}
      </Table>
      {!check.ok && (
        <form action={restoreAudit} className="mt-3"><button className={btn}>元に戻す（デモ）</button></form>
      )}
    </Card>
  );
}

export function IpSection({ ctx }: { ctx: Ctx }) {
  const on = settings().ipRestrictionDemo;
  const list = ipAllowlist();
  const admin = can(ctx.role, "manage_security");
  return (
    <Card title="決まった場所（IP）からだけ使える" id="ip" aside={<Badge tone={on ? "green" : "gray"}>デモの制限：{on ? "オン" : "オフ"}</Badge>}>
      <p className="text-sm text-muted">事務所のネットワークなど、許可した場所以外からはログインしていても使えないようにします。</p>
      <p className="mt-2 text-xs text-muted">いまのアクセス元：<span className="font-mono">{ctx.ip}</span>／本番の許可リスト：{list.length ? `${list.length}件設定済み` : "未設定（デモでは使っていません）"}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {admin && (
          <form action={setIpRestrictionDemo}><input type="hidden" name="on" value={on ? "0" : "1"} />
            <button className={btnGhost}>① 制限を{on ? "オフ" : "オン"}にする</button></form>
        )}
        <form action={setSimulateOutside}><input type="hidden" name="on" value="1" />
          <button className={btn} disabled={!on}>② 事務所の外からアクセスしてみる</button></form>
      </div>
      {!admin && <p className="mt-2 text-xs text-muted">制限の切り替えは管理者だけができます。</p>}
    </Card>
  );
}

export function SessionSection() {
  return (
    <Card title="ログインまわり" id="session">
      <ul className="list-disc space-y-1 pl-5 text-sm">
        <li>パスワードは元に戻せない形（scrypt）で保存。画面にもデータにも平文は残りません</li>
        <li>ログインに{MAX_FAILURES}回失敗すると、その場所からは15分間ログインできません（総当たり対策）</li>
        <li>{IDLE_TIMEOUT_SECONDS / 60}分操作がないと自動でログアウト。ログインから10時間で必ず再ログイン</li>
        <li>検索エンジンに載らない設定（noindex）と、ほかのサイトへの埋め込み禁止</li>
      </ul>
    </Card>
  );
}
