// デモ用のデータ置き場（メモリ）。サーバーの再起動やリセットで初期状態（サンプル）に戻る。
// 本番運用では Postgres に置き換える（PLAN.md 2章）。
import type { AuditEntry } from "./audit";

type Settings = {
  /** デモで「許可したIPからだけ使える」を体験するためのスイッチ */
  ipRestrictionDemo: boolean;
};

type Root = {
  audit: AuditEntry[];
  tampered: Map<number, AuditEntry>;
  settings: Settings;
  data: Map<string, unknown>;
};

const g = globalThis as unknown as { __aigx?: Root };

export function root(): Root {
  g.__aigx ??= {
    audit: [],
    tampered: new Map(),
    settings: { ipRestrictionDemo: false },
    data: new Map(),
  };
  return g.__aigx;
}

/** デモごとのデータを取り出す。初回は seed() でサンプルを作る */
export function demoData<T>(key: string, seed: () => T): T {
  const r = root();
  if (!r.data.has(key)) r.data.set(key, seed());
  return r.data.get(key) as T;
}

export function resetDemoData(key: string): void {
  root().data.delete(key);
}

/** 商談の前に、すべてのデモを初期状態（サンプル）に戻す。操作の記録は消さない */
export function resetAllDemoData(): void {
  const r = root();
  r.data.clear();
  r.settings.ipRestrictionDemo = false;
}

export function settings(): Settings {
  return root().settings;
}
