"use client";
import { useState, useTransition } from "react";
import { AiResultView } from "@/components/AiResultView";
import { btn, btnGhost } from "@/components/ui";
import type { AiResult } from "@/core/ai";
import { generateWeekly } from "../actions";

export function WeeklyAi(props: { siteId: string; from: string; to: string; hasReports: boolean; canUseAi: boolean; canExport: boolean }) {
  const [result, setResult] = useState<AiResult | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="mt-4">
      <div className="no-print flex flex-wrap gap-2">
        <button className={btn} disabled={pending || !props.hasReports || !props.canUseAi}
          onClick={() => start(async () => {
            setError("");
            try { setResult(await generateWeekly(props.siteId, props.from, props.to)); }
            catch (e) { setError(e instanceof Error ? e.message : "作れませんでした"); }
          })}>
          {pending ? "AIが日報を読んでいます…" : "AIで本文の下書きを作る"}
        </button>
        {result && props.canExport && <button className={btnGhost} onClick={() => window.print()}>印刷・PDFにする</button>}
      </div>
      {!props.canUseAi && <p className="mt-1 text-xs text-muted">いまの役割ではAIを使えません。</p>}
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      {result && <AiResultView result={result} />}
    </div>
  );
}
