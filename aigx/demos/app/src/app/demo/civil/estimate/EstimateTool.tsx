"use client";
import { useState, useTransition } from "react";
import { AiResultView } from "@/components/AiResultView";
import { Badge, btn, btnGhost, Hidden, input, Table } from "@/components/ui";
import type { AiResult } from "@/core/ai";
import { draftEstimate, explainEstimate, type EstimateDraft } from "../actions";

const DEFAULT = "サンプル町 町道C線の側溝修繕。延長約80m、既設側溝を撤去してU型側溝300に入替、舗装復旧あり。片側交互通行。";
const yen = (n: number) => `${Math.round(n).toLocaleString("ja-JP")}円`;

export function EstimateTool({ canEdit, canUseAi }: { canEdit: boolean; canUseAi: boolean }) {
  const [desc, setDesc] = useState(DEFAULT);
  const [draft, setDraft] = useState<EstimateDraft | null>(null);
  const [ai, setAi] = useState<AiResult | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<void>) => start(async () => {
    setError("");
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : "失敗しました"); }
  });

  return (
    <div>
      <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} className={input} aria-label="案件の説明" />
      <div className="mt-2 flex flex-wrap gap-2">
        <button className={btn} disabled={pending || !canEdit} onClick={() => run(async () => { setAi(null); setDraft(await draftEstimate(desc)); })}>① 似ている工事を探して下書き</button>
        <button className={btnGhost} disabled={pending || !draft || !canUseAi} onClick={() => run(async () => setAi(await explainEstimate(desc)))}>② AIで前提・確認事項・説明文を書く</button>
      </div>
      {!canEdit && <p className="mt-1 text-xs text-muted">いまの役割では下書きを作れません。</p>}
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      {draft && <DraftView draft={draft} />}
      {ai && <AiResultView result={ai} />}
    </div>
  );
}

function DraftView({ draft }: { draft: EstimateDraft }) {
  const showCost = draft.cost !== undefined;
  return (
    <div className="grow-in mt-4 space-y-3">
      <div className="text-sm">
        <p className="font-bold">似ている過去の工事</p>
        <ul className="mt-1 space-y-1">
          {draft.similar.map((s, i) => (
            <li key={s.id} className="flex flex-wrap items-center gap-2">
              {i === 0 && <Badge tone="green">根拠にした工事</Badge>}
              <span>{s.title}（{s.year}年・{s.client}）</span>
              <span className="text-xs text-muted">一致：{s.hits.join("・")}</span>
            </li>
          ))}
        </ul>
        <p className="mt-1 text-xs text-muted">数量は延長の比（×{draft.ratio.toFixed(2)}）で換算した概算です。単価は根拠にした工事の実績です。</p>
      </div>
      <Table head={["項目", "数量", "単価", "金額", "原価単価", "粗利"]}>
        {draft.items.map((i) => (
          <tr key={i.name}>
            <td className="px-2 py-1.5">{i.name}</td>
            <td className="px-2 py-1.5">{i.qty.toLocaleString()} {i.unit}</td>
            <td className="px-2 py-1.5">{yen(i.unitPrice)}</td>
            <td className="px-2 py-1.5">{yen(i.qty * i.unitPrice)}</td>
            <td className="px-2 py-1.5">{i.unitCost !== undefined ? yen(i.unitCost) : <Hidden label="非表示" />}</td>
            <td className="px-2 py-1.5">{i.unitCost !== undefined ? yen(i.qty * (i.unitPrice - i.unitCost)) : <Hidden label="非表示" />}</td>
          </tr>
        ))}
      </Table>
      <p className="text-right text-sm">
        合計（直接工事費・税抜）<span className="ml-2 text-lg font-bold">{yen(draft.price)}</span>
        {showCost && <span className="ml-3 text-muted">粗利率 {((draft.marginRate ?? 0) * 100).toFixed(1)}%</span>}
      </p>
    </div>
  );
}
