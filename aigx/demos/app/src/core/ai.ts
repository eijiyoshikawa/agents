// AI呼び出しの共通部分。①個人情報を伏せ字 ②Claude（時間で打ち切り）③失敗時は見本の文章 ④操作の記録
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { hasAiKey } from "./config";
import { maskPII, unmaskPII } from "./pii";
import { record, type Ctx } from "./guard";

export const AI_MODEL = "claude-opus-5-5";
const TIMEOUT_MS = 40_000;

export type AiRequest = {
  feature: string;
  system: string;
  prompt: string;
  /** AIが使えないときに出す見本の文章（必ず「見本」と表示される） */
  sample: string;
  /** 伏せ字にする氏名・社名など */
  names?: string[];
  maxTokens?: number;
};

export type AiResult = {
  text: string;
  source: "ai" | "sample";
  note?: string;
  maskedPrompt: string;
  maskedCount: number;
  ms: number;
};

const SYSTEM_SUFFIX = `
- 入力の［氏名1］［電話1］などは伏せ字です。そのまま使い、推測で埋めないでください。
- 事実が入力に無いことは書かず、「要確認」と書いてください。
- 日本語で、ビジネス文書として自然に書いてください。`;

async function callClaude(req: AiRequest, maskedPrompt: string): Promise<string> {
  const client = new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 0 });
  const res = await client.beta.messages.create({
    model: AI_MODEL,
    max_tokens: req.maxTokens ?? 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low" },
    system: req.system + SYSTEM_SUFFIX,
    messages: [{ role: "user", content: maskedPrompt }],
  });
  if (res.stop_reason === "refusal") throw new Error("AIが回答を控えました");
  const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
  if (!text) throw new Error("AIから文章が返りませんでした");
  return text;
}

export async function runAI(ctx: Ctx, req: AiRequest): Promise<AiResult> {
  const started = Date.now();
  const masked = maskPII(req.prompt, req.names);
  record(ctx, "AIに送信", req.feature, `伏せ字 ${masked.count} 件・${masked.text.length} 文字`);
  if (!hasAiKey()) {
    return done(req.sample, "sample", "AIの鍵が未設定のため、見本の文章を表示しています");
  }
  try {
    const text = await callClaude(req, masked.text);
    return done(unmaskPII(text, masked.map), "ai");
  } catch (e) {
    const reason = e instanceof Error ? e.message : "不明なエラー";
    record(ctx, "AIの応答なし→見本を表示", req.feature, reason.slice(0, 120));
    return done(req.sample, "sample", "AIの応答が得られなかったため、見本の文章を表示しています");
  }

  function done(text: string, source: AiResult["source"], note?: string): AiResult {
    return { text, source, note, maskedPrompt: masked.text, maskedCount: masked.count, ms: Date.now() - started };
  }
}
