import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

const ACADEMY_CATEGORIES = ["EV_BASICS", "BATTERY_SYSTEMS", "MOTOR_SYSTEMS", "REPAIR_GUIDES", "VIDEO_LEARNING"];

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") || undefined;
    const locale = searchParams.get("locale") || "zh";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "10", 10)));

    const where: Record<string, unknown> = { isPublished: true, locale };
    if (category && ACADEMY_CATEGORIES.includes(category)) {
      where.category = category;
    } else {
      where.category = { in: ACADEMY_CATEGORIES };
    }

    const [articles, total] = await Promise.all([
      prisma.article.findMany({
        where,
        orderBy: { publishedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.article.count({ where }),
    ]);

    return NextResponse.json(
      { articles, total, page, totalPages: Math.ceil(total / limit) },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
    );
  } catch (error) {
    console.error("Academy API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
