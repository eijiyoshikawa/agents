// 土木（20〜30人規模）のサンプル。すべて架空
import { demoData } from "@/core/store";

export type Site = {
  id: string;
  name: string;
  client: string;
  period: string;
  amount: number;
  /** 実行予算（原価）。責任者以上だけが見られる */
  budget: number;
  progress: number;
  plannedProgress: number;
  manager: string;
  workTypes: string[];
};

export type PhotoMemo = { workType: string; station: string; memo: string };

export type DailyReport = {
  id: string;
  date: string;
  siteId: string;
  author: string;
  weather: string;
  workers: number;
  machines: string;
  work: string;
  quantity: string;
  safety: string;
  photos: PhotoMemo[];
};

export type EstimateItem = { name: string; unit: string; qty: number; unitPrice: number; unitCost: number };
export type PastEstimate = { id: string; title: string; year: number; client: string; keywords: string[]; items: EstimateItem[] };

export const SITES: Site[] = [
  { id: "S-01", name: "サンプル川 護岸改修工事（その2）", client: "架空県 土木事務所", period: "2026/10/01〜2027/03/15", amount: 52_000_000, budget: 44_200_000, progress: 46, plannedProgress: 50, manager: "高橋 誠", workTypes: ["床掘", "護岸ブロック積", "根固めブロック", "仮設（大型土のう）"] },
  { id: "S-02", name: "市道サンプル線 道路改良工事", client: "サンプル市 建設課", period: "2026/09/01〜2027/01/31", amount: 38_500_000, budget: 31_600_000, progress: 64, plannedProgress: 60, manager: "中村 拓也", workTypes: ["路盤工", "U型側溝", "アスファルト舗装", "区画線"] },
  { id: "S-03", name: "サンプル農道 側溝修繕工事", client: "サンプル農業協同組合", period: "2026/12/01〜2027/02/28", amount: 6_400_000, budget: 4_800_000, progress: 18, plannedProgress: 20, manager: "小林 翔", workTypes: ["既設側溝撤去", "U型側溝", "舗装復旧"] },
];

const REPORTS: Omit<DailyReport, "id">[] = [
  { date: "2026-12-08", siteId: "S-01", author: "高橋 誠", weather: "晴れ", workers: 7, machines: "バックホウ0.45㎥ 1台、クローラクレーン 1台", work: "No.12〜No.14 床掘、護岸ブロック据付 18個", quantity: "護岸ブロック 18個／床掘 約95㎥", safety: "KY：吊り荷の下に入らない。ヒヤリハットなし", photos: [{ workType: "床掘", station: "No.13", memo: "床掘完了、基面高さ確認" }, { workType: "護岸ブロック積", station: "No.12+10", memo: "ブロック据付状況" }] },
  { date: "2026-12-09", siteId: "S-01", author: "高橋 誠", weather: "曇り", workers: 7, machines: "バックホウ0.45㎥ 1台、クローラクレーン 1台", work: "護岸ブロック据付 22個、裏込め材投入", quantity: "護岸ブロック 22個／裏込め 約30㎥", safety: "KY：法面の転落防止。仮設手すり点検済み", photos: [{ workType: "護岸ブロック積", station: "No.13+5", memo: "裏込め材の投入状況" }] },
  { date: "2026-12-10", siteId: "S-01", author: "高橋 誠", weather: "雨（午後中止）", workers: 5, machines: "バックホウ0.45㎥ 1台", work: "午前のみ大型土のう補修。午後は降雨のため中止", quantity: "大型土のう補修 6袋", safety: "KY：増水時は即退避。水位を2時間ごとに確認", photos: [{ workType: "仮設（大型土のう）", station: "No.14", memo: "降雨前の土のう補修" }] },
  { date: "2026-12-11", siteId: "S-01", author: "高橋 誠", weather: "晴れ", workers: 8, machines: "バックホウ0.45㎥ 1台、クローラクレーン 1台", work: "護岸ブロック据付 24個、根固めブロック 6個", quantity: "護岸ブロック 24個／根固め 6個", safety: "KY：クレーン旋回範囲の立入禁止。ヒヤリ1件（合図の聞き漏れ）", photos: [{ workType: "根固めブロック", station: "No.14+8", memo: "根固めブロック設置状況" }] },
  { date: "2026-12-12", siteId: "S-01", author: "高橋 誠", weather: "晴れ", workers: 7, machines: "バックホウ0.45㎥ 1台", work: "No.15 床掘、出来形測定（No.12〜No.14）", quantity: "床掘 約60㎥", safety: "KY：重機と人の接触防止。誘導員配置", photos: [{ workType: "床掘", station: "No.15", memo: "床掘状況" }, { workType: "護岸ブロック積", station: "No.12〜14", memo: "出来形測定（天端高・延長）" }] },
  { date: "2026-12-09", siteId: "S-02", author: "中村 拓也", weather: "曇り", workers: 6, machines: "モーターグレーダ 1台、タイヤローラ 1台", work: "下層路盤 敷均し・転圧 L=60m", quantity: "下層路盤 約420㎡", safety: "KY：片側交互通行の誘導。通行人の動線確保", photos: [{ workType: "路盤工", station: "No.5〜No.8", memo: "下層路盤 転圧状況" }] },
  { date: "2026-12-10", siteId: "S-02", author: "中村 拓也", weather: "雨", workers: 4, machines: "バックホウ0.25㎥ 1台", work: "U型側溝据付 L=24m（降雨のため舗装は延期）", quantity: "U型側溝300 24m", safety: "KY：滑りやすい足元。長靴・手袋の確認", photos: [{ workType: "U型側溝", station: "No.6", memo: "側溝据付・通り確認" }] },
  { date: "2026-12-11", siteId: "S-02", author: "中村 拓也", weather: "晴れ", workers: 6, machines: "バックホウ0.25㎥ 1台", work: "U型側溝据付 L=36m、蓋掛け", quantity: "U型側溝300 36m", safety: "KY：吊り具の点検。ヒヤリなし", photos: [{ workType: "U型側溝", station: "No.7〜No.8", memo: "蓋掛け完了" }] },
  { date: "2026-12-11", siteId: "S-03", author: "小林 翔", weather: "晴れ", workers: 4, machines: "バックホウ0.1㎥ 1台、ダンプ2t 1台", work: "既設側溝撤去 L=18m、産廃搬出", quantity: "撤去 18m", safety: "KY：農作業車両との接触防止。誘導員1名", photos: [{ workType: "既設側溝撤去", station: "起点+0〜18", memo: "撤去前の状況" }] },
];

