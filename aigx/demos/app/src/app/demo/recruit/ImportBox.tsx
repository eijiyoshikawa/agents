"use client";
import { useState, useTransition } from "react";
import { btn, input } from "@/components/ui";
import { importCsv } from "./actions";

export function ImportBox({ sample }: { sample: string }) {
  const [text, setText] = useState(sample);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  return (
    <div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} className={`${input} font-mono text-xs`} aria-label="取り込むCSV" />
      <div className="mt-2 flex items-center gap-3">
        <button className={btn} disabled={pending} onClick={() => start(async () => {
          try {
            const r = await importCsv(text);
            setMsg(`${r.added}件を取り込み、担当へ通知しました${r.errors.length ? `（読めない行：${r.errors.join("／")}）` : ""}`);
          } catch (e) { setMsg(e instanceof Error ? e.message : "取り込めませんでした"); }
        })}>{pending ? "取り込み中…" : "取り込む"}</button>
        {msg && <span className="text-sm text-muted">{msg}</span>}
      </div>
    </div>
  );
}
