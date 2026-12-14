import { Shell } from "@/components/Shell";
import { SubNav } from "@/components/SubNav";
import { btnGhost, Card, input } from "@/components/ui";
import { record, requireCtx } from "@/core/guard";
import { can } from "@/core/rbac";
import { civilData, siteOf, SITES } from "@/demos/civil/data";
import { reportsFor, summarize } from "@/demos/civil/logic";
import { Chalkboard } from "../Chalkboard";
import { CIVIL_NAV } from "../nav";
import { WeeklyAi } from "./WeeklyAi";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export default async function Report({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const ctx = await requireCtx();
  const sp = await searchParams;
  const site = siteOf(sp.site ?? "S-01");
  const from = sp.from && DATE.test(sp.from) ? sp.from : "2026-12-07";
  const to = sp.to && DATE.test(sp.to) ? sp.to : "2026-12-13";
  const reports = reportsFor(civilData().reports, site.id, from, to);
  const sum = summarize(reports);
  record(ctx, "閲覧", "工事週報", `${site.name} ${from}〜${to}`);
  return (
    <Shell ctx={ctx} active="civil" title="工事週報をつくる" lead="日報から、発注者に出す週報の下書きを作ります。表の数字は日報から自動集計、文章はAIが下書きします。">
      <SubNav items={CIVIL_NAV} active="/demo/civil/report" />
      <form className="no-print flex flex-wrap items-end gap-2 text-sm">
        <label>現場<select name="site" defaultValue={site.id} className={input}>{SITES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <label>から<input type="date" name="from" defaultValue={from} className={input} /></label>
        <label>まで<input type="date" name="to" defaultValue={to} className={input} /></label>
        <button className={btnGhost}>表示</button>
      </form>
      <Card className="print:shadow-none">
        <div className="border-b-2 border-ink pb-2 text-center">
          <p className="text-xs text-muted">サンプル建設株式会社（架空）</p>
          <h2 className="text-lg font-bold">工 事 週 報</h2>
        </div>
        <table className="mt-3 w-full border-collapse text-sm">
          <tbody>
            {[
              ["工事名", site.name], ["発注者", site.client], ["対象期間", `${from} 〜 ${to}`], ["現場代理人", site.manager],
              ["作業日数／延べ人員", `${sum.days}日／${sum.workerDays}人`], ["雨天日数／ヒヤリハット", `${sum.rainDays}日／${sum.nearMiss}件`],
              ["進捗（計画）", `${site.progress}%（${site.plannedProgress}%）`],
            ].map(([k, v]) => (
              <tr key={k}><th className="w-44 border border-line bg-surface px-2 py-1.5 text-left font-medium">{k}</th><td className="border border-line px-2 py-1.5">{v}</td></tr>
            ))}
          </tbody>
        </table>
        <WeeklyAi key={`${ctx.role}-${site.id}-${from}-${to}`} siteId={site.id} from={from} to={to} hasReports={reports.length > 0}
          canUseAi={can(ctx.role, "use_ai")} canExport={can(ctx.role, "export")} />
        <h3 className="mt-5 text-sm font-bold">写真台帳（抜粋）</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {reports.flatMap((r) => r.photos.map((p, i) => <Chalkboard key={`${r.id}-${i}`} site={site.name} date={r.date} photo={p} size={180} />))}
          {reports.length === 0 && <p className="text-sm text-muted">この期間の日報はありません。</p>}
        </div>
      </Card>
    </Shell>
  );
}
