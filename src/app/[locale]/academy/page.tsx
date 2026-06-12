import prisma from "@/lib/db";
import { routing } from "@/i18n/routing";
import { ArticleCategory } from "@/generated/prisma/enums";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";

const CANONICAL_HOST = "https://3inautoparts.com";

const CATEGORIES = [
  { key: "EV_BASICS", label: "EV基础", emoji: "📚" },
  { key: "BATTERY_SYSTEMS", label: "电池系统", emoji: "🔋" },
  { key: "MOTOR_SYSTEMS", label: "电机系统", emoji: "⚡" },
  { key: "REPAIR_GUIDES", label: "维修指南", emoji: "🔧" },
  { key: "VIDEO_LEARNING", label: "视频学习", emoji: "🎥" },
];

const CATEGORY_LABELS: Record<string, string> = {
  EV_BASICS: "EV基础",
  BATTERY_SYSTEMS: "电池系统",
  MOTOR_SYSTEMS: "电机系统",
  REPAIR_GUIDES: "维修指南",
  VIDEO_LEARNING: "视频学习",
};

const CATEGORY_EMOJIS: Record<string, string> = {
  EV_BASICS: "📚",
  BATTERY_SYSTEMS: "🔋",
  MOTOR_SYSTEMS: "⚡",
  REPAIR_GUIDES: "🔧",
  VIDEO_LEARNING: "🎥",
};

const ACADEMY_CATEGORY_KEYS: ArticleCategory[] = [
  ArticleCategory.EV_BASICS,
  ArticleCategory.BATTERY_SYSTEMS,
  ArticleCategory.MOTOR_SYSTEMS,
  ArticleCategory.REPAIR_GUIDES,
  ArticleCategory.VIDEO_LEARNING,
];

export const metadata: Metadata = {
  title: "技术学院 — EPC新能源汽车生态平台",
  description:
    "新能源汽车技术学习平台。EV基础知识、电池系统、电机系统、维修指南、视频教学 — 从入门到精通。",
  alternates: {
    canonical: `${CANONICAL_HOST}/academy`,
    languages: Object.fromEntries(
      routing.locales.map((l) => [
        l,
        `${CANONICAL_HOST}${l === routing.defaultLocale ? "" : "/" + l}/academy`,
      ])
    ),
  },
  openGraph: {
    title: "技术学院 — EPC新能源汽车生态平台",
    description: "新能源汽车技术学习平台。从入门到精通，涵盖电池系统、电机系统、维修指南。",
    url: `${CANONICAL_HOST}/academy`,
    siteName: "EPC新能源汽车生态平台",
    locale: "zh_CN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "技术学院 — EPC新能源汽车生态平台",
    description: "新能源汽车技术学习平台。从入门到精通，涵盖电池系统、电机系统、维修指南。",
  },
};

export default async function AcademyPage() {
  const articles = await prisma.article.findMany({
    where: { isPublished: true, category: { in: ACADEMY_CATEGORY_KEYS } },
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
          <span className="text-foreground">技术学院</span>
        </nav>

        <h1 className="text-3xl font-bold text-foreground mb-2">技术学院</h1>
        <p className="text-muted-foreground mb-8">
          新能源汽车技术知识体系 — 从基础原理到维修实战
        </p>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1 mb-8 border-b border-border">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.key}
              href={`/academy?category=${cat.key}`}
              className="px-4 py-2.5 text-sm font-medium text-muted-foreground border-b-2 border-transparent hover:text-foreground transition flex items-center gap-1.5"
            >
              <span>{cat.emoji}</span>
              <span>{cat.label}</span>
            </Link>
          ))}
        </div>

        {articles.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((article) => {
              const emoji = CATEGORY_EMOJIS[article.category] || "";
              const label = CATEGORY_LABELS[article.category] || article.category;
              return (
                <Link
                  key={article.id}
                  href={`/academy/${article.slug}`}
                  className="group flex flex-col rounded-xl bg-card border border-border overflow-hidden hover:border-emerald-500/50 transition"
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
                      <div className="w-full h-full flex items-center justify-center">
                        <span className="text-4xl">{emoji}</span>
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex flex-col flex-1">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 bg-emerald-600/10 px-2 py-0.5 rounded mb-2 self-start">
                      {emoji} {label}
                    </span>
                    <h3 className="text-sm font-semibold text-foreground group-hover:text-emerald-400 transition line-clamp-2 mb-2">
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
              );
            })}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="text-4xl mb-4">📚</div>
            <h3 className="text-lg font-medium text-muted-foreground mb-2">
              暂无学习内容
            </h3>
            <p className="text-sm text-muted-foreground">
              技术教程正在编写中，敬请期待
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
