import { man } from "@/core/format";
import type { Deal, Invoice } from "./data";
import { byStage, overdue, receivable } from "./logic";

export const WEEKLY_MGMT_SYSTEM = `あなたは土木工事会社の社長を補佐するアシスタントです。
案件・工事の進み具合・請求のデータから、週1回の社内会議で使う「今週のまとめ」を書きます。
次の見出しを使い、各3行以内の箇条書きにしてください。
■数字の要点 ■急いで対応すること（期日・担当つき） ■遅れや危ない兆し ■来週の営業の打ち手`;

export function mgmtPrompt(deals: Deal[], invoices: Invoice[], late: string[], today: string): string {
  const stages = byStage(deals).map((s) => `${s.stage}：${s.list.length}件・${man(s.amount)}`).join("\n");
  const dl = deals.map((d) => `${d.name}（${d.client}）／${d.stage}／次の対応:${d.nextAction}（${d.due}・${d.owner}）`).join("\n");
  const od = overdue(invoices, today).map((i) => `${i.title} ${man(i.amount)} 期日${i.dueAt}`).join("\n") || "なし";
  return `今日：${today}\n\n段階ごと：\n${stages}\n\n案件：\n${dl}\n\n計画より遅れている現場：${late.join("、") || "なし"}\n未入金の合計：${man(receivable(invoices))}\n期日を過ぎた未入金：\n${od}`;
}

export function sampleMgmt(deals: Deal[], invoices: Invoice[], late: string[], today: string): string {
  const s = byStage(deals);
  const soon = [...deals].sort((a, b) => a.due.localeCompare(b.due)).slice(0, 3);
  const od = overdue(invoices, today);
  return `■数字の要点
・施工中 ${s[2].list.length}件（${man(s[2].amount)}）、見積提出 ${s[1].list.length}件（${man(s[1].amount)}）、引合 ${s[0].list.length}件
・未入金の合計 ${man(receivable(invoices))}

■急いで対応すること
${soon.map((d) => `・${d.due} ${d.nextAction}（${d.name}・${d.owner}）`).join("\n")}

■遅れや危ない兆し
${late.length ? late.map((n) => `・${n}：計画より進捗が遅れています`).join("\n") : "・遅れている現場はありません"}
${od.map((i) => `・${i.title}（${man(i.amount)}）が期日 ${i.dueAt} を過ぎて未入金`).join("\n")}

■来週の営業の打ち手
・見積提出中の${s[1].list.length}件に回答確認の連絡
・引合の現地調査を今週中に

（※見本の文章です）`;
}
