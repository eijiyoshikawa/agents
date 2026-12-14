"use client";
import { useRef, useState, useTransition } from "react";
import { btn, btnGhost, input } from "@/components/ui";
import { addReport } from "../actions";

type SpeechRec = { lang: string; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null };

export function DailyForm({ sites }: { sites: { id: string; name: string }[] }) {
  const [work, setWork] = useState("");
  const [listening, setListening] = useState(false);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function listen() {
    const W = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
    const Rec = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!Rec) { setMsg("このブラウザは声での入力に対応していません（Chromeで使えます）"); return; }
    const rec = new Rec();
    rec.lang = "ja-JP";
    rec.interimResults = false;
    rec.onresult = (e) => setWork((w) => `${w}${w ? "、" : ""}${e.results[0][0].transcript}`);
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  }

  return (
    <form ref={formRef} className="grid gap-3 sm:grid-cols-2"
      action={(fd) => start(async () => {
        setMsg("");
        try { await addReport(fd); setWork(""); formRef.current?.reset(); setMsg("登録しました（操作の記録にも残りました）"); }
        catch (e) { setMsg(e instanceof Error ? e.message : "登録できませんでした"); }
      })}>
      <label className="text-sm">現場
        <select name="siteId" className={input}>{sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </label>
      <div className="grid grid-cols-3 gap-2">
        <label className="text-sm">日付<input name="date" type="date" defaultValue="2026-12-13" className={input} /></label>
        <label className="text-sm">天候<input name="weather" defaultValue="晴れ" className={input} /></label>
        <label className="text-sm">人員<input name="workers" type="number" min={0} max={99} defaultValue={6} className={input} /></label>
      </div>
      <label className="text-sm sm:col-span-2">作業内容
        <div className="flex gap-2">
          <textarea name="work" value={work} onChange={(e) => setWork(e.target.value)} rows={2} className={input} placeholder="例：No.15 護岸ブロック据付 20個" />
          <button type="button" onClick={listen} className={btnGhost} disabled={listening}>{listening ? "聞いています…" : "🎤 声で入力"}</button>
        </div>
      </label>
      <label className="text-sm">数量<input name="quantity" className={input} placeholder="例：護岸ブロック 20個" /></label>
      <label className="text-sm">重機<input name="machines" className={input} placeholder="例：バックホウ0.45㎥ 1台" /></label>
      <label className="text-sm">安全（KY・ヒヤリハット）<input name="safety" className={input} placeholder="例：KY：吊り荷の下に入らない" /></label>
      <label className="text-sm">写真のメモ<input name="photo" className={input} placeholder="例：据付状況" /></label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className={btn} disabled={pending}>{pending ? "登録中…" : "登録する"}</button>
        {msg && <span className="text-sm text-muted">{msg}</span>}
      </div>
    </form>
  );
}
