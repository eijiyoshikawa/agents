// 土木デモのAIへの指示文と、AIが使えないときの見本の文章（データから組み立てる）
import { siteOf, type DailyReport, type EstimateItem, type PastEstimate } from "./data";
import { summarize } from "./logic";

export const WEEKLY_SYSTEM = `あなたは土木工事会社の現場代理人のアシスタントです。
作業日報から、発注者に提出する「工事週報」の本文を書きます。
次の見出しをこの順に使い、各見出しの下は箇条書き3〜5行にしてください。
■今週の作業概要 ■進捗・出来形 ■安全管理 ■天候と工程への影響 ■来週の予定 ■発注者への報告・相談事項
数量は日報にあるものだけを使い、無いものは「要確認」と書いてください。`;

export function reportsAsText(reports: DailyReport[]): string {
  return reports
    .map((r) => `【${r.date}】天候:${r.weather}／人員:${r.workers}名／重機:${r.machines}\n作業:${r.work}\n数量:${r.quantity}\n安全:${r.safety}\n写真:${r.photos.map((p) => `${p.workType} ${p.station} ${p.memo}`).join("、")}`)
    .join("\n\n");
}

export function weeklyPrompt(siteId: string, reports: DailyReport[]): string {
  const s = siteOf(siteId);
  return `工事名：${s.name}\n発注者：${s.client}\n工期：${s.period}\n工種：${s.workTypes.join("、")}\n\n作業日報（${reports.length}日分）：\n${reportsAsText(reports)}`;
}

export function sampleWeekly(siteId: string, reports: DailyReport[]): string {
  const s = siteOf(siteId);
  const sum = summarize(reports);
  const lines = (f: (r: DailyReport) => string) => reports.map((r) => `・${r.date.slice(5).replace("-", "/")} ${f(r) || "記載なし"}`).join("\n");
  return `■今週の作業概要
${lines((r) => r.work)}

■進捗・出来形
${lines((r) => r.quantity)}
・全体の進捗：${s.progress}%（計画 ${s.plannedProgress}%）

■安全管理
${lines((r) => r.safety)}

■天候と工程への影響
・作業日数 ${sum.days}日、延べ人員 ${sum.workerDays}人、雨天 ${sum.rainDays}日
${sum.rainDays ? "・雨天により一部作業を延期。来週に振り替えて対応予定" : "・天候による工程への影響なし"}

■来週の予定
・${s.workTypes[1] ?? s.workTypes[0]}の継続（数量は要確認）
・出来形の確認と写真の整理

■発注者への報告・相談事項
・特記事項なし（要確認）

（※見本の文章です。AIを使うと、日報の内容から文章を組み立て直します）`;
}

export const ESTIMATE_SYSTEM = `あなたは土木工事会社の積算担当のアシスタントです。
新しい案件の説明と、社内の過去の類似工事の見積をもとに、次の3つを書いてください。
■この見積の前提（数量の根拠・過去のどの工事を参考にしたか）
■現地で確認すべきこと（5項目まで）
■発注者への説明文（3〜4文）
金額は与えられた数字だけを使い、新しい単価を作らないでください。`;

export function estimatePrompt(description: string, base: PastEstimate, items: EstimateItem[]): string {
  const lines = items.map((i) => `${i.name}／${i.qty}${i.unit}／単価${i.unitPrice}円`).join("\n");
  return `新しい案件：${description}\n\n参考にした過去の工事：${base.title}（${base.year}年・${base.client}）\n下書きの内訳：\n${lines}`;
}

export function sampleEstimate(description: string, base: PastEstimate): string {
  return `■この見積の前提
・${base.year}年の「${base.title}」の実績単価を使用
・数量は説明文の延長をもとに、過去工事の比率で換算（概算）
・諸経費・現場管理費は含んでいません（要確認）

■現地で確認すべきこと
・既設側溝の寸法・破損の範囲
・舗装復旧の範囲と厚さ
・交通規制の要否と誘導員の人数
・残土・産廃の処分先
・地下埋設物の有無

■発注者への説明文
ご依頼の件（${description.slice(0, 30)}…）について、同種工事の実績単価をもとに概算をお出ししました。
現地確認の結果により数量が変わる可能性があります。確認後に正式なお見積りをお出しいたします。

（※見本の文章です）`;
}
