import { LoginForm } from "./LoginForm";
import { DEMO_USERS } from "@/core/users";
import { ROLE_LABEL } from "@/core/rbac";

export default function LoginPage() {
  const isDev = process.env.NODE_ENV !== "production";
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <p className="text-xs tracking-widest text-muted">株式会社LET</p>
      <h1 className="mt-1 text-2xl font-bold">AI GROWTH X デモ</h1>
      <p className="mt-2 text-sm text-muted">商談用のデモです。表示されるデータはすべて架空のサンプルです。</p>
      <LoginForm />
      <details className="mt-6 rounded border border-line bg-surface p-3 text-xs text-muted">
        <summary className="cursor-pointer">デモ用アカウント（役割ごと）</summary>
        <ul className="mt-2 space-y-1">
          {DEMO_USERS.map((u) => (
            <li key={u.email}>
              <span className="font-mono">{u.email}</span>：{ROLE_LABEL[u.role]}
            </li>
          ))}
        </ul>
        <p className="mt-2">パスワードは別途お知らせしています。{isDev && "（開発環境では aigx-demo-dev-2026）"}</p>
      </details>
    </main>
  );
}