export type CivilData = { reports: DailyReport[] };

export const civilData = () =>
  demoData<CivilData>("civil", () => ({ reports: REPORTS.map((r, i) => ({ ...r, id: `R-${String(i + 1).padStart(3, "0")}` })) }));

export const PAST_ESTIMATES: PastEstimate[] = [
  { id: "E-2024-07", title: "サンプル町道A線 側溝改修工事", year: 2024, client: "サンプル町", keywords: ["側溝", "U型側溝", "撤去", "舗装復旧", "町道"], items: [
    { name: "既設側溝撤去", unit: "m", qty: 95, unitPrice: 4_800, unitCost: 3_600 },
    { name: "U型側溝300 据付", unit: "m", qty: 95, unitPrice: 21_500, unitCost: 17_200 },
    { name: "側溝蓋 設置", unit: "枚", qty: 190, unitPrice: 3_900, unitCost: 3_100 },
    { name: "舗装復旧（t=5cm）", unit: "㎡", qty: 140, unitPrice: 6_200, unitCost: 4_700 },
    { name: "交通誘導員", unit: "人日", qty: 18, unitPrice: 19_000, unitCost: 16_000 },
  ] },
  { id: "E-2025-02", title: "架空市 市道B線 排水施設修繕", year: 2025, client: "架空市", keywords: ["側溝", "排水", "集水桝", "舗装復旧", "市道"], items: [
    { name: "既設側溝撤去", unit: "m", qty: 60, unitPrice: 5_100, unitCost: 3_800 },
    { name: "U型側溝300 据付", unit: "m", qty: 60, unitPrice: 22_800, unitCost: 18_000 },
    { name: "集水桝 設置", unit: "箇所", qty: 3, unitPrice: 86_000, unitCost: 68_000 },
    { name: "舗装復旧（t=5cm）", unit: "㎡", qty: 85, unitPrice: 6_500, unitCost: 5_000 },
    { name: "交通誘導員", unit: "人日", qty: 12, unitPrice: 19_500, unitCost: 16_500 },
  ] },
  { id: "E-2025-09", title: "サンプル川 護岸補修工事", year: 2025, client: "架空県", keywords: ["護岸", "ブロック", "根固め", "河川", "床掘"], items: [
    { name: "床掘", unit: "㎥", qty: 420, unitPrice: 2_900, unitCost: 2_100 },
    { name: "護岸ブロック積", unit: "㎡", qty: 260, unitPrice: 24_000, unitCost: 19_500 },
    { name: "根固めブロック", unit: "個", qty: 40, unitPrice: 68_000, unitCost: 55_000 },
    { name: "大型土のう", unit: "袋", qty: 80, unitPrice: 9_800, unitCost: 7_600 },
  ] },
  { id: "E-2023-11", title: "サンプル地区 農道舗装工事", year: 2023, client: "サンプル農業協同組合", keywords: ["農道", "舗装", "路盤", "側溝"], items: [
    { name: "下層路盤（t=15cm）", unit: "㎡", qty: 600, unitPrice: 2_300, unitCost: 1_700 },
    { name: "アスファルト舗装（t=5cm）", unit: "㎡", qty: 600, unitPrice: 4_900, unitCost: 3_800 },
    { name: "U型側溝240 据付", unit: "m", qty: 40, unitPrice: 17_800, unitCost: 14_000 },
  ] },
  { id: "E-2025-05", title: "架空市 公園園路改修工事", year: 2025, client: "架空市", keywords: ["園路", "舗装", "縁石", "公園"], items: [
    { name: "既設舗装撤去", unit: "㎡", qty: 300, unitPrice: 1_900, unitCost: 1_400 },
    { name: "インターロッキング舗装", unit: "㎡", qty: 300, unitPrice: 11_500, unitCost: 9_000 },
    { name: "縁石 設置", unit: "m", qty: 120, unitPrice: 7_400, unitCost: 5_800 },
  ] },
];

export const PERSON_NAMES = ["高橋 誠", "中村 拓也", "小林 翔", ...SITES.map((s) => s.client)];

export const siteOf = (id: string) => SITES.find((s) => s.id === id) ?? SITES[0];
