import type { ReactNode } from "react";

export function Card({ title, children, className = "", id, aside }: { title?: ReactNode; children: ReactNode; className?: string; id?: string; aside?: ReactNode }) {
  return (
    <section id={id} className={`grow-in min-w-0 rounded-lg border border-line bg-white p-5 shadow-sm ${className}`}>
      {(title || aside) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-base font-bold">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

const TONES = {
  gray: "bg-gray-100 text-gray-700",
  blue: "bg-blue-50 text-blue-800",
  green: "bg-emerald-50 text-emerald-800",
  amber: "bg-amber-50 text-amber-900",
  red: "bg-red-50 text-red-800",
  purple: "bg-purple-50 text-purple-800",
} as const;

export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: keyof typeof TONES }) {
  return <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium ${TONES[tone]}`}>{children}</span>;
}

export const btn = "inline-flex items-center gap-1 rounded bg-brand px-3 py-1.5 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-50";
export const btnGhost = "inline-flex items-center gap-1 rounded border border-line bg-white px-3 py-1.5 text-sm hover:bg-surface disabled:opacity-50";
export const input = "w-full rounded border border-line bg-white px-3 py-2 text-sm";

export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="border-b border-line text-xs text-muted">
          <tr>{head.map((h, i) => <th key={i} className="px-2 py-2 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function Hidden({ label = "権限がないため非表示" }: { label?: string }) {
  return <span className="text-xs text-muted">🔒 {label}</span>;
}

/** 削減時間などの「目安」。前提を必ず一緒に出す */
export function Estimate({ items }: { items: { label: string; value: string; basis: string }[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {items.map((it) => (
        <div key={it.label} className="rounded border border-line bg-surface p-3">
          <p className="text-xs text-muted">{it.label}（目安）</p>
          <p className="mt-1 text-xl font-bold">{it.value}</p>
          <p className="mt-1 text-xs text-muted">前提：{it.basis}</p>
        </div>
      ))}
    </div>
  );
}
