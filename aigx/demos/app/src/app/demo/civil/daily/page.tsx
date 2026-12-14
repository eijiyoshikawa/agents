import { Shell } from "@/components/Shell";
import { SubNav } from "@/components/SubNav";
import { Card } from "@/components/ui";
import { record, requireCtx } from "@/core/guard";
import { can } from "@/core/rbac";
import { civilData, siteOf, SITES } from "@/demos/civil/data";
import { CIVIL_NAV } from "../nav";
import { DailyForm } from "./DailyForm";
import { Chalkboard } from "../Chalkboard";

export default async function Daily() {
  const ctx = await requireCtx();
  const reports = [...civilData().reports].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  record(ctx, "閲覧", "土木デモ", "作業日報");
  return (
    <Shell ctx={ctx} active="civil" title="作業日報" lead="現場からスマホで入れる想定です。声で入力もできます（対応ブラウザのみ）。">
      <SubNav items={CIVIL_NAV} active="/demo/civil/daily" />
      {can(ctx.role, "edit") && (
        <Card title="日報を入れる">
          <DailyForm sites={SITES.map((s) => ({ id: s.id, name: s.name }))} />
        </Card>
      )}
      <div className="space-y-3">
        {reports.map((r) => (
          <Card key={r.id}>
            <div className="flex flex-wrap items-baseline gap-2 text-sm">
              <span className="font-bold">{r.date}</span>
              <span>{siteOf(r.siteId).name}</span>
              <span className="text-muted">{r.weather}・{r.workers}名・記入 {r.author}</span>
            </div>
            <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[6em_1fr]">
              <dt className="text-muted">作業</dt><dd>{r.work}</dd>
              <dt className="text-muted">数量</dt><dd>{r.quantity || "-"}</dd>
              <dt className="text-muted">重機</dt><dd>{r.machines || "-"}</dd>
              <dt className="text-muted">安全</dt><dd>{r.safety || "-"}</dd>
            </dl>
            {r.photos.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {r.photos.map((p, i) => <Chalkboard key={i} site={siteOf(r.siteId).name} date={r.date} photo={p} />)}
              </div>
            )}
          </Card>
        ))}
      </div>
    </Shell>
  );
}
