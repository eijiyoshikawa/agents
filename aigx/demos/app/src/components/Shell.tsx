import Link from "next/link";
import type { ReactNode } from "react";
import { setViewAs } from "@/app/actions";
import type { Ctx } from "@/core/guard";
import { ROLE_LABEL, ROLES } from "@/core/rbac";
import { DEMOS } from "@/demos/registry";

export function Shell({ ctx, active, title, lead, children }: { ctx: Ctx; active?: string; title: string; lead?: string; children: ReactNode }) {
  const switching = ctx.session.role === "admin" && ctx.session.viewAs;
  return (
    <div className="min-h-screen">
      <div className="no-print bg-amber-100 px-4 py-1 text-center text-xs text-amber-900">
        サンプルデータ（架空）です。実在の会社・人物・数値とは関係ありません。
      </div>
      <header className="no-print border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <Link href="/" className="font-bold">AI GROWTH X <span className="text-xs font-normal text-muted">デモ</span></Link>
          <nav className="flex flex-wrap gap-1 text-sm">
            {DEMOS.map((d) => (
              <Link key={d.key} href={`/demo/${d.key}`}
                className={`rounded px-2 py-1 ${active === d.key ? "bg-ink text-white" : "hover:bg-surface"}`}>
                #{d.no} {d.title}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 text-xs">
            <span>{ctx.session.name}</span>
            <span className={`rounded px-2 py-0.5 ${switching ? "bg-amber-200" : "bg-gray-100"}`}>
              {ROLE_LABEL[ctx.role]}{switching && "（表示を切替中）"}
            </span>
            {ctx.session.role === "admin" && (
              <form action={setViewAs} className="flex items-center gap-1">
                <select name="role" defaultValue={ctx.session.viewAs ?? "admin"} className="rounded border border-line px-1 py-0.5" aria-label="表示する役割">
                  {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}で見る</option>)}
                </select>
                <button className="rounded border border-line px-2 py-0.5 hover:bg-surface">切替</button>
              </form>
            )}
            <form action="/api/auth/logout" method="post">
              <button className="rounded border border-line px-2 py-0.5 hover:bg-surface">ログアウト</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">{title}</h1>
          {lead && <p className="mt-1 text-sm text-muted">{lead}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}
