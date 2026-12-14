"use server";
import { revalidatePath } from "next/cache";
import { runAI, type AiResult } from "@/core/ai";
import { record, requireAction } from "@/core/guard";
import { estateData, INQ_STATUSES, NOW, PROPERTIES, type InqStatus } from "@/demos/realestate/data";
import { propose } from "@/demos/realestate/logic";
import { REPLY_SYSTEM, replyPrompt, sampleReply } from "@/demos/realestate/prompts";

export async function draftReply(id: string): Promise<AiResult> {
  const ctx = await requireAction("use_ai");
  const q = estateData().inquiries.find((x) => x.id === id);
  if (!q) throw new Error("問い合わせが見つかりません");
  const proposals = propose(q, PROPERTIES);
  return runAI(ctx, {
    feature: "反響への返信文と物件提案",
    system: REPLY_SYSTEM,
    prompt: replyPrompt(q, proposals),
    sample: sampleReply(q, proposals),
    names: [q.name],
  });
}

export async function markReplied(formData: FormData) {
  const ctx = await requireAction("edit");
  const id = String(formData.get("id"));
  const status = String(formData.get("status") ?? "返信済み") as InqStatus;
  if (!INQ_STATUSES.includes(status)) throw new Error("状態が正しくありません");
  const data = estateData();
  data.inquiries = data.inquiries.map((q) => (q.id === id ? { ...q, status, repliedAt: q.repliedAt ?? NOW } : q));
  record(ctx, "反響の状態を変更", id, status);
  revalidatePath("/demo/realestate", "layout");
}
