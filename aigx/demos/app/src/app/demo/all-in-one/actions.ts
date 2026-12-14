"use server";
import { revalidatePath } from "next/cache";
import { runAI, type AiResult } from "@/core/ai";
import { record, requireAction } from "@/core/guard";
import { allInOneData, STAGES, TODAY } from "@/demos/allinone/data";
import { WEEKLY_MGMT_SYSTEM, mgmtPrompt, sampleMgmt } from "@/demos/allinone/prompts";
import { PERSON_NAMES, SITES } from "@/demos/civil/data";


export async function weeklySummary(): Promise<AiResult> {
  const ctx = await requireAction("use_ai");
  const { deals, invoices } = allInOneData();
  const late = SITES.filter((s) => s.progress < s.plannedProgress).map((s) => s.name);
  return runAI(ctx, {
    feature: "社内会議用 今週のまとめ",
    system: WEEKLY_MGMT_SYSTEM,
    prompt: mgmtPrompt(deals, invoices, late, TODAY),
    sample: sampleMgmt(deals, invoices, late, TODAY),
    names: PERSON_NAMES,
  });
}

export async function advanceStage(formData: FormData) {
  const ctx = await requireAction("edit");
  const id = String(formData.get("id"));
  const data = allInOneData();
  const deal = data.deals.find((d) => d.id === id);
  if (!deal) throw new Error("案件が見つかりません");
  const next = STAGES[Math.min(STAGES.indexOf(deal.stage) + 1, STAGES.length - 1)];
  data.deals = data.deals.map((d) => (d.id === id ? { ...d, stage: next } : d));
  record(ctx, "案件の段階を進める", deal.name, `${deal.stage} → ${next}`);
  revalidatePath("/demo/all-in-one", "layout");
}

export async function markPaid(formData: FormData) {
  const ctx = await requireAction("edit");
  const id = String(formData.get("id"));
  const data = allInOneData();
  data.invoices = data.invoices.map((i) => (i.id === id ? { ...i, paid: true } : i));
  record(ctx, "入金を記録", id, "");
  revalidatePath("/demo/all-in-one", "layout");
}
