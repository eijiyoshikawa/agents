// セキュリティ版のサンプル（架空）。個人情報の列は暗号化して保存する
import { encrypt } from "@/core/crypto";
import { demoData } from "@/core/store";

export type Customer = {
  id: string;
  company: string;
  person: string;
  /** 以下3つは暗号化して保存 */
  phone: string;
  email: string;
  address: string;
  dealAmount: number;
  grossMargin: number;
};

const RAW = [
  ["C-001", "サンプル市 建設課", "山本 健一", "000-0000-0101", "yamamoto@city-sample.example", "〒000-0001 サンプル市中央1-1"],
  ["C-002", "架空県 土木事務所", "佐々木 美穂", "000-0000-0102", "sasaki@pref-sample.example", "〒000-0002 架空県北町2-3"],
  ["C-003", "サンプル開発株式会社", "井上 大輔", "000-0000-0103", "inoue@dev-sample.example", "〒000-0003 サンプル市東3-5"],
  ["C-004", "架空ゼネコン株式会社", "加藤 直樹", "000-0000-0104", "kato@genecon-sample.example", "〒000-0004 架空市西4-7"],
  ["C-005", "サンプル農業協同組合", "森 由紀子", "000-0000-0105", "mori@ja-sample.example", "〒000-0005 サンプル町南5-9"],
] as const;

const AMOUNTS: [number, number][] = [
  [38_500_000, 0.18], [52_000_000, 0.15], [12_800_000, 0.22], [27_300_000, 0.12], [6_400_000, 0.25],
];

function seed(): Customer[] {
  return RAW.map(([id, company, person, phone, email, address], i) => ({
    id, company, person,
    phone: encrypt(phone),
    email: encrypt(email),
    address: encrypt(address),
    dealAmount: AMOUNTS[i][0],
    grossMargin: Math.round(AMOUNTS[i][0] * AMOUNTS[i][1]),
  }));
}

export const customers = () => demoData("security", seed);

export const SAMPLE_INQUIRY = `サンプル市 建設課の山本 健一様（電話 000-0000-0101、yamamoto@city-sample.example）から、
〒000-0001 サンプル市中央1-1 付近の側溝修繕について、来週中に現地を見て概算を出してほしいと連絡がありました。
担当は井上 大輔さんに相談済みです。返信のメール文を作ってください。`;

export const SAMPLE_REPLY = `山本 健一様

いつもお世話になっております。サンプル建設の担当でございます。
側溝修繕の件、ご連絡ありがとうございます。

来週中に現地を確認させていただき、その結果をもとに概算をお出しいたします。
現地確認の候補日を、以下からお選びいただけますでしょうか。
・〇月〇日（〇）午前
・〇月〇日（〇）午後
・〇月〇日（〇）終日

当日は、側溝の延長・破損の範囲・交通規制の要否を確認いたします。
ご不明な点がございましたら、お気軽にお申し付けください。

（※見本の文章です）`;
