// 採用デモの計算（取り込み・通知までの時間・求人との相性）
import type { Applicant, Job } from "./data";
import { SOURCES, type Source } from "./data";

export type ParsedRow = {
  appliedAt: string; source: Source; name: string; age: number; phone: string; email: string;
  wishTitle: string; wishArea: string; wishSalary: number; licenses: string[]; experience: string;
};

/** 求人サイト・LINEから出したCSVを読む。形が合わない行は理由つきで返す */
export function parseCsv(text: string): { rows: ParsedRow[]; errors: string[] } {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  const rows: ParsedRow[] = [];
  const errors: string[] = [];
  lines.slice(1, 201).forEach((line, i) => {
    const c = line.split(",").map((s) => s.trim());
    if (c.length < 11) return errors.push(`${i + 2}行目：列が足りません`);
    const source = SOURCES.find((s) => s === c[1]);
    const at = new Date(c[0].replace(" ", "T") + "+09:00");
    if (!source) return errors.push(`${i + 2}行目：経路「${c[1]}」は読めません`);
    if (Number.isNaN(at.getTime())) return errors.push(`${i + 2}行目：応募日時が読めません`);
    if (!c[2]) return errors.push(`${i + 2}行目：氏名がありません`);
    rows.push({
      appliedAt: at.toISOString(), source, name: c[2].slice(0, 40), age: Number(c[3]) || 0,
      phone: c[4].slice(0, 20), email: c[5].slice(0, 100), wishTitle: c[6].slice(0, 40), wishArea: c[7].slice(0, 40),
      wishSalary: Number(c[8]) || 0, licenses: c[9] ? c[9].split("・").map((s) => s.trim()).filter(Boolean) : [],
      experience: c.slice(10).join(",").slice(0, 300),
    });
  });
  return { rows, errors };
}

export function minutesToNotice(a: Pick<Applicant, "appliedAt" | "notifiedAt">): number {
  return Math.round((new Date(a.notifiedAt).getTime() - new Date(a.appliedAt).getTime()) / 60_000);
}

export function noticeRate(list: Applicant[]): number {
  if (list.length === 0) return 0;
  return list.filter((a) => minutesToNotice(a) <= 5).length / list.length;
}

export type Match = { job: Job; score: number; reasons: string[] };

/** 職種・勤務地・資格・給与で求人との相性を点数にする（自社求人も紹介先も同じ物差し） */
export function matchJobs(a: Pick<Applicant, "wishTitle" | "wishArea" | "wishSalary" | "licenses">, jobs: Job[]): Match[] {
  return jobs
    .map((job) => {
      const reasons: string[] = [];
      let score = 0;
      if (job.title.includes(a.wishTitle) || a.wishTitle.includes(job.title.replace(/（.*）/, ""))) { score += 3; reasons.push("職種が合う"); }
      if (job.area === a.wishArea) { score += 2; reasons.push("勤務地が合う"); }
      const lic = a.licenses.filter((l) => job.licenses.includes(l));
      if (lic.length) { score += lic.length; reasons.push(`資格（${lic.join("・")}）`); }
      if (a.wishSalary && a.wishSalary >= job.salaryMin && a.wishSalary <= job.salaryMax) { score += 1; reasons.push("給与が範囲内"); }
      return { job, score, reasons };
    })
    .filter((m) => m.score >= 3)
    .sort((x, y) => y.score - x.score);
}
