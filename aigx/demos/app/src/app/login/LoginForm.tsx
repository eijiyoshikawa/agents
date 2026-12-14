"use client";
import { useState } from "react";

export function LoginForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
    });
    if (res.ok) {
      window.location.href = "/";
      return;
    }
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setError(data.error ?? "ログインできませんでした");
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-4 rounded-lg border border-line bg-white p-6 shadow-sm">
      <label className="block text-sm">
        メールアドレス
        <input name="email" type="email" required autoComplete="username" defaultValue="admin@aigx-demo.example"
          className="mt-1 w-full rounded border border-line px-3 py-2" />
      </label>
      <label className="block text-sm">
        パスワード
        <input name="password" type="password" required autoComplete="current-password"
          className="mt-1 w-full rounded border border-line px-3 py-2" />
      </label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="w-full rounded bg-brand py-2 font-bold text-white hover:bg-brand-dark disabled:opacity-60">
        {busy ? "確認中…" : "ログイン"}
      </button>
    </form>
  );
}
