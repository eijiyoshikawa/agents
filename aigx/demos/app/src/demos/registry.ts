// デモの一覧。新しいデモはここに1行足し、src/app/demo/<key>/ に画面を置く（HOWTO_NEW_DEMO.md）
export type DemoMeta = {
  key: string;
  no: number;
  title: string;
  target: string;
  summary: string;
  accent: string;
};

export const DEMOS: DemoMeta[] = [
  { key: "security", no: 2, title: "セキュリティ対策版", target: "全業種", summary: "権限の分け方・操作の記録・暗号化・AIに送る前の伏せ字・アクセス場所の制限", accent: "bg-brand" },
  { key: "civil", no: 1, title: "土木 日報・報告書・見積", target: "建設業（土木）20〜30人", summary: "日報と写真メモから工事報告書を自動作成。過去の類似工事を根拠に見積の下書き", accent: "bg-civil" },
  { key: "recruit", no: 5, title: "人材・採用 応募管理", target: "人材・採用（自社の採用にも）", summary: "LINE・求人サイトからの取り込み、5分以内の通知、応募者の要約と振り分け", accent: "bg-recruit" },
  { key: "all-in-one", no: 3, title: "土木 全部入り", target: "建設業（土木）", summary: "顧客→案件→見積→日報→請求を1つに。粗利と遅れが一目で分かる", accent: "bg-civil" },
  { key: "realestate", no: 4, title: "不動産 反響・追客", target: "不動産業（賃貸仲介・管理）", summary: "反響への即時返信文、自社在庫からの物件提案、追客のタイミング", accent: "bg-estate" },
];

export function demoMeta(key: string): DemoMeta {
  const d = DEMOS.find((x) => x.key === key);
  if (!d) throw new Error(`unknown demo: ${key}`);
  return d;
}
