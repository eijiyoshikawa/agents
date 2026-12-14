"use client";
import { useState, useTransition } from "react";
import { AiResultView } from "@/components/AiResultView";
import { btn, btnGhost, input } from "@/components/ui";
import type { AiResult } from "@/core/ai";
import { draftReply, previewMask } from "./actions";

export function MaskDemo({ initial, canUseAi }: { initial: string; canUseAi: boolean }) {
  const [text, setText] = useState(initial);
  const [masked, setMasked] = useState<{ text: string; count: number } | null>(null);
  const [result, setResult] = useState<AiResult | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<void>) =>
    start(async () => {
      setError("");
      try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : "失敗しました"); }
    });

  return (
    <div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} className={input} aria-label="AIに頼む文章" />
      <div className="mt-2 flex flex-wrap gap-2">
        <button className={btnGhost} disabled={pending} onClick={() => run(async () => setMasked(await previewMask(text)))}>
          ① AIに送る前の形を見る
        </button>
        <button className={btn} disabled={pending || !canUseAi} onClick={() => run(async () => setResult(await draftReply(text)))}>
          ② AIで返信文を作る{pending && "…"}
        </button>
      </div>
      {!canUseAi && <p className="mt-1 text-xs text-muted">いまの役割ではAIを使えません（権限の分け方）。</p>}
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      {masked && (
        <div className="grow-in mt-3 rounded border border-line bg-surface p-3">
          <p className="text-xs font-bold">AIに送られる文章（伏せ字 {masked.count} 件）</p>
          <p className="mt-1 whitespace-pre-wrap text-sm">{masked.text}</p>
          <p className="mt-2 text-xs text-muted">名前・電話・メール・住所は外に出さず、戻ってきた文章の中でだけ元に戻します。</p>
        </div>
      )}
      {result && <AiResultView result={result} />}
    </div>
  );
}
