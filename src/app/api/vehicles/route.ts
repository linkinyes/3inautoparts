import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || undefined;
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "12", 10)));

    const where: Record<string, unknown> = { isPublished: true };
    if (type && ["NEW_EV", "USED_EV", "EXPORT_EV"].includes(type)) {
      where.type = type;
    }

    const [vehicles, total] = await Promise.all([
      prisma.vehicleListing.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.vehicleListing.count({ where }),
    ]);

    return NextResponse.json(
      { vehicles, total, page, totalPages: Math.ceil(total / limit) },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
    );
  } catch (error) {
    console.error("Vehicles API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
