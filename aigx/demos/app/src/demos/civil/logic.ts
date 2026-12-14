// 土木デモの計算（AIを使わない部分）。テストできるように純粋な関数にしている
import type { DailyReport, EstimateItem, PastEstimate } from "./data";

export function summarize(reports: DailyReport[]) {
  const days = reports.length;
  const workerDays = reports.reduce((n, r) => n + r.workers, 0);
  const rainDays = reports.filter((r) => r.weather.includes("雨")).length;
  const nearMiss = reports.filter((r) => r.safety.includes("ヒヤリ") && !r.safety.includes("なし")).length;
  return { days, workerDays, rainDays, nearMiss };
}

/** 新しい案件の説明文と、過去見積のキーワードの重なりで、似ている工事を探す */
export function findSimilar(description: string, past: PastEstimate[], top = 3) {
  return past
    .map((e) => {
      const hits = e.keywords.filter((k) => description.includes(k));
      return { estimate: e, score: hits.length, hits };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.estimate.year - a.estimate.year)
    .slice(0, top);
}

export function totals(items: EstimateItem[]) {
  const price = items.reduce((n, i) => n + i.qty * i.unitPrice, 0);
  const cost = items.reduce((n, i) => n + i.qty * i.unitCost, 0);
  return { price, cost, margin: price - cost, marginRate: price ? (price - cost) / price : 0 };
}

export function reportsFor(reports: DailyReport[], siteId: string, from: string, to: string) {
  return reports
    .filter((r) => r.siteId === siteId && r.date >= from && r.date <= to)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** 説明文から「延長◯m」を読み取る */
export function lengthOf(description: string): number | null {
  const m = description.match(/延長\s*(?:約)?\s*(\d+(?:\.\d+)?)\s*m/);
  return m ? Number(m[1]) : null;
}

const SCALES = new Set(["m", "枚", "㎡", "人日", "㎥"]);

/**
 * いちばん似ている過去見積を、延長の比で数量を直して下書きにする（単価は過去のまま）
 */
export function draftFromSimilar(description: string, base: PastEstimate): { items: EstimateItem[]; ratio: number } {
  const len = lengthOf(description);
  const baseLen = base.items.find((i) => i.unit === "m")?.qty;
  const ratio = len && baseLen ? len / baseLen : 1;
  const items = base.items.map((i) => ({
    ...i,
    qty: SCALES.has(i.unit) ? Math.max(1, Math.round(i.qty * ratio)) : i.qty,
  }));
  return { items, ratio };
}
