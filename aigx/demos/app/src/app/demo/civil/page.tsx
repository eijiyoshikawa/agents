import Link from "next/link";
import { Shell } from "@/components/Shell";
import { SubNav } from "@/components/SubNav";
import { Badge, Card, Estimate, Hidden, Table } from "@/components/ui";
import { man } from "@/core/format";
import { record, requireCtx } from "@/core/guard";
import { can } from "@/core/rbac";
import { civilData, SITES } from "@/demos/civil/data";
import { CIVIL_NAV } from "./nav";

export default async function CivilHome() {
  const ctx = await requireCtx();
  const cost = can(ctx.role, "view_cost");
  const reports = civilData().reports;
  record(ctx, "閲覧", "土木デモ", "現場の一覧");
  return (
    <Shell ctx={ctx} active="civil" title="#1 土木 日報・報告書・見積"
      lead="現場の日報を入れるだけで、工事週報と見積の下書きをAIが作ります。今お使いのExcelや写真管理はそのままで、その上に足す形です。">
      <SubNav items={CIVIL_NAV} active="/demo/civil" />
      <Card title="書類仕事の削減（目安）">
        <Estimate items={[
          { label: "工事週報", value: "週 約5.1時間 → 約0.9時間", basis: "3現場×週1回。1件1.7時間→0.3時間（確認・修正のみ）" },
          { label: "見積の下書き", value: "1件 約3時間 → 約1時間", basis: "過去の類似工事を探して数量を直す作業を自動化" },
          { label: "月にすると", value: "約25時間", basis: "週報＋見積月4件。事務員・現場代理人の合計" },
        ]} />
        <p className="mt-2 text-xs text-muted">※実績ではなく、上記の前提で計算した目安です。導入前に御社の実際の時間を一緒に測ります。</p>
      </Card>
      <Card title="現場の一覧">
        <Table head={["現場", "発注者", "工期", "進捗（計画）", "日報", "請負額", "実行予算", ""]}>
          {SITES.map((s) => {
            const late = s.progress < s.plannedProgress;
            return (
              <tr key={s.id}>
                <td className="px-2 py-2 font-medium">{s.name}</td>
                <td className="px-2 py-2">{s.client}</td>
                <td className="px-2 py-2 text-xs">{s.period}</td>
                <td className="px-2 py-2"><Badge tone={late ? "amber" : "green"}>{s.progress}%（{s.plannedProgress}%）</Badge></td>
                <td className="px-2 py-2">{reports.filter((r) => r.siteId === s.id).length}件</td>
                <td className="px-2 py-2">{man(s.amount)}</td>
                <td className="px-2 py-2">{cost ? man(s.budget) : <Hidden />}</td>
                <td className="px-2 py-2"><Link className="text-xs underline" href={`/demo/civil/report?site=${s.id}`}>週報をつくる</Link></td>
              </tr>
            );
          })}
        </Table>
      </Card>
    </Shell>
  );
}
