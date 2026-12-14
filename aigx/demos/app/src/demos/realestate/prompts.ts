import { propertyOf, type Inquiry } from "./data";
import type { Proposal } from "./logic";

export const REPLY_SYSTEM = `あなたは賃貸仲介会社の営業担当のアシスタントです。ポータルサイトやLINEの問い合わせに、すぐ送る返信文を書きます。
- 問い合わせ物件の空室状況に正直に答える（埋まっていれば、代わりの候補をすすめる）
- 候補物件は与えられたものだけを使い、家賃・条件を勝手に変えない
- 内見の候補日を2つ聞く
- LINEなら200字程度、メールなら400字程度。最後に担当者名の代わりに「（担当）」と書く`;

const yen = (n: number) => `${n.toLocaleString("ja-JP")}円`;

export function replyPrompt(q: Inquiry, proposals: Proposal[]): string {
  const asked = propertyOf(q.propertyId);
  const list = proposals.map((x) => `${x.property.name}（${x.property.layout}・${x.property.size}㎡・${x.property.station}徒歩${x.property.walkMin}分・家賃${yen(x.property.rent)}＋管理費${yen(x.property.fee)}・${x.property.features.join("／")}）理由:${x.reasons.join("・")}`).join("\n");
  return `経路：${q.channel}
お客様：${q.name}
問い合わせ物件：${asked ? `${asked.name}（${asked.vacant ? "空室" : "申込が入り募集終了"}・ペット${asked.petOk ? "可" : "不可"}）` : "不明"}
本文：${q.message}
希望：${q.wishArea}／上限${yen(q.budgetMax)}／${q.layouts.join("・")}／ペット${q.pet ? "あり" : "なし"}／入居${q.moveIn}

代わりの候補：
${list || "なし"}`;
}

export function sampleReply(q: Inquiry, proposals: Proposal[]): string {
  const asked = propertyOf(q.propertyId);
  const status = asked?.vacant ? `${asked.name}は現在ご案内可能です。` : `申し訳ございません、${asked?.name ?? "お問い合わせの物件"}は先日お申込みが入り、募集を終了いたしました。`;
  const props = proposals.map((x, i) => `${i + 1}. ${x.property.name}（${x.property.layout}・家賃${yen(x.property.rent)}・${x.property.station}徒歩${x.property.walkMin}分）…${x.reasons.join("・")}`).join("\n");
  return `${q.name}様

お問い合わせありがとうございます。
${status}
ご希望の条件（${q.wishArea}・${q.layouts.join("/")}${q.pet ? "・ペット可" : ""}）で、近い物件をお探ししました。

${props || "（条件に合う物件は、入り次第ご連絡します）"}

ご内見は、〇日（〇）・〇日（〇）でご都合はいかがでしょうか。

（担当）
（※見本の文章です）`;
}
