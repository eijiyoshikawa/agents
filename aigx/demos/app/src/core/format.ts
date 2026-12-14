export const yen = (n: number) => `${Math.round(n).toLocaleString("ja-JP")}円`;
export const man = (n: number) => `${(n / 10000).toLocaleString("ja-JP", { maximumFractionDigits: 1 })}万円`;
export const jpDate = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 9 * 3_600_000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
};
export const jpDateTime = (iso: string) =>
  new Date(iso).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
