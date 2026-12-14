import { cookies } from "next/headers";
import { setSimulateOutside } from "@/app/actions";
import { SIMULATE_OUTSIDE_COOKIE } from "@/core/config";

export default async function Blocked() {
  const simulated = (await cookies()).get(SIMULATE_OUTSIDE_COOKIE)?.value === "1";
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4">
      <div className="rounded-lg border border-red-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-bold text-red-700">アクセスできません</p>
        <h1 className="mt-1 text-xl font-bold">許可された場所の外からのアクセスです</h1>
        <p className="mt-3 text-sm text-muted">
          このシステムは、会社が許可した場所（事務所のネットワークなど）からだけ使えるように設定されています。
          この試みは操作の記録に残っています。
        </p>
        {simulated && (
          <form action={setSimulateOutside} className="mt-5 border-t border-line pt-4">
            <input type="hidden" name="on" value="0" />
            <p className="text-xs text-muted">デモ用の再現です。下のボタンで事務所の中に戻ります。</p>
            <button className="mt-2 rounded bg-brand px-3 py-1.5 text-sm font-bold text-white">デモを終える（事務所の中に戻る）</button>
          </form>
        )}
      </div>
    </main>
  );
}
