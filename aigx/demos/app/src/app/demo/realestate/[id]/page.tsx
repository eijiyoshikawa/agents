import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Badge, btn, Card, Hidden, input, Table } from "@/components/ui";
import { decrypt } from "@/core/crypto";
import { jpDateTime } from "@/core/format";
import { record, requireCtx } from "@/core/guard";
import { can } from "@/core/rbac";
import { estateData, INQ_STATUSES, PROPERTIES, propertyOf } from "@/demos/realestate/data";
import { followUpPlan, propose } from "@/demos/realestate/logic";
import { markReplied } from "../actions";
import { ReplyAi } from "./ReplyAi";

const yen = (n: number) => `${n.toLocaleString("ja-JP")}円`;

export default async function InquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireCtx();
  const { id } = await params;
  const q = estateData().inquiries.find((x) => x.id === id);
  if (!q) notFound();
  const asked = propertyOf(q.propertyId);
  const proposals = propose(q, PROPERTIES);
  const pii = can(ctx.role, "view_pii");
  record(ctx, "閲覧", "反響", q.id);
  return (
    <Shell ctx={ctx} active="realestate" title={`${q.name} 様の問い合わせ`} lead={`${q.channel}・${jpDateTime(q.receivedAt)} 受信`}>
      <Link href="/demo/realestate" className="text-sm underline">← 反響の一覧</Link>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="問い合わせ">
          <p className="rounded bg-surface p-3 text-sm">{q.message}</p>
          <dl className="mt-3 grid grid-cols-[7em_1fr] gap-y-1 text-sm">
            <dt className="text-muted">物件</dt><dd>{asked?.name} {asked && (asked.vacant ? <Badge tone="green">空室</Badge> : <Badge tone="red">募集終了</Badge>)}</dd>
            <dt className="text-muted">希望</dt><dd>{q.wishArea}・{q.layouts.join("/")}・上限{yen(q.budgetMax)}・ペット{q.pet ? "あり" : "なし"}・{q.moveIn}</dd>
            <dt className="text-muted">電話</dt><dd>{pii ? decrypt(q.phone) : <Hidden />}</dd>
            <dt className="text-muted">メール</dt><dd>{pii ? decrypt(q.email) : <Hidden />}</dd>
          </dl>
          {can(ctx.role, "edit") && (
            <form action={markReplied} className="mt-4 flex items-end gap-2 text-sm">
              <input type="hidden" name="id" value={q.id} />
              <label>状態<select name="status" defaultValue={q.status === "未返信" ? "返信済み" : q.status} className={input}>{INQ_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
              <button className={btn}>保存</button>
            </form>
          )}
        </Card>
        <Card title="自社在庫からの提案（条件で自動選定）">
          {proposals.length === 0 ? <p className="text-sm text-muted">条件に合う空室がありません。</p> : (
            <ul className="space-y-2">
              {proposals.map((x) => (
                <li key={x.property.id} className="rounded border border-line p-3 text-sm">
                  <p className="font-medium">{x.property.name}<span className="ml-2 text-xs text-muted">{x.property.layout}・{x.property.size}㎡・{x.property.station}徒歩{x.property.walkMin}分</span></p>
                  <p className="text-xs">家賃 {yen(x.property.rent)}＋管理費 {yen(x.property.fee)}／{x.property.features.join("・")}</p>
                  <p className="mt-1 text-xs text-muted">理由：{x.reasons.join("・")}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card title="AIで返信文を作る">
        <ReplyAi key={ctx.role} id={q.id} canUseAi={can(ctx.role, "use_ai")} />
      </Card>
      <Card title="追客の予定（反響日から自動で組みます）">
        <Table head={["日", "方法", "内容"]}>
          {followUpPlan(q.receivedAt).map((s) => (
            <tr key={s.day}><td className="px-2 py-2">{s.date}（{s.day === 0 ? "当日" : `${s.day}日後`}）</td><td className="px-2 py-2">{s.how}</td><td className="px-2 py-2">{s.what}</td></tr>
          ))}
        </Table>
      </Card>
    </Shell>
  );
}
