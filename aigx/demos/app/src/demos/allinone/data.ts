// 全部入り（土木）のサンプル。#1 の現場・日報とつながっている。すべて架空
import { demoData } from "@/core/store";

export const STAGES = ["引合", "見積提出", "受注・施工中", "完成・請求"] as const;
export type Stage = (typeof STAGES)[number];

export type Deal = {
  id: string; name: string; client: string; stage: Stage; amount: number; cost: number;
  siteId?: string; nextAction: string; due: string; owner: string;
};

export type Invoice = { id: string; dealId: string; title: string; amount: number; issuedAt: string; dueAt: string; paid: boolean };

const DEALS: Deal[] = [
  { id: "D-01", name: "サンプル川 護岸改修工事（その2）", client: "架空県 土木事務所", stage: "受注・施工中", amount: 52_000_000, cost: 44_200_000, siteId: "S-01", nextAction: "出来形の中間検査（日程調整）", due: "2026-12-18", owner: "高橋 誠" },
  { id: "D-02", name: "市道サンプル線 道路改良工事", client: "サンプル市 建設課", stage: "受注・施工中", amount: 38_500_000, cost: 31_600_000, siteId: "S-02", nextAction: "第2回 出来高請求の書類準備", due: "2026-12-20", owner: "中村 拓也" },
  { id: "D-03", name: "サンプル農道 側溝修繕工事", client: "サンプル農業協同組合", stage: "受注・施工中", amount: 6_400_000, cost: 4_800_000, siteId: "S-03", nextAction: "近隣の農家へ工事のお知らせ配布", due: "2026-12-16", owner: "小林 翔" },
  { id: "D-04", name: "サンプル町 町道C線 側溝修繕", client: "サンプル町", stage: "見積提出", amount: 3_150_000, cost: 2_480_000, nextAction: "見積の回答確認（電話）", due: "2026-12-17", owner: "中村 拓也" },
  { id: "D-05", name: "架空市 公園園路改修", client: "架空市", stage: "見積提出", amount: 5_880_000, cost: 4_590_000, nextAction: "入札結果の確認", due: "2026-12-22", owner: "小林 翔" },
  { id: "D-06", name: "サンプル開発 造成地 排水工事", client: "サンプル開発株式会社", stage: "引合", amount: 12_000_000, cost: 9_800_000, nextAction: "現地調査", due: "2026-12-19", owner: "高橋 誠" },
  { id: "D-07", name: "架空ゼネコン 下請 擁壁工", client: "架空ゼネコン株式会社", stage: "引合", amount: 8_500_000, cost: 7_400_000, nextAction: "図面の受領待ち", due: "2026-12-25", owner: "中村 拓也" },
  { id: "D-08", name: "サンプル市 防犯灯基礎工事", client: "サンプル市 建設課", stage: "完成・請求", amount: 2_700_000, cost: 2_050_000, nextAction: "入金確認", due: "2026-12-26", owner: "小林 翔" },
];

const INVOICES: Invoice[] = [
  { id: "I-01", dealId: "D-01", title: "第1回 出来高請求（30%）", amount: 15_600_000, issuedAt: "2026-11-30", dueAt: "2026-12-28", paid: false },
  { id: "I-02", dealId: "D-02", title: "第1回 出来高請求（40%）", amount: 15_400_000, issuedAt: "2026-10-31", dueAt: "2026-11-30", paid: true },
  { id: "I-03", dealId: "D-08", title: "完成請求", amount: 2_700_000, issuedAt: "2026-11-28", dueAt: "2026-12-26", paid: false },
  { id: "I-04", dealId: "D-03", title: "前払金（20%）", amount: 1_280_000, issuedAt: "2026-12-01", dueAt: "2026-12-10", paid: false },
];

export type AllInOneData = { deals: Deal[]; invoices: Invoice[] };

export const allInOneData = () => demoData<AllInOneData>("all-in-one", () => ({ deals: DEALS, invoices: INVOICES }));

/** デモの「今日」（サンプルの日付に合わせて固定） */
export const TODAY = "2026-12-14";
