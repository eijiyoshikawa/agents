import { describe, expect, it } from "vitest";
import { JOBS, SAMPLE_CSV } from "../recruit/data";
import { matchJobs, minutesToNotice, noticeRate, parseCsv } from "../recruit/logic";

describe("採用の計算", () => {
  it("サンプルCSVを3件読める", () => {
    const { rows, errors } = parseCsv(SAMPLE_CSV);
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(3);
    expect(rows[1]).toMatchObject({ source: "求人サイトA", wishTitle: "土木施工管理", licenses: ["2級土木施工管理技士"] });
  });
  it("経路や日時が読めない行は理由つきで外す", () => {
    const { rows, errors } = parseCsv("見出し\nあした,電話,山田,30,a,b,c,d,1,,e\n2026-12-14 08:00,FAX,山田,30,a,b,c,d,1,,e\n短い,行");
    expect(rows).toHaveLength(0);
    expect(errors).toHaveLength(3);
  });
  it("通知までの分数と5分以内の割合", () => {
    const a = { appliedAt: "2026-12-14T08:00:00+09:00", notifiedAt: "2026-12-14T08:03:00+09:00" };
    const b = { appliedAt: "2026-12-14T08:00:00+09:00", notifiedAt: "2026-12-14T08:10:00+09:00" };
    expect(minutesToNotice(a)).toBe(3);
    expect(noticeRate([a, b] as never)).toBe(0.5);
  });
  it("1級の施工管理は紹介先の高い求人が上に来る", () => {
    const m = matchJobs({ wishTitle: "土木施工管理", wishArea: "架空市", wishSalary: 600, licenses: ["1級土木施工管理技士"] }, JOBS);
    expect(m[0].job.id).toBe("J-11");
    expect(m.map((x) => x.job.id)).toContain("J-01");
  });
  it("自社に合う求人がない人は紹介先だけが出る", () => {
    const m = matchJobs({ wishTitle: "設備施工管理", wishArea: "架空市", wishSalary: 450, licenses: ["2級管工事施工管理技士"] }, JOBS);
    expect(m.every((x) => !x.job.own)).toBe(true);
  });
});
