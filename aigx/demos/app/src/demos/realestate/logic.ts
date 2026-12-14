import type { Inquiry, Property } from "./data";

export type Proposal = { property: Property; score: number; reasons: string[] };

/** 問い合わせの条件で自社在庫（空室）を並べる。問い合わせ物件が埋まっていても代わりを出せる */
export function propose(q: Pick<Inquiry, "wishArea" | "budgetMax" | "layouts" | "pet" | "propertyId">, stock: Property[], top = 3): Proposal[] {
  return stock
    .filter((p) => p.vacant && p.id !== q.propertyId)
    .filter((p) => p.rent + p.fee <= q.budgetMax * 1.05)
    .filter((p) => !q.pet || p.petOk)
    .map((p) => {
      const reasons: string[] = [];
      let score = 0;
      if (p.area === q.wishArea) { score += 3; reasons.push("希望エリア"); }
      if (q.layouts.includes(p.layout)) { score += 2; reasons.push(`間取り ${p.layout}`); }
      if (q.pet && p.petOk) { score += 2; reasons.push("ペット可"); }
      if (p.rent + p.fee <= q.budgetMax) { score += 1; reasons.push("予算内"); } else reasons.push("予算を少し超える");
      if (p.walkMin <= 7) { score += 1; reasons.push(`駅徒歩${p.walkMin}分`); }
      return { property: p, score, reasons };
    })
    .sort((a, b) => b.score - a.score || a.property.rent - b.property.rent)
    .slice(0, top);
}

export function minutesSince(fromIso: string, toIso: string): number {
  return Math.max(0, Math.round((new Date(toIso).getTime() - new Date(fromIso).getTime()) / 60_000));
}

export function avgReplyMinutes(list: Inquiry[]): number | null {
  const replied = list.filter((q) => q.repliedAt);
  if (replied.length === 0) return null;
  return Math.round(replied.reduce((n, q) => n + minutesSince(q.receivedAt, q.repliedAt!), 0) / replied.length);
}

export type FollowStep = { day: number; date: string; how: string; what: string };

/** 追客の予定（反響日を起点に、決まった間隔で）。デモでは日付だけ出し、文面はAIが作る */
export function followUpPlan(receivedAt: string): FollowStep[] {
  const steps: [number, string, string][] = [
    [0, "メール／LINE", "即時返信（空室確認・代わりの物件の提案）"],
    [1, "電話", "内見の候補日を確認"],
    [3, "LINE", "条件に合う新着物件のお知らせ"],
    [7, "メール", "条件の見直しの相談（エリア・予算）"],
    [14, "LINE", "引っ越し時期の再確認"],
  ];
  // 日本時間で日付を数える（サーバーがUTCでも日付がずれないように）
  const base = new Date(receivedAt).getTime() + 9 * 3_600_000;
  return steps.map(([day, how, what]) => {
    const d = new Date(base + day * 86_400_000);
    return { day, date: `${d.getUTCMonth() + 1}/${d.getUTCDate()}`, how, what };
  });
}
