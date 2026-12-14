// 操作の記録（監査ログ）。1件ごとに「前の記録のハッシュ」をつなぎ、あとからの書き換えを検知できる
import { createHash } from "node:crypto";
import { root } from "./store";

export type AuditEntry = {
  seq: number;
  at: string;
  actor: string;
  role: string;
  action: string;
  target: string;
  detail: string;
  ip: string;
  prevHash: string;
  hash: string;
};

export type AuditInput = Omit<AuditEntry, "seq" | "at" | "prevHash" | "hash"> & { at?: string };

export const GENESIS = "0".repeat(64);

export function hashEntry(e: Omit<AuditEntry, "hash">): string {
  const { seq, at, actor, role, action, target, detail, ip, prevHash } = e;
  const canonical = JSON.stringify([seq, at, actor, role, action, target, detail, ip, prevHash]);
  return createHash("sha256").update(canonical).digest("hex");
}

export function appendTo(entries: AuditEntry[], input: AuditInput, now = new Date()): AuditEntry {
  const prev = entries.at(-1);
  const base = {
    ...input,
    seq: (prev?.seq ?? 0) + 1,
    at: input.at ?? now.toISOString(),
    prevHash: prev?.hash ?? GENESIS,
  };
  const entry: AuditEntry = { ...base, hash: hashEntry(base) };
  entries.push(entry);
  return entry;
}

export type ChainCheck = { ok: true; checked: number } | { ok: false; checked: number; brokenAt: number };

export function verifyChain(entries: AuditEntry[]): ChainCheck {
  let prevHash = GENESIS;
  for (const e of entries) {
    const { hash, ...rest } = e;
    if (e.prevHash !== prevHash || hashEntry(rest) !== hash) {
      return { ok: false, checked: entries.length, brokenAt: e.seq };
    }
    prevHash = hash;
  }
  return { ok: true, checked: entries.length };
}

// ---- アプリ全体の記録（メモリ） ----

export function audit(input: AuditInput): AuditEntry {
  return appendTo(root().audit, input);
}

export function auditEntries(): AuditEntry[] {
  return root().audit;
}

/** デモ用：記録を1件こっそり書き換える（ハッシュは直さない）→ 検証で見つかることを見せる */
export function tamperForDemo(seq: number): boolean {
  const r = root();
  const idx = r.audit.findIndex((e) => e.seq === seq);
  if (idx < 0 || r.tampered.has(seq)) return false;
  r.tampered.set(seq, r.audit[idx]);
  r.audit[idx] = { ...r.audit[idx], detail: "（記録を書き換えて、操作をなかったことにしようとした）" };
  return true;
}

export function restoreTampered(): void {
  const r = root();
  r.audit = r.audit.map((e) => r.tampered.get(e.seq) ?? e);
  r.tampered.clear();
}
