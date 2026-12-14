import type { MetadataRoute } from "next";

// デモは検索に載せない
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", disallow: "/" }] };
}
