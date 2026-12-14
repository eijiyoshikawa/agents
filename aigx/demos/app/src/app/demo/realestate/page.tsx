import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Badge, Card, Estimate, Table } from "@/components/ui";
import { jpDateTime } from "@/core/format";
import { record, requireCtx } from "@/core/guard";
import { estateData, NOW, PROPERTIES, propertyOf } from "@/demos/realestate/data";
import { avgReplyMinutes, minutesSince } from "@/demos/realestate/logic";

const TONE = { 未返信: "red", 返信済み: "blue", 内見予約: "purple", 申込: "green", 見送り: "gray" } as const;

export default async function RealEstate() {
  const ctx = await requireCtx();
  const { inquiries } = estateData();
  const list = [...inquiries].sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  const avg = avgReplyMinutes(inquiries);
  record(ctx, "閲覧", "不動産デモ", "反響一覧");
  return (
    <Shell ctx={ctx} active="realestate" title="#4 不動産 反響・追客"
      lead="ポータル・LINE・メールの問い合わせを1か所に集め、AIが返信文と代わりの物件を用意します。反響は早く返すほど内見につながりやすくなります。">
      <div className="grid gap-3 sm:grid-cols-4">
        <Kpi label="未返信" value={`${inquiries.filter((q) => q.status === "未返信").length}件`} alert />
        <Kpi label="平均の初回返信" value={avg === null ? "-" : `${avg}分`} />
        <Kpi label="内見・申込" value={`${inquiries.filter((q) => q.status === "内見予約" || q.status === "申込").length}件`} />
        <Kpi label="空室の在庫" value={`${PROPERTIES.filter((p) => p.vacant).length}室`} />
      </div>
      <Card title="反響（問い合わせ）">
        <Table head={["受信", "経路", "お客様", "問い合わせ物件", "経過・返信", "状態", ""]}>
          {list.map((q) => {
            const waiting = q.status === "未返信" ? minutesSince(q.receivedAt, NOW) : null;
            return (
              <tr key={q.id}>
                <td className="px-2 py-2 text-xs">{jpDateTime(q.receivedAt)}</td>
                <td className="px-2 py-2"><Badge>{q.channel}</Badge></td>
                <td className="px-2 py-2 font-medium">{q.name}</td>
                <td className="px-2 py-2 text-xs">{propertyOf(q.propertyId)?.name}</td>
                <td className="px-2 py-2 text-xs">
                  {waiting !== null ? <Badge tone={waiting > 30 ? "red" : "amber"}>{waiting}分 待たせています</Badge> : `${minutesSince(q.receivedAt, q.repliedAt!)}分で返信`}
                </td>
                <td className="px-2 py-2"><Badge tone={TONE[q.status]}>{q.status}</Badge></td>
                <td className="px-2 py-2"><Link className="text-xs underline" href={`/demo/realestate/${q.id}`}>開く</Link></td>
              </tr>
            );
          })}
        </Table>
      </Card>
      <Card title="反響対応の削減（目安）">
        <Estimate items={[
          { label: "返信文と物件探し", value: "1件 約20分 → 約5分", basis: "在庫から条件に合う物件を探し、文面を作る作業" },
          { label: "初回返信までの時間", value: "数時間 → 数分", basis: "受信と同時に下書きができ、確認して送るだけ" },
          { label: "月にすると", value: "約25時間", basis: "月100件の反響。営業2名分の合計" },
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
