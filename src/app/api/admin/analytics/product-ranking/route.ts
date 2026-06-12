import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { verifyToken } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("epc_token")?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const payload = await verifyToken(token);
    if (!payload || payload.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20")));
    const category = searchParams.get("category");

    // Get all inquiries grouped by partOem (product OEM)
    const inquiryCounts = await prisma.inquiry.groupBy({
      by: ["partOem"],
      _count: { id: true },
      where: { partOem: { not: null } },
    });

    const oemInquiryMap = new Map<string, number>();
    for (const ic of inquiryCounts) {
      if (ic.partOem) oemInquiryMap.set(ic.partOem, ic._count.id);
    }

    // Get all order items grouped by product
    const orderCounts = await prisma.orderItem.groupBy({
      by: ["productId"],
      _count: { id: true },
      _sum: { quantity: true },
    });

    const productOrderMap = new Map<string, { orders: number; qty: number }>();
    for (const oc of orderCounts) {
      productOrderMap.set(oc.productId, {
        orders: oc._count.id,
        qty: oc._sum.quantity || 0,
      });
    }

    // Get all products
    const where: Record<string, unknown> = {};
    if (category) {
      where.category = category;
    }

    const products = await prisma.product.findMany({
      where,
      select: {
        id: true,
        oem: true,
        name: true,
        brand: true,
        category: true,
      },
      take: limit * 3, // fetch more to sort and trim later
    });

    // Calculate scores
    const rankings = products.map((p) => {
      const inquiryCount = oemInquiryMap.get(p.oem) || 0;
      const orderInfo = productOrderMap.get(p.id);
      const orderCount = orderInfo?.orders || 0;
      const popularityScore = inquiryCount * 3 + orderCount * 5;

      return {
        productId: p.id,
        oem: p.oem,
        name: p.name,
        brand: p.brand,
        category: p.category,
        inquiryCount,
        orderCount,
        searchCount: 0,
        popularityScore,
      };
    });

    // Sort by popularityScore desc
    rankings.sort((a, b) => b.popularityScore - a.popularityScore);

    const top = rankings.slice(0, limit).map((r, i) => ({
      rank: i + 1,
      ...r,
    }));

    return NextResponse.json(top);
  } catch (error) {
    console.error("Product ranking error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
