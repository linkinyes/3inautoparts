import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const locale = searchParams.get("locale") || "zh";

    const [featuredBrands, topProducts, hotCategories, vehicleListings, featuredArticles] = await Promise.all([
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
        where: { isPublished: true, locale },
        orderBy: { publishedAt: "desc" },
        take: 12,
        select: { id: true, slug: true, title: true, summary: true, coverImage: true, category: true, author: true, publishedAt: true, isFeatured: true },
      }),
    ]);

    return NextResponse.json(
      { featuredBrands, topProducts, hotCategories, vehicleListings, articles: featuredArticles },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
    );
  } catch (error) {
    console.error("Homepage API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
