import Link from "next/link";

export default function Forbidden() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4">
      <div className="rounded-lg border border-line bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold">この画面を見る権限がありません</h1>
        <p className="mt-3 text-sm text-muted">役割ごとに見られる画面を分けています。必要な場合は管理者に依頼してください。</p>
        <Link href="/" className="mt-4 inline-block text-sm underline">デモの一覧に戻る</Link>
      </div>
    </main>
  );
}
