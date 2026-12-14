"use client";
import { useState } from "react";
import type { AiResult } from "@/core/ai";
import { Badge } from "./ui";

export function AiResultView({ result }: { result: AiResult }) {
  const [showMasked, setShowMasked] = useState(false);
  return (
    <div className="grow-in mt-3 rounded border border-line bg-surface p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        {result.source === "ai" ? <Badge tone="green">AIが作成（下書き）</Badge> : <Badge tone="amber">見本の文章</Badge>}
        <span className="text-muted">{(result.ms / 1000).toFixed(1)}秒</span>
        <span className="text-muted">AIに送る前に伏せ字にした情報：{result.maskedCount}件</span>
        <button type="button" onClick={() => setShowMasked((v) => !v)} className="underline">
          {showMasked ? "閉じる" : "AIに実際に送った内容を見る"}
        </button>
      </div>
      {result.note && <p className="mb-2 text-xs text-amber-800">{result.note}</p>}
      {showMasked && (
        <pre className="mb-3 max-h-60 overflow-auto whitespace-pre-wrap rounded bg-white p-3 text-xs text-muted">{result.maskedPrompt}</pre>
      )}
      <div className="whitespace-pre-wrap text-sm leading-7">{result.text}</div>
      <p className="mt-3 text-xs text-muted">※AIの下書きです。内容は担当者が確認してから使います。</p>
    </div>
  );
}
