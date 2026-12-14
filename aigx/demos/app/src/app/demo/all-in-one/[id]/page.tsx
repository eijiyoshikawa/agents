import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Badge, btn, Card, Hidden, Table } from "@/components/ui";
import { man } from "@/core/format";
import { record, requireCtx } from "@/core/guard";
import { can } from "@/core/rbac";
import { allInOneData, STAGES } from "@/demos/allinone/data";
import { marginRate } from "@/demos/allinone/logic";
import { civilData, siteOf } from "@/demos/civil/data";
import { advanceStage, markPaid } from "../actions";

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireCtx();
  const { id } = await params;
  const { deals, invoices } = allInOneData();
  const d = deals.find((x) => x.id === id);
  if (!d) notFound();
  const site = d.siteId ? siteOf(d.siteId) : null;
  const reports = d.siteId ? civilData().reports.filter((r) => r.siteId === d.siteId) : [];
  const inv = invoices.filter((i) => i.dealId === d.id);
  const edit = can(ctx.role, "edit");
  record(ctx, "閲覧", "案件", d.id);
  return (
    <Shell ctx={ctx} active="all-in-one" title={d.name} lead={`${d.client}／担当 ${d.owner}`}>
      <Link href="/demo/all-in-one" className="text-sm underline">← 全体に戻る</Link>
      <Card title="段階">
        <ol className="flex flex-wrap gap-2 text-sm">
          {STAGES.map((s) => <li key={s}><Badge tone={s === d.stage ? "blue" : "gray"}>{s}</Badge></li>)}
        </ol>
        <p className="mt-3 text-sm">次の対応：{d.nextAction}（{d.due}）</p>
        {edit && d.stage !== STAGES[STAGES.length - 1] && (
          <form action={advanceStage} className="mt-3"><input type="hidden" name="id" value={d.id} /><button className={btn}>次の段階へ進める</button></form>
        )}
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="金額">
          <dl className="grid grid-cols-[7em_1fr] gap-y-1 text-sm">
            <dt className="text-muted">請負額</dt><dd>{man(d.amount)}</dd>
            <dt className="text-muted">実行予算</dt><dd>{can(ctx.role, "view_cost") ? man(d.cost) : <Hidden />}</dd>
            <dt className="text-muted">粗利率</dt><dd>{can(ctx.role, "view_cost") ? `${(marginRate(d) * 100).toFixed(1)}%` : <Hidden />}</dd>
          </dl>
        </Card>
        <Card title="工事（#1 とつながっています）">
          {site ? (
            <div className="text-sm">
              <p>進捗 {site.progress}%（計画 {site.plannedProgress}%）・日報 {reports.length}件</p>
              <div className="mt-2 flex gap-3">
                <Link href="/demo/civil/daily" className="underline">日報を見る</Link>
                <Link href={`/demo/civil/report?site=${site.id}`} className="underline">週報をつくる</Link>
              </div>
            </div>
          ) : <p className="text-sm text-muted">まだ工事は始まっていません。見積は <Link href="/demo/civil/estimate" className="underline">見積の下書き</Link> で作れます。</p>}
        </Card>
      </div>
      <Card title="請求・入金">
        {inv.length === 0 ? <p className="text-sm text-muted">請求はまだありません。</p> : (
          <Table head={["請求", "金額", "発行", "期日", "状態"]}>
            {inv.map((i) => (
              <tr key={i.id}>
                <td className="px-2 py-2">{i.title}</td>
                <td className="px-2 py-2">{man(i.amount)}</td>
                <td className="px-2 py-2 text-xs">{i.issuedAt}</td>
                <td className="px-2 py-2 text-xs">{i.dueAt}</td>
                <td className="px-2 py-2">
                  {i.paid ? <Badge tone="green">入金済み</Badge> : edit
                    ? <form action={markPaid}><input type="hidden" name="id" value={i.id} /><button className="text-xs underline">入金を記録</button></form>
                    : <Badge>未入金</Badge>}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </Shell>
  );
}
