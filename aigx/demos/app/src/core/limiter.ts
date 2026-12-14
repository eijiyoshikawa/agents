// ログイン失敗の回数制限（IP 単位・メモリ）。15分に10回失敗すると止める
const WINDOW_MS = 15 * 60 * 1000;
export const MAX_FAILURES = 10;

type Entry = { count: number; resetAt: number };
const store = new Map<string, Entry>();

export function isBlocked(key: string, now = Date.now()): boolean {
  const e = store.get(key);
  if (!e) return false;
  if (e.resetAt <= now) {
    store.delete(key);
    return false;
  }
  return e.count >= MAX_FAILURES;
}

export function recordFailure(key: string, now = Date.now()): number {
  const e = store.get(key);
  if (!e || e.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return 1;
  }
  e.count += 1;
  return e.count;
}

export function clearFailures(key: string): void {
  store.delete(key);
}
