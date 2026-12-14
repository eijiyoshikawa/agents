import type { Applicant } from "./data";
import type { Match } from "./logic";

export const SUMMARY_SYSTEM = `あなたは建設業専門の採用担当のアシスタントです。応募者の情報と、相性の良い求人の候補から、次の3つを書いてください。
■応募者の要約（3行）
■おすすめの求人と理由（候補の中から。自社求人が合わなければ紹介先の求人をすすめる）
■最初の連絡文（LINEで送る想定。丁寧だが短く、面談の候補日を2つ聞く。150字程度）`;

export function summaryPrompt(a: Applicant, matches: Match[]): string {
  const m = matches.map((x) => `${x.job.company}／${x.job.title}／${x.job.area}／年収${x.job.salaryMin}〜${x.job.salaryMax}万円／理由:${x.reasons.join("・")}`).join("\n") || "（相性の良い求人なし）";
  return `応募者：${a.name}（${a.age}歳）
経路：${a.source}
希望：${a.wishTitle}／${a.wishArea}／年収${a.wishSalary}万円
資格：${a.licenses.join("・") || "なし"}
経験：${a.experience}

求人の候補：
${m}`;
}

export function sampleSummary(a: Applicant, matches: Match[]): string {
  const best = matches[0];
  return `■応募者の要約
・${a.age}歳、希望は${a.wishTitle}（${a.wishArea}）
・経験：${a.experience}
・資格：${a.licenses.join("・") || "なし"}

■おすすめの求人と理由
${best ? `・${best.job.company}の「${best.job.title}」：${best.reasons.join("・")}` : "・合う求人が見つかりません。希望条件を確認してください"}
${best && !best.job.own ? "・自社求人より条件が合うため、紹介先の求人として提案" : ""}

■最初の連絡文
${a.name}様
ご応募ありがとうございます。採用担当でございます。
一度お電話かオンラインで15分ほどお話を伺えますか。
〇日（〇）18時以降、〇日（〇）午前のご都合はいかがでしょうか。

（※見本の文章です）`;
}
