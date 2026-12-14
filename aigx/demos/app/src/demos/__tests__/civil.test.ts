import { describe, expect, it } from "vitest";
import { PAST_ESTIMATES, type DailyReport } from "../civil/data";
import { draftFromSimilar, findSimilar, lengthOf, reportsFor, summarize, totals } from "../civil/logic";

const r = (o: Partial<DailyReport>): DailyReport => ({ id: "x", date: "2026-12-08", siteId: "S-01", author: "", weather: "晴れ", workers: 5, machines: "", work: "", quantity: "", safety: "ヒヤリなし", photos: [], ...o });

describe("土木の計算", () => {
  it("日報を集計する（雨・ヒヤリ）", () => {
    const s = summarize([r({}), r({ weather: "雨", workers: 3, safety: "ヒヤリ1件（合図）" })]);
    expect(s).toEqual({ days: 2, workerDays: 8, rainDays: 1, nearMiss: 1 });
  });
  it("側溝の案件では側溝の過去工事が先に出る", () => {
    const s = findSimilar("町道の側溝修繕。U型側溝に入替、舗装復旧", PAST_ESTIMATES);
    expect(s[0].estimate.keywords).toContain("側溝");
    expect(s.length).toBeLessThanOrEqual(3);
  });
  it("関係のない説明では何も出ない", () => {
    expect(findSimilar("トンネル照明の更新", PAST_ESTIMATES)).toEqual([]);
  });
  it("延長の比で数量を直し、単価は変えない", () => {
    const base = PAST_ESTIMATES[0];
    expect(lengthOf("延長約80m")).toBe(80);
    const { items, ratio } = draftFromSimilar("延長約80m", base);
    expect(ratio).toBeCloseTo(80 / 95);
    expect(items[1].qty).toBe(80);
    expect(items[1].unitPrice).toBe(base.items[1].unitPrice);
    expect(base.items[1].qty).toBe(95);
  });
  it("合計と粗利", () => {
    const t = totals([{ name: "a", unit: "m", qty: 10, unitPrice: 1000, unitCost: 800 }]);
    expect(t).toEqual({ price: 10000, cost: 8000, margin: 2000, marginRate: 0.2 });
  });
  it("期間と現場で絞る", () => {
    const list = [r({ date: "2026-12-01" }), r({ date: "2026-12-09" }), r({ date: "2026-12-09", siteId: "S-02" })];
    expect(reportsFor(list, "S-01", "2026-12-07", "2026-12-13")).toHaveLength(1);
  });
});
