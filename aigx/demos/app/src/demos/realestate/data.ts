// 不動産（賃貸仲介・管理）のサンプル。すべて架空。問い合わせ者の連絡先は暗号化して保存
import { encrypt } from "@/core/crypto";
import { demoData } from "@/core/store";

export type Property = {
  id: string; name: string; area: string; station: string; walkMin: number; rent: number; fee: number;
  layout: string; size: number; petOk: boolean; features: string[]; vacant: boolean;
};

export const CHANNELS = ["ポータルA", "ポータルB", "LINE", "メール", "自社ホームページ"] as const;
export const INQ_STATUSES = ["未返信", "返信済み", "内見予約", "申込", "見送り"] as const;
export type InqStatus = (typeof INQ_STATUSES)[number];

export type Inquiry = {
  id: string; receivedAt: string; repliedAt?: string; channel: (typeof CHANNELS)[number]; name: string;
  phone: string; email: string; propertyId: string; message: string;
  wishArea: string; budgetMax: number; layouts: string[]; pet: boolean; moveIn: string; status: InqStatus;
};

export const PROPERTIES: Property[] = [
  { id: "P-01", name: "サンプルハイツ 203", area: "サンプル駅東", station: "サンプル駅", walkMin: 6, rent: 72_000, fee: 4_000, layout: "1LDK", size: 38.5, petOk: false, features: ["2階以上", "独立洗面台", "宅配ボックス"], vacant: false },
  { id: "P-02", name: "架空レジデンス 105", area: "サンプル駅東", station: "サンプル駅", walkMin: 8, rent: 69_000, fee: 3_000, layout: "1LDK", size: 36.2, petOk: true, features: ["ペット可", "駐輪場"], vacant: true },
  { id: "P-03", name: "サンプルコート 402", area: "サンプル駅西", station: "サンプル駅", walkMin: 4, rent: 78_000, fee: 5_000, layout: "1LDK", size: 40.1, petOk: false, features: ["角部屋", "オートロック", "2階以上"], vacant: true },
  { id: "P-04", name: "架空メゾン 201", area: "架空町", station: "架空駅", walkMin: 10, rent: 58_000, fee: 3_000, layout: "1K", size: 25.0, petOk: true, features: ["ペット可", "インターネット無料"], vacant: true },
  { id: "P-05", name: "サンプルテラス 301", area: "サンプル駅東", station: "サンプル駅", walkMin: 9, rent: 88_000, fee: 5_000, layout: "2LDK", size: 55.3, petOk: true, features: ["ペット可", "駐車場あり", "2階以上"], vacant: true },
  { id: "P-06", name: "架空ヒルズ 102", area: "架空町", station: "架空駅", walkMin: 5, rent: 64_000, fee: 4_000, layout: "1LDK", size: 34.0, petOk: false, features: ["オートロック"], vacant: true },
  { id: "P-07", name: "サンプルガーデン 205", area: "サンプル駅西", station: "サンプル駅", walkMin: 12, rent: 70_000, fee: 3_000, layout: "1LDK", size: 41.0, petOk: true, features: ["ペット可", "2階以上", "独立洗面台"], vacant: true },
  { id: "P-08", name: "架空パレス 503", area: "サンプル駅東", station: "サンプル駅", walkMin: 3, rent: 95_000, fee: 6_000, layout: "2LDK", size: 58.0, petOk: false, features: ["タワー", "オートロック", "宅配ボックス"], vacant: true },
];

type Raw = Omit<Inquiry, "id" | "phone" | "email"> & { phone: string; email: string };

const RAW: Raw[] = [
  { receivedAt: "2026-12-14T08:42:00+09:00", channel: "ポータルA", name: "田中 美咲", phone: "000-2222-0001", email: "tanaka@mail.example", propertyId: "P-01", message: "サンプルハイツ203はまだ空いていますか？猫を1匹飼っています。来月中に引っ越したいです。", wishArea: "サンプル駅東", budgetMax: 75_000, layouts: ["1LDK"], pet: true, moveIn: "2027年1月", status: "未返信" },
  { receivedAt: "2026-12-14T07:58:00+09:00", channel: "LINE", name: "鈴木 陽介", phone: "000-2222-0002", email: "suzuki@mail.example", propertyId: "P-08", message: "架空パレス503の内見をしたいです。土日希望です。", wishArea: "サンプル駅東", budgetMax: 100_000, layouts: ["2LDK"], pet: false, moveIn: "2027年2月", status: "未返信" },
  { receivedAt: "2026-12-13T19:20:00+09:00", repliedAt: "2026-12-13T19:31:00+09:00", channel: "ポータルB", name: "伊藤 千尋", phone: "000-2222-0003", email: "ito@mail.example", propertyId: "P-04", message: "初期費用の目安を教えてください。", wishArea: "架空町", budgetMax: 60_000, layouts: ["1K", "1LDK"], pet: true, moveIn: "2027年1月", status: "返信済み" },
  { receivedAt: "2026-12-12T12:05:00+09:00", repliedAt: "2026-12-12T15:40:00+09:00", channel: "自社ホームページ", name: "渡辺 翔太", phone: "000-2222-0004", email: "watanabe@mail.example", propertyId: "P-03", message: "駅近の1LDKを探しています。オートロック希望。", wishArea: "サンプル駅西", budgetMax: 80_000, layouts: ["1LDK"], pet: false, moveIn: "2027年3月", status: "内見予約" },
  { receivedAt: "2026-12-11T22:10:00+09:00", repliedAt: "2026-12-12T10:02:00+09:00", channel: "メール", name: "山口 恵", phone: "000-2222-0005", email: "yamaguchi@mail.example", propertyId: "P-05", message: "大型犬は相談できますか？", wishArea: "サンプル駅東", budgetMax: 90_000, layouts: ["2LDK"], pet: true, moveIn: "2027年2月", status: "返信済み" },
];

export type EstateData = { inquiries: Inquiry[] };

export const estateData = () =>
  demoData<EstateData>("realestate", () => ({
    inquiries: RAW.map((r, i) => ({ ...r, id: `Q-${String(i + 1).padStart(3, "0")}`, phone: encrypt(r.phone), email: encrypt(r.email) })),
  }));

export const propertyOf = (id: string) => PROPERTIES.find((p) => p.id === id);

/** デモの「いま」（サンプルの日時に合わせて固定） */
export const NOW = "2026-12-14T09:10:00+09:00";
