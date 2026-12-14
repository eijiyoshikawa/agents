// AIに送る前に、個人を特定できる情報を伏せ字にする。戻ってきた文章では元に戻す
export type Masked = { text: string; map: Record<string, string>; count: number };

const PATTERNS: { label: string; re: RegExp }[] = [
  { label: "メール", re: /[\w.+-]+@[\w-]+(\.[\w-]+)+/g },
  { label: "電話", re: /0\d{1,4}-\d{1,4}-\d{3,4}|0[789]0\d{8}|0\d{9}/g },
  { label: "郵便番号", re: /〒?\d{3}-\d{4}/g },
  // 「〇〇市中央1-1」のような番地つきの住所
  { label: "住所", re: /[一-龥ァ-ヶー]{1,12}[都道府県市区町村][一-龥ァ-ヶー]{0,10}\d{1,4}(?:[-－]\d{1,4}){1,3}/g },
];

/**
 * names には、データの中にある氏名・社名など（辞書）を渡す。長いものから順に置き換える
 */
export function maskPII(input: string, names: string[] = []): Masked {
  const map: Record<string, string> = {};
  const counters: Record<string, number> = {};
  const token = (label: string, original: string) => {
    const existing = Object.entries(map).find(([, v]) => v === original);
    if (existing) return existing[0];
    counters[label] = (counters[label] ?? 0) + 1;
    const t = `［${label}${counters[label]}］`;
    map[t] = original;
    return t;
  };
  let text = input;
  for (const { label, re } of PATTERNS) text = text.replace(re, (m) => token(label, m));
  const dict = [...new Set(names.filter((n) => n.length >= 2))].sort((a, b) => b.length - a.length);
  for (const name of dict) {
    if (text.includes(name)) text = text.split(name).join(token("名前", name));
  }
  return { text, map, count: Object.keys(map).length };
}

export function unmaskPII(text: string, map: Record<string, string>): string {
  let out = text;
  for (const [t, original] of Object.entries(map)) out = out.split(t).join(original);
  return out;
}
