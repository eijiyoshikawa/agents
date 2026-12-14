import { describe, expect, it } from "vitest";
import { PROPERTIES } from "../realestate/data";
import { avgReplyMinutes, followUpPlan, propose } from "../realestate/logic";
import { byStage, marginRate, overdue, receivable } from "../allinone/logic";

describe("不動産の計算", () => {
  const q = { wishArea: "サンプル駅東", budgetMax: 75_000, layouts: ["1LDK"], pet: true, propertyId: "P-01" };
  it("ペットあり・予算内・空室だけを、希望エリア優先で出す", () => {
    const p = propose(q, PROPERTIES);
    expect(p[0].property.id).toBe("P-02");
    expect(p.every((x) => x.property.petOk && x.property.vacant && x.property.id !== "P-01")).toBe(true);
    expect(p.every((x) => x.property.rent + x.property.fee <= 75_000 * 1.05)).toBe(true);
  });
  it("追客は当日・1・3・7・14日後", () => {
    const plan = followUpPlan("2026-12-14T08:42:00+09:00");
    expect(plan.map((s) => s.day)).toEqual([0, 1, 3, 7, 14]);
    expect(plan.map((s) => s.date)).toEqual(["12/14", "12/15", "12/17", "12/21", "12/28"]);
  });
  it("平均の初回返信", () => {
    expect(avgReplyMinutes([{ receivedAt: "2026-12-14T08:00:00Z", repliedAt: "2026-12-14T08:10:00Z" }, { receivedAt: "2026-12-14T08:00:00Z", repliedAt: "2026-12-14T08:30:00Z" }] as never)).toBe(20);
    expect(avgReplyMinutes([])).toBeNull();
  });
});

describe("全部入りの計算", () => {
  it("段階ごとの件数と金額・粗利率・期日超過", () => {
    const deals = [{ stage: "引合", amount: 100, cost: 80 }, { stage: "引合", amount: 50, cost: 40 }] as never[];
    expect(byStage(deals)[0]).toMatchObject({ stage: "引合", amount: 150 });
    expect(marginRate({ amount: 100, cost: 80 })).toBeCloseTo(0.2);
    const inv = [{ paid: false, dueAt: "2026-12-10", amount: 10 }, { paid: true, dueAt: "2026-12-01", amount: 5 }, { paid: false, dueAt: "2026-12-20", amount: 7 }] as never[];
    expect(overdue(inv, "2026-12-14")).toHaveLength(1);
    expect(receivable(inv)).toBe(17);
  });
});
