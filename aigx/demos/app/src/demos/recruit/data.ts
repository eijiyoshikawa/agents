// 人材・採用デモのサンプル（架空）。応募者の連絡先は暗号化して保存する
import { encrypt } from "@/core/crypto";
import { demoData } from "@/core/store";

export const SOURCES = ["LINE", "求人サイトA", "求人サイトB", "自社ホームページ"] as const;
export type Source = (typeof SOURCES)[number];
export const STATUSES = ["新規", "連絡済み", "面接設定", "採用", "見送り", "他社求人へ紹介"] as const;
export type Status = (typeof STATUSES)[number];

export type Job = { id: string; company: string; own: boolean; title: string; area: string; salaryMin: number; salaryMax: number; licenses: string[]; note: string };

export type Applicant = {
  id: string;
  appliedAt: string;
  notifiedAt: string;
  source: Source;
  name: string;
  age: number;
  phone: string;
  email: string;
  wishTitle: string;
  wishArea: string;
  wishSalary: number;
  licenses: string[];
  experience: string;
  status: Status;
  jobId?: string;
};

export const JOBS: Job[] = [
  { id: "J-01", company: "サンプル建設株式会社", own: true, title: "土木施工管理", area: "サンプル市", salaryMin: 380, salaryMax: 600, licenses: ["2級土木施工管理技士", "1級土木施工管理技士"], note: "公共工事の河川・道路。直行直帰あり" },
  { id: "J-02", company: "サンプル建設株式会社", own: true, title: "重機オペレーター", area: "サンプル市", salaryMin: 330, salaryMax: 480, licenses: ["車両系建設機械", "移動式クレーン"], note: "バックホウ中心。資格取得支援あり" },
  { id: "J-03", company: "サンプル建設株式会社", own: true, title: "現場作業員（未経験可）", area: "サンプル市", salaryMin: 280, salaryMax: 380, licenses: [], note: "未経験から育成。日払い相談可" },
  { id: "J-11", company: "架空土木工業株式会社（紹介先）", own: false, title: "土木施工管理", area: "架空市", salaryMin: 420, salaryMax: 650, licenses: ["1級土木施工管理技士"], note: "人材紹介の求人" },
  { id: "J-12", company: "サンプル舗装株式会社（紹介先）", own: false, title: "舗装工", area: "サンプル町", salaryMin: 300, salaryMax: 420, licenses: [], note: "人材紹介の求人" },
  { id: "J-13", company: "架空設備株式会社（紹介先）", own: false, title: "設備施工管理", area: "架空市", salaryMin: 400, salaryMax: 580, licenses: ["2級管工事施工管理技士"], note: "人材紹介の求人" },
];

type Raw = Omit<Applicant, "id" | "phone" | "email" | "notifiedAt"> & { phone: string; email: string; delayMin: number };

const RAW: Raw[] = [
  { appliedAt: "2026-12-12T09:12:00+09:00", delayMin: 2, source: "求人サイトA", name: "青木 亮", age: 34, phone: "000-1111-0001", email: "aoki@mail.example", wishTitle: "土木施工管理", wishArea: "サンプル市", wishSalary: 480, licenses: ["2級土木施工管理技士"], experience: "道路工事の施工管理5年。写真管理・出来形管理を担当", status: "面接設定", jobId: "J-01" },
  { appliedAt: "2026-12-12T21:40:00+09:00", delayMin: 1, source: "LINE", name: "石井 まなみ", age: 27, phone: "000-1111-0002", email: "ishii@mail.example", wishTitle: "現場作業員", wishArea: "サンプル市", wishSalary: 300, licenses: [], experience: "飲食店のホール4年。体を動かす仕事に挑戦したい", status: "連絡済み", jobId: "J-03" },
  { appliedAt: "2026-12-13T07:55:00+09:00", delayMin: 3, source: "求人サイトB", name: "上田 浩二", age: 46, phone: "000-1111-0003", email: "ueda@mail.example", wishTitle: "重機オペレーター", wishArea: "サンプル町", wishSalary: 420, licenses: ["車両系建設機械", "大型自動車"], experience: "解体現場でバックホウ15年", status: "新規" },
  { appliedAt: "2026-12-13T12:30:00+09:00", delayMin: 2, source: "自社ホームページ", name: "遠藤 翼", age: 39, phone: "000-1111-0004", email: "endo@mail.example", wishTitle: "土木施工管理", wishArea: "架空市", wishSalary: 600, licenses: ["1級土木施工管理技士"], experience: "河川・砂防の施工管理12年。現場代理人経験あり", status: "新規" },
  { appliedAt: "2026-12-13T18:05:00+09:00", delayMin: 4, source: "LINE", name: "大野 さくら", age: 31, phone: "000-1111-0005", email: "ono@mail.example", wishTitle: "設備施工管理", wishArea: "架空市", wishSalary: 450, licenses: ["2級管工事施工管理技士"], experience: "空調設備の施工管理6年", status: "新規" },
];

export const toApplicant = (r: Raw, id: string): Applicant => {
  const { delayMin, phone, email, ...rest } = r;
  const notified = new Date(new Date(r.appliedAt).getTime() + delayMin * 60_000);
  return { ...rest, id, phone: encrypt(phone), email: encrypt(email), notifiedAt: notified.toISOString() };
};

export type RecruitData = { applicants: Applicant[]; notices: { at: string; text: string }[] };

export const recruitData = () =>
  demoData<RecruitData>("recruit", () => ({
    applicants: RAW.map((r, i) => toApplicant(r, `A-${String(i + 1).padStart(3, "0")}`)),
    notices: [],
  }));

export const SAMPLE_CSV = `応募日時,経路,氏名,年齢,電話,メール,希望職種,希望勤務地,希望年収(万円),資格,経験
2026-12-14 08:02,LINE,岡田 健太,29,000-1111-0006,okada@mail.example,現場作業員,サンプル市,320,,建設資材の配送ドライバー3年
2026-12-14 08:15,求人サイトA,片山 由美,42,000-1111-0007,katayama@mail.example,土木施工管理,サンプル市,520,2級土木施工管理技士,上下水道工事の施工管理8年
2026-12-14 08:31,求人サイトB,北村 誠也,52,000-1111-0008,kitamura@mail.example,舗装工,サンプル町,380,,舗装工事20年。ローラー運転可`;
