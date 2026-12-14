import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Badge, Card, Estimate, Hidden, Table } from "@/components/ui";
import { man } from "@/core/format";
import { record, requireCtx } from "@/core/guard";
import { can } from "@/core/rbac";
import { allInOneData, TODAY } from "@/demos/allinone/data";
import { byStage, marginRate, overdue, receivable } from "@/demos/allinone/logic";
import { SITES } from "@/demos/civil/data";
import { SummaryButton } from "./SummaryButton";

export default async function AllInOne() {
  const ctx = await requireCtx();
  const { deals, invoices } = allInOneData();
  const cost = can(ctx.role, "view_cost");
  const stages = byStage(deals);
  const od = overdue(invoices, TODAY);
  record(ctx, "閲覧", "全部入り", "ダッシュボード");
  return (
    <Shell ctx={ctx} active="all-in-one" title="#3 土木 全部入り"
      lead="顧客 → 案件 → 見積 → 工事（日報） → 請求・入金 を1つにつなげた形です。LETに頼むとここまで作れる、の上限の見本です。">
      <div className="grid gap-3 sm:grid-cols-4">
        <Kpi label="受注残（施工中）" value={man(stages[2].amount)} />
        <Kpi label="見込み（見積提出）" value={man(stages[1].amount)} />
        <Kpi label="未入金" value={man(receivable(invoices))} />
        <Kpi label="期日を過ぎた未入金" value={`${od.length}件`} alert={od.length > 0} />
      </div>
      <Card title="案件の流れ">
        <div className="grid gap-3 md:grid-cols-4">
          {stages.map((s) => (
            <div key={s.stage} className="rounded border border-line bg-surface p-2">
              <p className="text-xs font-bold">{s.stage}<span className="ml-1 font-normal text-muted">{s.list.length}件・{man(s.amount)}</span></p>
              <ul className="mt-2 space-y-2">
                {s.list.map((d) => (
                  <li key={d.id}>
                    <Link href={`/demo/all-in-one/${d.id}`} className="block rounded border border-line bg-white p-2 text-xs hover:shadow">
                      <p className="font-medium">{d.name}</p>
                      <p className="text-muted">{d.client}／{man(d.amount)}</p>
                      <p className="mt-1">次：{d.nextAction}（{d.due.slice(5).replace("-", "/")}）</p>
                      {cost && <p className="mt-1 text-muted">粗利率 {(marginRate(d) * 100).toFixed(1)}%</p>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="工事の進み具合（#1 の日報から）">
          <Table head={["現場", "進捗（計画）", ""]}>
            {SITES.map((s) => (
              <tr key={s.id}>
                <td className="px-2 py-2">{s.name}</td>
                <td className="px-2 py-2"><Badge tone={s.progress < s.plannedProgress ? "amber" : "green"}>{s.progress}%（{s.plannedProgress}%）</Badge></td>
                <td className="px-2 py-2"><Link href={`/demo/civil/report?site=${s.id}`} className="text-xs underline">週報</Link></td>
              </tr>
            ))}
          </Table>
        </Card>
        <Card title="請求・入金">
          <Table head={["請求", "金額", "期日", "状態"]}>
            {invoices.map((i) => (
              <tr key={i.id}>
                <td className="px-2 py-2 text-xs">{deals.find((d) => d.id === i.dealId)?.name}<br />{i.title}</td>
                <td className="px-2 py-2">{man(i.amount)}</td>
                <td className="px-2 py-2 text-xs">{i.dueAt}</td>
                <td className="px-2 py-2">{i.paid ? <Badge tone="green">入金済み</Badge> : od.includes(i) ? <Badge tone="red">期日超過</Badge> : <Badge>未入金</Badge>}</td>
              </tr>
            ))}
          </Table>
          {!cost && <p className="mt-2 text-xs text-muted"><Hidden label="粗利は責任者以上だけが見られます" /></p>}
        </Card>
      </div>
      <Card title="AIで「今週のまとめ」（社内会議用）">
        <SummaryButton key={ctx.role} canUseAi={can(ctx.role, "use_ai")} />
      </Card>
      <Card title="集計・会議資料の削減（目安）">
        <Estimate items={[
          { label: "月次の集計", value: "月 約6時間 → 約1時間", basis: "案件10件前後。Excelへの転記と粗利・入金の集計" },
          { label: "会議資料", value: "週 約1時間 → 約15分", basis: "AIのまとめを確認して直すだけ" },
          { label: "月にすると", value: "約8時間", basis: "上の2つの合計（社長・事務員）" },
        ]} />
        <p className="mt-2 text-xs text-muted">※実績ではなく、上記の前提で計算した目安です。</p>
      </Card>
    </Shell>
  );
}

function Kpi({ label, value, alert }: { label: string; value: string; alert?: boolean }) {
  return (
    <div className={`grow-in rounded-lg border bg-white p-4 ${alert ? "border-red-300" : "border-line"}`}>
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${alert ? "text-red-700" : ""}`}>{value}</p>
    </div>
  );
}
