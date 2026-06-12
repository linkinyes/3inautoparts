import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { verifyToken } from "@/lib/auth";

// Quality grade score mapping
const QUALITY_SCORES: Record<string, number> = {
  GENUINE: 5,
  OEM_QUALITY: 4,
  AFTERMARKET: 3,
  ECONOMY: 2,
  USED: 1,
};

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

    // Get all suppliers with their quotes
    const suppliers = await prisma.supplier.findMany({
      select: {
        id: true,
        name: true,
        company: true,
      },
    });

    if (suppliers.length === 0) {
      return NextResponse.json([]);
    }

    const supplierIds = suppliers.map((s) => s.id);

    // Get all quotes for these suppliers
    const quotes = await prisma.inquiryQuote.findMany({
      where: { supplierId: { in: supplierIds } },
      include: {
        inquiry: { select: { status: true, createdAt: true } },
      },
    });

    // Get supplier products for stock reliability
    const supplierProducts = await prisma.supplierProduct.findMany({
      where: { supplierId: { in: supplierIds } },
      select: { supplierId: true, stockQty: true, isPreferred: true },
    });

    // Calculate total quotes per supplier
    const quoteCountMap = new Map<string, number>();
    for (const q of quotes) {
      quoteCountMap.set(q.supplierId, (quoteCountMap.get(q.supplierId) || 0) + 1);
    }

    // Calculate win rate (quotes that became orders)
    const winCountMap = new Map<string, number>();
    for (const q of quotes) {
      if (["SHIPPED", "COMPLETED"].includes(q.inquiry.status)) {
        winCountMap.set(q.supplierId, (winCountMap.get(q.supplierId) || 0) + 1);
      }
    }

    // Calculate stock reliability
    const stockMap = new Map<string, { total: number; inStock: number; preferred: boolean }>();
    for (const sp of supplierProducts) {
      if (!stockMap.has(sp.supplierId)) {
        stockMap.set(sp.supplierId, { total: 0, inStock: 0, preferred: false });
      }
      const entry = stockMap.get(sp.supplierId)!;
      entry.total++;
      if (sp.stockQty > 0) entry.inStock++;
      if (sp.isPreferred) entry.preferred = true;
    }

    // Calculate avg response time and avg price per supplier
    const responseTimeMap = new Map<string, number[]>();
    const priceMap = new Map<string, number[]>();
    for (const q of quotes) {
      if (!responseTimeMap.has(q.supplierId)) {
        responseTimeMap.set(q.supplierId, []);
        priceMap.set(q.supplierId, []);
      }
      if (q.createdAt && q.inquiry.createdAt) {
        const hours =
          (q.createdAt.getTime() - q.inquiry.createdAt.getTime()) /
          (1000 * 60 * 60);
        responseTimeMap.get(q.supplierId)!.push(Math.max(0, hours));
      }
      priceMap.get(q.supplierId)!.push(q.price);
    }

    // Calculate overall avg price for price competitiveness
    const allPrices: number[] = [];
    for (const prices of priceMap.values()) allPrices.push(...prices);
    const marketAvgPrice =
      allPrices.length > 0
        ? allPrices.reduce((a, b) => a + b, 0) / allPrices.length
        : 0;

    // Build ranking
    const maxQuoteCount = Math.max(1, ...Array.from(quoteCountMap.values()));

    const rankings = suppliers.map((supplier) => {
      const quoteCount = quoteCountMap.get(supplier.id) || 0;
      const winCount = winCountMap.get(supplier.id) || 0;
      const stockInfo = stockMap.get(supplier.id) || {
        total: 0,
        inStock: 0,
        preferred: false,
      };

      const winRate = quoteCount > 0 ? winCount / quoteCount : 0;
      const responseTimes = responseTimeMap.get(supplier.id) || [];
      const avgResponseHours =
        responseTimes.length > 0
          ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
          : 0;
      const prices = priceMap.get(supplier.id) || [];
      const avgPrice =
        prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0;
      const stockReliability =
        stockInfo.total > 0 ? stockInfo.inStock / stockInfo.total : 0;
      const quoteCountNorm = quoteCount / maxQuoteCount;
      const responseScore =
        avgResponseHours > 0 ? Math.min(1, 1 / (avgResponseHours / 24)) : 1;
      const priceScore =
        avgPrice > 0 && marketAvgPrice > 0
          ? Math.min(1, marketAvgPrice / avgPrice)
          : 0.5;

      const composite =
        winRate * 0.35 +
        responseScore * 0.25 +
        stockReliability * 0.25 +
        quoteCountNorm * 0.15;

      return {
        supplierId: supplier.id,
        name: supplier.name,
        company: supplier.company,
        totalQuotes: quoteCount,
        quoteResponseRate: quoteCount > 0 ? 1 : 0,
        quoteWinRate: Math.round(winRate * 10000) / 100,
        avgResponseTimeHours: Math.round(avgResponseHours * 10) / 10,
        avgPrice: Math.round(avgPrice * 100) / 100,
        marketAvgPrice: Math.round(marketAvgPrice * 100) / 100,
        stockReliability: Math.round(stockReliability * 10000) / 100,
        composite: Math.round(composite * 10000) / 100,
      };
    });

    // Sort by composite score descending
    rankings.sort((a, b) => b.composite - a.composite);

    // Add rank
    const ranked = rankings.map((r, i) => ({ rank: i + 1, ...r }));

    return NextResponse.json(ranked);
  } catch (error) {
    console.error("Supplier ranking error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
