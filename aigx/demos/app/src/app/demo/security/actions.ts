"use server";
import { runAI, type AiResult } from "@/core/ai";
import { record, requireAction } from "@/core/guard";
import { maskPII } from "@/core/pii";
import { SAMPLE_REPLY } from "@/demos/security/data";

const NAMES = ["山本 健一", "佐々木 美穂", "井上 大輔", "加藤 直樹", "森 由紀子", "サンプル市 建設課"];

export async function previewMask(text: string): Promise<{ text: string; count: number }> {
  const ctx = await requireAction();
  const m = maskPII(text.slice(0, 4000), NAMES);
  record(ctx, "伏せ字の確認", "AIに送る前の処理", `${m.count}件`);
  return { text: m.text, count: m.count };
}

export async function draftReply(text: string): Promise<AiResult> {
  const ctx = await requireAction("use_ai");
  return runAI(ctx, {
    feature: "問い合わせへの返信文",
    system: "あなたは土木工事会社の営業担当のアシスタントです。発注者への丁寧な返信メールを書きます。",
    prompt: text.slice(0, 4000),
    sample: SAMPLE_REPLY,
    names: NAMES,
  });
}
