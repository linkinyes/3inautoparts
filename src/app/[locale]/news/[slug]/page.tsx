import prisma from "@/lib/db";
import { routing } from "@/i18n/routing";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

const CANONICAL_HOST = "https://3inautoparts.com";

const CATEGORY_LABELS: Record<string, string> = {
  LATEST_NEWS: "最新动态",
  BRAND_NEWS: "品牌新闻",
  MARKET_INSIGHTS: "市场洞察",
  BATTERY_TECH: "电池技术",
  INDUSTRY_REPORT: "行业报告",
};

const NEWS_CATEGORY_KEYS = Object.keys(CATEGORY_LABELS);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await prisma.article.findUnique({ where: { slug } });

  if (!article || !article.isPublished) {
    return { title: "文章未找到 — EPC新能源汽车生态平台" };
  }

  const description = article.summary || article.title;

  return {
    title: `${article.title} — EPC新闻中心`,
    description,
    alternates: {
      canonical: `${CANONICAL_HOST}/news/${slug}`,
      languages: Object.fromEntries(
        routing.locales.map((l) => [
          l,
          `${CANONICAL_HOST}${l === routing.defaultLocale ? "" : "/" + l}/news/${slug}`,
        ])
      ),
    },
    openGraph: {
      title: `${article.title} — EPC新闻中心`,
      description,
      url: `${CANONICAL_HOST}/news/${slug}`,
      siteName: "EPC新能源汽车生态平台",
      locale: "zh_CN",
      type: "article",
      ...(article.coverImage ? { images: [article.coverImage] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: `${article.title} — EPC新闻中心`,
      description,
    },
  };
}

export default async function NewsDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await prisma.article.findUnique({ where: { slug } });

  if (!article || !article.isPublished) {
    notFound();
  }

  const formatDate = (d: Date | null) => {
    if (!d) return "";
    const date = new Date(d);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  };

  // Related articles
  const related = await prisma.article.findMany({
    where: {
      isPublished: true,
      category: article.category,
      id: { not: article.id },
    },
    orderBy: { publishedAt: "desc" },
    take: 3,
    select: {
      id: true,
      slug: true,
      title: true,
      coverImage: true,
      category: true,
      publishedAt: true,
    },
  });

  const articleJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.summary || article.title,
    ...(article.coverImage ? { image: article.coverImage } : {}),
    ...(article.author
      ? { author: { "@type": "Person", name: article.author } }
      : {}),
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    publisher: {
      "@type": "Organization",
      name: "EPC新能源汽车生态平台",
    },
  });

  return (
    <main className="min-h-screen bg-zinc-950">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: articleJsonLd }}
      />

      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-zinc-500 mb-8">
          <Link href="/" className="hover:text-zinc-300 transition">
            首页
          </Link>
          <span>/</span>
          <Link href="/news" className="hover:text-zinc-300 transition">
            新闻中心
          </Link>
          <span>/</span>
          <span className="text-zinc-300 line-clamp-1">{article.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8">
          {/* Main Content */}
          <article>
            <span className="inline-block text-xs font-medium text-blue-400 bg-blue-600/10 px-2 py-0.5 rounded mb-4">
              {CATEGORY_LABELS[article.category] || article.category}
            </span>
            <h1 className="text-2xl lg:text-3xl font-bold text-white mb-4">
              {article.title}
            </h1>
            <div className="flex items-center gap-4 text-sm text-zinc-500 mb-8">
              {article.author && <span>{article.author}</span>}
              <span>{formatDate(article.publishedAt)}</span>
            </div>

            {article.coverImage && (
              <div className="relative w-full aspect-[16/9] rounded-xl bg-zinc-800 overflow-hidden mb-8">
                <Image
                  src={article.coverImage}
                  alt={article.title}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  priority
                />
              </div>
            )}

            <div
              className="prose prose-invert prose-zinc max-w-none
                prose-headings:text-white prose-headings:font-semibold
                prose-p:text-zinc-400 prose-p:leading-relaxed
                prose-a:text-blue-400 prose-a:no-underline hover:prose-a:underline
                prose-strong:text-zinc-200
                prose-img:rounded-lg
                prose-ul:text-zinc-400
                prose-ol:text-zinc-400
                prose-blockquote:border-l-blue-500 prose-blockquote:text-zinc-500"
              dangerouslySetInnerHTML={{ __html: article.content }}
            />
          </article>

          {/* Sidebar */}
          <aside className="space-y-6">
            {related.length > 0 && (
              <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-5">
                <h3 className="text-sm font-semibold text-white mb-4">
                  相关文章
                </h3>
                <div className="space-y-4">
                  {related.map((r) => (
                    <Link
                      key={r.id}
                      href={`/news/${r.slug}`}
                      className="flex gap-3 group"
                    >
                      <div className="relative w-16 h-16 rounded-lg bg-zinc-800 overflow-hidden flex-shrink-0">
                        {r.coverImage ? (
                          <Image
                            src={r.coverImage}
                            alt={r.title}
                            fill
                            className="object-cover"
                            sizes="64px"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-700">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                            </svg>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-zinc-400 group-hover:text-blue-400 transition line-clamp-2">
                          {r.title}
                        </p>
                        <span className="text-xs text-zinc-600">
                          {formatDate(r.publishedAt)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
