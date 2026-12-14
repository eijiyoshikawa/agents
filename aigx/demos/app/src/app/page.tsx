import Link from "next/link";
import { Shell } from "@/components/Shell";
import { Card } from "@/components/ui";
import { requireCtx } from "@/core/guard";
import { DEMOS } from "@/demos/registry";

export default async function Home() {
  const ctx = await requireCtx();
  return (
    <Shell ctx={ctx} title="デモの一覧" lead="お客様の業種に合わせて選んでください。どのデモも同じ土台（ログイン・権限・操作の記録・暗号化・AI）の上で動いています。">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DEMOS.map((d) => (
          <Link key={d.key} href={`/demo/${d.key}`} className="block">
            <Card className="h-full transition hover:shadow-md">
              <div className={`mb-3 h-1 w-10 rounded ${d.accent}`} />
              <p className="text-xs text-muted">#{d.no}・{d.target}</p>
              <h2 className="mt-1 text-lg font-bold">{d.title}</h2>
              <p className="mt-2 text-sm text-muted">{d.summary}</p>
            </Card>
          </Link>
        ))}
      </div>
    </Shell>
  );
}
