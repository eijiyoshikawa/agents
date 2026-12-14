import type { PhotoMemo } from "@/demos/civil/data";

/** 工事写真の代わりに出す「電子小黒板」風の見本（写真は架空のため絵で表す） */
export function Chalkboard({ site, date, photo, size = 220 }: { site: string; date: string; photo: PhotoMemo; size?: number }) {
  return (
    <figure style={{ width: size }} className="overflow-hidden rounded border border-line bg-white">
      <svg viewBox="0 0 220 150" role="img" aria-label={`工事写真の見本：${photo.workType} ${photo.station}`}>
        <rect width="220" height="150" fill="#c9d3c4" />
        <path d="M0 110 Q60 80 110 100 T220 90 V150 H0 Z" fill="#a9b59f" />
        <rect x="110" y="60" width="104" height="84" fill="#20452f" stroke="#f5f5f0" strokeWidth="2" />
        <g fill="#f5f5f0" fontSize="8">
          <text x="116" y="74">工事名 {site.slice(0, 9)}</text>
          <text x="116" y="88">工種 {photo.workType}</text>
          <text x="116" y="102">測点 {photo.station}</text>
          <text x="116" y="116">{photo.memo.slice(0, 11)}</text>
          <text x="116" y="134">{date}</text>
        </g>
      </svg>
      <figcaption className="px-2 py-1 text-xs text-muted">{photo.workType}・{photo.memo}</figcaption>
    </figure>
  );
}
