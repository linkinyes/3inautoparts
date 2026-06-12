import { Suspense } from "react";
import type { Metadata } from "next";
import { routing } from "@/i18n/routing";
import prisma from "@/lib/db";
import HeroSection from "@/components/homepage/HeroSection";
import PartsMarketplaceBlock from "@/components/homepage/PartsMarketplaceBlock";
import VehicleMarketplaceBlock from "@/components/homepage/VehicleMarketplaceBlock";
import NewsCenterBlock from "@/components/homepage/NewsCenterBlock";
import AcademyBlock from "@/components/homepage/AcademyBlock";
import BlockSkeleton from "@/components/homepage/BlockSkeleton";

export const metadata: Metadata = {
  title: "EPC新能源汽车生态平台 | 配件采购 · 整车市场 · 行业资讯 · 技术学院",
  description: "EPC新能源汽车生态平台 — 涵盖原厂配件在线采购、整车市场、行业新闻资讯、新能源汽车技术学院。支持奇瑞、比亚迪、特斯拉等主流品牌。",
  alternates: {
    canonical: "https://3inautoparts.com",
    languages: Object.fromEntries(
      routing.locales.map(l => [l, `https://3inautoparts.com${l === routing.defaultLocale ? '' : '/' + l}`])
    ),
  },
  openGraph: {
    title: "EPC新能源汽车生态平台 | 配件采购 · 整车市场 · 行业资讯 · 技术学院",
    description: "涵盖原厂配件在线采购、整车市场、行业新闻资讯、新能源汽车技术学院。",
    url: "https://3inautoparts.com",
    siteName: "EPC新能源汽车生态平台",
    locale: "zh_CN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "EPC新能源汽车生态平台",
    description: "涵盖原厂配件在线采购、整车市场、行业新闻资讯、新能源汽车技术学院。",
  },
};

const orgLd = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "EPC新能源汽车生态平台",
  url: "https://3inautoparts.com",
  description: "全球新能源汽车原厂配件在线查询、整车交易、行业资讯与技术学习平台",
  sameAs: [],
});

const webSiteLd = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebSite",
  url: "https://3inautoparts.com",
  potentialAction: {
    "@type": "SearchAction",
    target: "https://3inautoparts.com/search?q={search_term_string}",
    "query-input": "required name=search_term_string",
  },
});

export default async function HomePage() {
  const [brands, topProducts, categories, vehicles, articles] = await Promise.all([
    prisma.featuredBrand.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, take: 12 }),
    prisma.product.findMany({
      where: { priceVisible: true, price: { not: null } },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, oem: true, name: true, brand: true, price: true, imageUrl: true, category: true, stock: true, qualityGrade: true },
    }),
    prisma.partGroup.findMany({ where: { level: 1 }, orderBy: { sortOrder: "asc" }, take: 6 }),
    prisma.vehicleListing.findMany({ where: { isPublished: true }, orderBy: { createdAt: "desc" }, take: 6 }),
    prisma.article.findMany({
      where: { isPublished: true },
      orderBy: { publishedAt: "desc" },
      take: 12,
      select: { id: true, slug: true, title: true, summary: true, coverImage: true, category: true, author: true, publishedAt: true, isFeatured: true },
    }),
  ]);

  const productBrands = [...new Set(topProducts.map(p => p.brand).filter(Boolean))] as string[];

  const newsCategories = ["LATEST_NEWS", "BRAND_NEWS", "MARKET_INSIGHTS", "BATTERY_TECH", "INDUSTRY_REPORT"];
  const academyCategories = ["EV_BASICS", "BATTERY_SYSTEMS", "MOTOR_SYSTEMS", "REPAIR_GUIDES", "VIDEO_LEARNING"];
  const newsArticles = articles.filter(a => newsCategories.includes(a.category)).slice(0, 6);
  const academyArticles = articles.filter(a => academyCategories.includes(a.category));

  const itemListLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "热门新能源配件",
    numberOfItems: topProducts.length,
    itemListElement: topProducts.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Product",
        name: p.name,
        sku: p.oem,
        url: `https://3inautoparts.com/products/${p.oem}`,
        ...(p.imageUrl ? { image: p.imageUrl } : {}),
        ...(p.price ? { offers: { "@type": "Offer", price: p.price, priceCurrency: "CNY" } } : {}),
      },
    })),
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: orgLd }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: webSiteLd }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: itemListLd }} />

      <div className="flex flex-col flex-1">
        <HeroSection brands={brands} />

        <Suspense fallback={<BlockSkeleton />}>
          <PartsMarketplaceBlock brands={productBrands} categories={categories} products={topProducts} />
        </Suspense>

        <Suspense fallback={<BlockSkeleton />}>
          <VehicleMarketplaceBlock vehicles={vehicles} />
        </Suspense>

        <Suspense fallback={<BlockSkeleton />}>
          <NewsCenterBlock articles={newsArticles} />
        </Suspense>

        <Suspense fallback={<BlockSkeleton />}>
          <AcademyBlock articles={academyArticles} />
        </Suspense>
      </div>
    </>
  );
}
