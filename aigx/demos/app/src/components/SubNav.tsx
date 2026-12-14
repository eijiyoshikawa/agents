import Link from "next/link";

export function SubNav({ items, active }: { items: { href: string; label: string }[]; active: string }) {
  return (
    <nav className="no-print flex flex-wrap gap-1 border-b border-line text-sm">
      {items.map((i) => (
        <Link key={i.href} href={i.href}
          className={`-mb-px border-b-2 px-3 py-2 ${active === i.href ? "border-ink font-bold" : "border-transparent text-muted hover:text-ink"}`}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
