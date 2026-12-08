import { describe, expect, it } from "vitest";
import { listManuals } from "@/lib/manuals";

describe("社内ルール・マニュアルのリンク", () => {
  const env = {} as unknown as NodeJS.ProcessEnv;

  it("AI運用マニュアルが既定の URL で出る", () => {
    const m = listManuals(env).find((x) => x.key === "ai-manual");
    expect(m?.title).toBe("AI運用マニュアル");
    expect(m?.url).toMatch(/^https:\/\/claude\.ai\/artifact\//);
  });

  it("env があれば URL を上書きする", () => {
    const list = listManuals({ HUB_URL_AI_MANUAL: " https://example.com/manual " } as unknown as NodeJS.ProcessEnv);
    expect(list.find((x) => x.key === "ai-manual")?.url).toBe("https://example.com/manual");
  });

  it("https 以外の URL は表示しない", () => {
    const list = listManuals({ HUB_URL_AI_MANUAL: "javascript:alert(1)" } as unknown as NodeJS.ProcessEnv);
    expect(list.find((x) => x.key === "ai-manual")).toBeUndefined();
  });
});
