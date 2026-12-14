"use client";
import { useState, useTransition } from "react";
import { AiResultView } from "@/components/AiResultView";
import { btn } from "@/components/ui";
import type { AiResult } from "@/core/ai";
import { draftReply } from "../actions";

export function ReplyAi({ id, canUseAi }: { id: string; canUseAi: boolean }) {
  const [result, setResult] = useState<AiResult | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <div>
      <button className={btn} disabled={pending || !canUseAi} onClick={() => start(async () => {
        setError("");
        try { setResult(await draftReply(id)); } catch (e) { setError(e instanceof Error ? e.message : "作れませんでした"); }
      })}>{pending ? "AIが作っています…" : "返信文を作る（代わりの物件つき）"}</button>
      {!canUseAi && <p className="mt-1 text-xs text-muted">いまの役割ではAIを使えません。</p>}
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      {result && <AiResultView result={result} />}
    </div>
  );
}
