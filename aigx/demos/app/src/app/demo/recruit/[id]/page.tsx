import Link from "next/link";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { Badge, btn, Card, Hidden, input } from "@/components/ui";
import { decrypt } from "@/core/crypto";
import { jpDateTime } from "@/core/format";
import { record, requireCtx } from "@/core/guard";
import { can } from "@/core/rbac";
import { JOBS, recruitData, STATUSES } from "@/demos/recruit/data";
import { matchJobs, minutesToNotice } from "@/demos/recruit/logic";
import { setStatus } from "../actions";
import { SummaryAi } from "./SummaryAi";

export default async function ApplicantPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireCtx();
  const { id } = await params;
  const a = recruitData().applicants.find((x) => x.id === id);
  if (!a) notFound();
  const pii = can(ctx.role, "view_pii");
  const matches = matchJobs(a, JOBS);
  record(ctx, "閲覧", "応募者", a.id);
  return (
    <Shell ctx={ctx} active="recruit" title={`${a.name}（${a.age}歳）`} lead={`${a.source}から ${jpDateTime(a.appliedAt)} に応募／${minutesToNotice(a)}分後に担当へ通知`}>
      <Link href="/demo/recruit" className="no-print text-sm underline">← 応募者の一覧</Link>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="応募内容">
          <dl className="grid grid-cols-[7em_1fr] gap-y-1 text-sm">
            <dt className="text-muted">希望</dt><dd>{a.wishTitle}・{a.wishArea}・年収{a.wishSalary}万円</dd>
            <dt className="text-muted">資格</dt><dd>{a.licenses.join("・") || "なし"}</dd>
            <dt className="text-muted">経験</dt><dd>{a.experience}</dd>
            <dt className="text-muted">電話</dt><dd>{pii ? decrypt(a.phone) : <Hidden />}</dd>
            <dt className="text-muted">メール</dt><dd>{pii ? decrypt(a.email) : <Hidden />}</dd>
            <dt className="text-muted">状態</dt><dd><Badge>{a.status}</Badge></dd>
          </dl>
          {can(ctx.role, "edit") && (
            <form action={setStatus} className="mt-4 flex flex-wrap items-end gap-2 text-sm">
              <input type="hidden" name="id" value={a.id} />
              <label>状態<select name="status" defaultValue={a.status} className={input}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
              <label>求人<select name="jobId" defaultValue={a.jobId ?? ""} className={input}>
                <option value="">（未定）</option>
                {JOBS.map((j) => <option key={j.id} value={j.id}>{j.company}／{j.title}</option>)}
              </select></label>
              <button className={btn}>保存</button>
            </form>
          )}
        </Card>
        <Card title="合いそうな求人（自社＋紹介先）">
          {matches.length === 0 && <p className="text-sm text-muted">条件が合う求人がありません。</p>}
          <ul className="space-y-2">
            {matches.map((m) => (
              <li key={m.job.id} className="rounded border border-line p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={m.job.own ? "blue" : "amber"}>{m.job.own ? "自社求人" : "紹介先の求人"}</Badge>
                  <span className="font-medium">{m.job.company}／{m.job.title}</span>
                  <span className="text-xs text-muted">相性 {m.score}点</span>
                </div>
                <p className="mt-1 text-xs text-muted">{m.reasons.join("・")}／{m.job.area}・年収{m.job.salaryMin}〜{m.job.salaryMax}万円</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Card title="AIで要約と最初の連絡文">
        <SummaryAi key={ctx.role} id={a.id} canUseAi={can(ctx.role, "use_ai")} />
      </Card>
    </Shell>
  );
}
