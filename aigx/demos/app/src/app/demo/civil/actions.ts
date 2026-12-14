"use server";
import { revalidatePath } from "next/cache";
import { runAI, type AiResult } from "@/core/ai";
import { record, requireAction } from "@/core/guard";
import { can } from "@/core/rbac";
import { civilData, PAST_ESTIMATES, PERSON_NAMES, SITES, siteOf, type EstimateItem } from "@/demos/civil/data";
import { draftFromSimilar, findSimilar, reportsFor, totals } from "@/demos/civil/logic";
import { ESTIMATE_SYSTEM, WEEKLY_SYSTEM, estimatePrompt, sampleEstimate, sampleWeekly, weeklyPrompt } from "@/demos/civil/prompts";

const str = (v: FormDataEntryValue | null, max = 300) => String(v ?? "").trim().slice(0, max);

export async function addReport(formData: FormData) {
  const ctx = await requireAction("edit");
  const siteId = str(formData.get("siteId"), 10);
  if (!SITES.some((s) => s.id === siteId)) throw new Error("現場を選んでください");
  const work = str(formData.get("work"));
  if (!work) throw new Error("作業内容を入れてください");
  const data = civilData();
  const id = `R-${String(data.reports.length + 1).padStart(3, "0")}`;
  data.reports = [...data.reports, {
    id, siteId, work,
    date: str(formData.get("date"), 10) || new Date().toISOString().slice(0, 10),
    author: ctx.session.name,
    weather: str(formData.get("weather"), 20) || "晴れ",
    workers: Math.min(99, Math.max(0, Number(formData.get("workers")) || 0)),
    machines: str(formData.get("machines")),
    quantity: str(formData.get("quantity")),
    safety: str(formData.get("safety")),
    photos: str(formData.get("photo")) ? [{ workType: siteOf(siteId).workTypes[0], station: "-", memo: str(formData.get("photo")) }] : [],
  }];
  record(ctx, "日報を登録", siteOf(siteId).name, id);
  revalidatePath("/demo/civil", "layout");
}

export async function generateWeekly(siteId: string, from: string, to: string): Promise<AiResult> {
  const ctx = await requireAction("use_ai");
  const reports = reportsFor(civilData().reports, siteId, from, to);
  if (reports.length === 0) throw new Error("この期間の日報がありません");
  return runAI(ctx, {
    feature: "工事週報の下書き",
    system: WEEKLY_SYSTEM,
    prompt: weeklyPrompt(siteId, reports),
    sample: sampleWeekly(siteId, reports),
    names: PERSON_NAMES,
  });
}

export type EstimateDraft = {
  similar: { id: string; title: string; year: number; client: string; hits: string[] }[];
  baseTitle: string;
  ratio: number;
  items: (Omit<EstimateItem, "unitCost"> & { unitCost?: number })[];
  price: number;
  cost?: number;
  marginRate?: number;
};

export async function draftEstimate(description: string): Promise<EstimateDraft> {
  const ctx = await requireAction("edit");
  const similar = findSimilar(description.slice(0, 1000), PAST_ESTIMATES);
  if (similar.length === 0) throw new Error("似ている過去の工事が見つかりません。工種（側溝・護岸・舗装など）を入れてください");
  const base = similar[0].estimate;
  const { items, ratio } = draftFromSimilar(description, base);
  const t = totals(items);
  const showCost = can(ctx.role, "view_cost");
  record(ctx, "見積の下書き", base.title, `類似 ${similar.length} 件`);
  return {
    similar: similar.map((s) => ({ id: s.estimate.id, title: s.estimate.title, year: s.estimate.year, client: s.estimate.client, hits: s.hits })),
    baseTitle: base.title,
    ratio,
    items: items.map(({ unitCost, ...rest }) => (showCost ? { ...rest, unitCost } : rest)),
    price: t.price,
    ...(showCost ? { cost: t.cost, marginRate: t.marginRate } : {}),
  };
}

export async function explainEstimate(description: string): Promise<AiResult> {
  const ctx = await requireAction("use_ai");
  const similar = findSimilar(description.slice(0, 1000), PAST_ESTIMATES);
  if (similar.length === 0) throw new Error("先に類似工事を探してください");
  const base = similar[0].estimate;
  const { items } = draftFromSimilar(description, base);
  return runAI(ctx, {
    feature: "見積の前提と説明文",
    system: ESTIMATE_SYSTEM,
    prompt: estimatePrompt(description.slice(0, 1000), base, items),
    sample: sampleEstimate(description, base),
    names: PERSON_NAMES,
  });
}
