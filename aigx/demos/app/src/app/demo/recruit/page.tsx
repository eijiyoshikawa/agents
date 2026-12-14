import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Badge, Card, Estimate, Hidden, Table } from "@/components/ui";
import { decrypt } from "@/core/crypto";
import { jpDateTime } from "@/core/format";
import { record, requireCtx } from "@/core/guard";
import { can } from "@/core/rbac";
import { recruitData, SAMPLE_CSV, SOURCES, STATUSES } from "@/demos/recruit/data";
import { minutesToNotice, noticeRate } from "@/demos/recruit/logic";
import { ImportBox } from "./ImportBox";

const TONE = { 新規: "red", 連絡済み: "blue", 面接設定: "purple", 採用: "green", 見送り: "gray", 他社求人へ紹介: "amber" } as const;

export default async function Recruit() {
  const ctx = await requireCtx();
  const { applicants, notices } = recruitData();
  const pii = can(ctx.role, "view_pii");
  const list = [...applicants].sort((a, b) => b.appliedAt.localeCompare(a.appliedAt));
  record(ctx, "閲覧", "応募管理", "応募者一覧");
  return (
    <Shell ctx={ctx} active="recruit" title="#5 人材・採用 応募管理"
      lead="LINE・求人サイト・自社ホームページの応募を1か所に集め、5分以内に担当へ通知。合わない応募者は紹介先の求人へ振り分けます。">
      <div className="grid gap-3 sm:grid-cols-4">
        <Kpi label="応募（今週）" value={`${applicants.length}件`} />
        <Kpi label="5分以内に通知" value={`${Math.round(noticeRate(applicants) * 100)}%`} />
        <Kpi label="未対応（新規）" value={`${applicants.filter((a) => a.status === "新規").length}件`} />
        <Kpi label="経路" value={`${SOURCES.length}種類を集約`} />
      </div>
      <Card title="応募者">
        <Table head={["応募日時", "経路", "氏名", "希望", "電話", "通知まで", "状態", ""]}>
          {list.map((a) => {
            const min = minutesToNotice(a);
            return (
              <tr key={a.id}>
                <td className="px-2 py-2 text-xs">{jpDateTime(a.appliedAt)}</td>
                <td className="px-2 py-2"><Badge>{a.source}</Badge></td>
                <td className="px-2 py-2 font-medium">{a.name}（{a.age}）</td>
                <td className="px-2 py-2 text-xs">{a.wishTitle}・{a.wishArea}</td>
                <td className="px-2 py-2 text-xs">{pii ? decrypt(a.phone) : <Hidden label="非表示" />}</td>
                <td className="px-2 py-2"><Badge tone={min <= 5 ? "green" : "red"}>{min}分</Badge></td>
                <td className="px-2 py-2"><Badge tone={TONE[a.status]}>{a.status}</Badge></td>
                <td className="px-2 py-2"><Link href={`/demo/recruit/${a.id}`} className="text-xs underline">開く</Link></td>
              </tr>
            );
          })}
        </Table>
        <p className="mt-2 text-xs text-muted">状態：{STATUSES.join(" → ")}</p>
      </Card>
      {can(ctx.role, "edit") && (
        <Card title="応募の取り込み（LINE・求人サイトの書き出しを貼るだけ）">
          <ImportBox sample={SAMPLE_CSV} />
          {notices.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm">
              {notices.slice(0, 6).map((n, i) => (
                <li key={i} className="flex gap-2"><Badge tone="green">通知</Badge><span className="text-xs text-muted">{jpDateTime(n.at)}</span>{n.text}</li>
              ))}
              <li className="text-xs text-muted">※デモのため、実際の通知（LINE・メール）は送っていません。</li>
            </ul>
          )}
        </Card>
      )}
      <Card title="採用業務の削減（目安）">
        <Estimate items={[
          { label: "応募の転記・集約", value: "月 約8時間 → ほぼ0", basis: "月40件×4経路。1件12分の手入力をなくす" },
          { label: "最初の連絡までの時間", value: "半日 → 5分以内", basis: "通知を自動化。夜間・休日は翌朝の一番に" },
          { label: "要約と連絡文", value: "1件15分 → 3分", basis: "AIの下書きを確認して送る" },
        ]} />
        <p className="mt-2 text-xs text-muted">※実績ではなく、上記の前提で計算した目安です。</p>
      </Card>
    </Shell>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="grow-in rounded-lg border border-line bg-white p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}
