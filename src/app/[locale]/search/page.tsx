import { Suspense } from "react";
import { Metadata } from "next";
import SearchContent from "./SearchContent";
import { routing } from "@/i18n/routing";

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const { q } = await searchParams;
  const query = q || "";
  const title = query ? `搜索: ${query} — EPC汽车配件平台` : "产品搜索 — EPC汽车配件平台";
  const description = query
    ? `查找"${query}"相关的汽车配件产品，在线查看 OEM 编号、价格、供应商报价`
    : "搜索全球新能源汽车配件，输入 OEM 编号、产品名称或品牌查找";
  const canonical = query
    ? `https://3inautoparts.com/search?q=${encodeURIComponent(query)}`
    : "https://3inautoparts.com/search";
  const pagePath = query ? `/search?q=${encodeURIComponent(query)}` : "/search";

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: Object.fromEntries(
        routing.locales.map(l => [l, `https://3inautoparts.com${l === routing.defaultLocale ? '' : '/' + l}${pagePath}`])
      ),
    },
    openGraph: { title, description, siteName: "EPC汽车配件平台", type: "website" },
    twitter: { card: "summary", title, description },
  };
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-muted-foreground">加载中...</div>}>
      <SearchContent />
    </Suspense>
  );
}
