import Link from "next/link";

interface Article {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  coverImage: string | null;
  category: string;
  author: string | null;
  publishedAt: string | Date | null;
  isFeatured?: boolean;
}

interface NewsCenterBlockProps {
  articles: Article[];
}

const categoryLabels: Record<string, string> = {
  LATEST_NEWS: "最新动态",
  BRAND_NEWS: "品牌新闻",
  MARKET_INSIGHTS: "市场洞察",
  BATTERY_TECH: "电池技术",
  INDUSTRY_REPORT: "行业报告",
};

export default function NewsCenterBlock({ articles }: NewsCenterBlockProps) {
  if (!articles || articles.length === 0) return null;

  const featured = articles.find((a) => a.isFeatured) || articles[0];
  const rest = articles.filter((a) => a.id !== featured.id);

  const formatDate = (d: string | Date | null) => {
    if (!d) return "";
    const date = new Date(d);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  };

  return (
    <section className="py-16 px-4 bg-background">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-2xl font-bold text-foreground mb-2">新闻中心</h2>
        <p className="text-muted-foreground mb-8">新能源汽车行业最新资讯与深度报道</p>

        {/* Featured Article */}
        <Link
          href={`/news/${featured.slug}`}
          className="group block mb-8 rounded-xl bg-card border border-border overflow-hidden hover:border-primary/50 transition"
        >
          <div className="md:flex">
            <div className="md:w-2/5 h-48 md:h-auto bg-muted">
              {featured.coverImage ? (
                <img
                  src={featured.coverImage}
                  alt={featured.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                  </svg>
                </div>
              )}
            </div>
            <div className="p-6 md:w-3/5 flex flex-col justify-center">
              <span className="inline-block text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded mb-3">
                {categoryLabels[featured.category] || featured.category}
              </span>
              <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition line-clamp-2 mb-2">
                {featured.title}
              </h3>
              {featured.summary && (
                <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{featured.summary}</p>
              )}
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                {featured.author && <span>{featured.author}</span>}
                <span>{formatDate(featured.publishedAt)}</span>
              </div>
            </div>
          </div>
        </Link>

        {/* Grid of rest */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rest.map((article) => (
            <Link
              key={article.id}
              href={`/news/${article.slug}`}
              className="group flex flex-col rounded-xl bg-card border border-border overflow-hidden hover:border-primary/50 transition"
            >
              <div className="h-40 bg-muted overflow-hidden">
                {article.coverImage ? (
                  <img
                    src={article.coverImage}
                    alt={article.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                    </svg>
                  </div>
                )}
              </div>
              <div className="p-4 flex flex-col flex-1">
                <span className="inline-block text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded mb-2 self-start">
                  {categoryLabels[article.category] || article.category}
                </span>
                <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition line-clamp-2 mb-2">
                  {article.title}
                </h3>
                <div className="mt-auto flex items-center gap-3 text-xs text-muted-foreground pt-2">
                  {article.author && <span>{article.author}</span>}
                  <span>{formatDate(article.publishedAt)}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
