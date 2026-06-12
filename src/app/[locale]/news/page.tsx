import prisma from "@/lib/db";
import { routing } from "@/i18n/routing";
import { ArticleCategory } from "@/generated/prisma/enums";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";

const CANONICAL_HOST = "https://3inautoparts.com";

const CATEGORIES = [
  { key: "LATEST_NEWS", label: "最新" },
  { key: "BRAND_NEWS", label: "品牌新闻" },
  { key: "MARKET_INSIGHTS", label: "市场洞察" },
  { key: "BATTERY_TECH", label: "电池技术" },
  { key: "INDUSTRY_REPORT", label: "行业报告" },
];

const CATEGORY_LABELS: Record<string, string> = {
  LATEST_NEWS: "最新动态",
  BRAND_NEWS: "品牌新闻",
  MARKET_INSIGHTS: "市场洞察",
  BATTERY_TECH: "电池技术",
  INDUSTRY_REPORT: "行业报告",
};

const NEWS_CATEGORY_KEYS: ArticleCategory[] = [
  ArticleCategory.LATEST_NEWS,
  ArticleCategory.BRAND_NEWS,
  ArticleCategory.MARKET_INSIGHTS,
  ArticleCategory.BATTERY_TECH,
  ArticleCategory.INDUSTRY_REPORT,
];

export const metadata: Metadata = {
  title: "新闻中心 — EPC新能源汽车生态平台",
  description:
    "新能源汽车行业最新资讯、品牌动态、市场洞察、电池技术前沿与深度行业报告。紧跟新能源产业发展脉搏。",
  alternates: {
    canonical: `${CANONICAL_HOST}/news`,
    languages: Object.fromEntries(
      routing.locales.map((l) => [
        l,
        `${CANONICAL_HOST}${l === routing.defaultLocale ? "" : "/" + l}/news`,
      ])
    ),
  },
  openGraph: {
    title: "新闻中心 — EPC新能源汽车生态平台",
    description: "新能源汽车行业最新资讯、品牌动态、市场洞察与深度行业报告。",
    url: `${CANONICAL_HOST}/news`,
    siteName: "EPC新能源汽车生态平台",
    locale: "zh_CN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "新闻中心 — EPC新能源汽车生态平台",
    description: "新能源汽车行业最新资讯、品牌动态、市场洞察与深度行业报告。",
  },
};

export default async function NewsPage() {
  const articles = await prisma.article.findMany({
    where: { isPublished: true, category: { in: NEWS_CATEGORY_KEYS } },
    orderBy: { publishedAt: "desc" },
    take: 12,
    select: {
      id: true,
      slug: true,
      title: true,
      summary: true,
      coverImage: true,
      category: true,
      author: true,
      publishedAt: true,
      isFeatured: true,
    },
  });

  const formatDate = (d: Date | null) => {
    if (!d) return "";
    const date = new Date(d);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  };

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-8">
          <Link href="/" className="hover:text-foreground transition">
            首页
          </Link>
          <span>/</span>
          <span className="text-foreground">新闻中心</span>
        </nav>

        <h1 className="text-3xl font-bold text-foreground mb-2">新闻中心</h1>
        <p className="text-muted-foreground mb-8">
          新能源汽车行业最新资讯与深度报道
        </p>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1 mb-8 border-b border-border">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.key}
              href={`/news?category=${cat.key}`}
              className="px-4 py-2.5 text-sm font-medium text-muted-foreground border-b-2 border-transparent hover:text-foreground transition"
            >
              {cat.label}
            </Link>
          ))}
        </div>

        {articles.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((article) => (
              <Link
                key={article.id}
                href={`/news/${article.slug}`}
                className="group flex flex-col rounded-xl bg-card border border-border overflow-hidden hover:border-primary/50 transition"
              >
                <div className="relative h-44 bg-card overflow-hidden">
                  {article.coverImage ? (
                    <Image
                      src={article.coverImage}
                      alt={article.title}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-foreground">
                      <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <span className="inline-block text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded mb-2 self-start">
                    {CATEGORY_LABELS[article.category] || article.category}
                  </span>
                  <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition line-clamp-2 mb-2">
                    {article.title}
                  </h3>
                  {article.summary && (
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3">
                      {article.summary}
                    </p>
                  )}
                  <div className="mt-auto flex items-center gap-3 text-xs text-muted-foreground pt-2">
                    {article.author && <span>{article.author}</span>}
                    <span>{formatDate(article.publishedAt)}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="text-muted-foreground mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-muted-foreground mb-2">
              暂无新闻内容
            </h3>
            <p className="text-sm text-muted-foreground">新闻内容正在更新中，敬请期待</p>
          </div>
        )}
      </div>
    </main>
  );
}
