"use server";
import { revalidatePath } from "next/cache";
import { runAI, type AiResult } from "@/core/ai";
import { encrypt } from "@/core/crypto";
import { record, requireAction } from "@/core/guard";
import { JOBS, recruitData, STATUSES, type Status } from "@/demos/recruit/data";
import { matchJobs, parseCsv } from "@/demos/recruit/logic";
import { SUMMARY_SYSTEM, sampleSummary, summaryPrompt } from "@/demos/recruit/prompts";

export async function importCsv(text: string): Promise<{ added: number; errors: string[] }> {
  const ctx = await requireAction("edit");
  const parsed = parseCsv(text.slice(0, 50_000));
  const data = recruitData();
  const seen = new Set(data.applicants.map((a) => `${a.name}|${a.appliedAt}`));
  const rows = parsed.rows.filter((r) => !seen.has(`${r.name}|${r.appliedAt}`));
  const errors = [...parsed.errors, ...(parsed.rows.length > rows.length ? [`取り込み済みの${parsed.rows.length - rows.length}件は飛ばしました`] : [])];
  const added = rows.map((r, i) => ({
    ...r,
    id: `A-${String(data.applicants.length + i + 1).padStart(3, "0")}`,
    phone: encrypt(r.phone),
    email: encrypt(r.email),
    notifiedAt: new Date(new Date(r.appliedAt).getTime() + 60_000).toISOString(),
    status: "新規" as Status,
  }));
  data.applicants = [...data.applicants, ...added];
  data.notices = [
    ...added.map((a) => ({ at: a.notifiedAt, text: `${a.source}から新しい応募（${a.wishTitle}・${a.wishArea}）→ 採用担当へ通知` })),
    ...data.notices,
  ];
  record(ctx, "応募者を取り込み", "応募管理", `${added.length}件（読めない行 ${errors.length}件）`);
  revalidatePath("/demo/recruit", "layout");
  return { added: added.length, errors };
}

export async function setStatus(formData: FormData) {
  const ctx = await requireAction("edit");
  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as Status;
  if (!STATUSES.includes(status)) throw new Error("状態が正しくありません");
  const jobId = String(formData.get("jobId") ?? "") || undefined;
  if (jobId && !JOBS.some((j) => j.id === jobId)) throw new Error("求人が正しくありません");
  const data = recruitData();
  data.applicants = data.applicants.map((a) => (a.id === id ? { ...a, status, jobId: jobId ?? a.jobId } : a));
  record(ctx, "応募者の状態を変更", id, `${status}${jobId ? `（${jobId}）` : ""}`);
  revalidatePath("/demo/recruit", "layout");
}

export async function summarizeApplicant(id: string): Promise<AiResult> {
  const ctx = await requireAction("use_ai");
  const a = recruitData().applicants.find((x) => x.id === id);
  if (!a) throw new Error("応募者が見つかりません");
  const matches = matchJobs(a, JOBS).slice(0, 3);
  return runAI(ctx, {
    feature: "応募者の要約と最初の連絡文",
    system: SUMMARY_SYSTEM,
    prompt: summaryPrompt(a, matches),
    sample: sampleSummary(a, matches),
    names: [a.name],
  });
}
