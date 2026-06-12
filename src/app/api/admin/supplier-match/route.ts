import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { verifyToken } from "@/lib/auth";

const QUALITY_SCORES: Record<string, number> = {
  GENUINE: 5,
  OEM_QUALITY: 4,
  AFTERMARKET: 3,
  ECONOMY: 2,
  USED: 1,
};

function normalizeOem(oem: string): string {
  return oem.replace(/[-\s]/g, "").toUpperCase();
}

interface MatchResult {
  supplierId: string;
  supplierName: string;
  supplierCompany: string | null;
  score: number;
  breakdown: {
    oemMatch: number;
    priceCompetitiveness: number;
    stockAvailability: number;
    leadTime: number;
    isPreferred: number;
    qualityGrade: number;
  };
  matchingProducts: { productId: string; oem: string; name: string; costPrice: number; stockQty: number; leadTimeDays: number }[];
}

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get("epc_token")?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const payload = await verifyToken(token);
    if (!payload || payload.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { inquiryId } = body;

    if (!inquiryId) {
      return NextResponse.json({ error: "inquiryId is required" }, { status: 400 });
    }

    // Find the inquiry
    const inquiry = await prisma.inquiry.findUnique({
      where: { id: inquiryId },
    });

    if (!inquiry) {
      return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
    }

    if (!inquiry.partOem) {
      return NextResponse.json({ error: "Inquiry has no partOem" }, { status: 400 });
    }

    const normalizedOem = normalizeOem(inquiry.partOem);
    const quantity = inquiry.quantity;

    // Search products matching OEM
    const matchingProducts = await prisma.product.findMany({
      where: {
        OR: [
          { oem: { equals: inquiry.partOem, mode: "insensitive" } },
          { oemNormalized: { equals: normalizedOem, mode: "insensitive" } },
          { oemNormalized: { contains: normalizedOem, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        oem: true,
        name: true,
        qualityGrade: true,
      },
    });

    if (matchingProducts.length === 0) {
      return NextResponse.json({ matches: [], message: "No matching products found" });
    }

    const productIds = matchingProducts.map((p) => p.id);

    // Find SupplierProduct entries
    const supplierProducts = await prisma.supplierProduct.findMany({
      where: {
        productId: { in: productIds },
        supplier: {
          passwordHash: { not: null },
        },
      },
      include: {
        supplier: { select: { id: true, name: true, company: true } },
      },
    });

    if (supplierProducts.length === 0) {
      return NextResponse.json({ matches: [], message: "No active suppliers for matching products" });
    }

    // Calculate avg price for competitiveness
    const allPrices = supplierProducts.map((sp) => sp.costPrice);
    const avgPrice =
      allPrices.length > 0
        ? allPrices.reduce((a, b) => a + b, 0) / allPrices.length
        : 0;

    // Score each supplier
    const supplierMap = new Map<string, MatchResult>();

    for (const sp of supplierProducts) {
      const product = matchingProducts.find((p) => p.id === sp.productId)!;
      const sid = sp.supplier.id;

      if (!supplierMap.has(sid)) {
        supplierMap.set(sid, {
          supplierId: sid,
          supplierName: sp.supplier.name,
          supplierCompany: sp.supplier.company,
          score: 0,
          breakdown: {
            oemMatch: 0,
            priceCompetitiveness: 0,
            stockAvailability: 0,
            leadTime: 0,
            isPreferred: 0,
            qualityGrade: 0,
          },
          matchingProducts: [],
        });
      }

      const entry = supplierMap.get(sid)!;
      entry.matchingProducts.push({
        productId: sp.productId,
        oem: product.oem,
        name: product.name,
        costPrice: sp.costPrice,
        stockQty: sp.stockQty,
        leadTimeDays: sp.leadTimeDays,
      });

      // OEM match scoring
      const productNormOem = normalizeOem(product.oem);
      if (product.oem.toUpperCase() === inquiry.partOem.toUpperCase()) {
        entry.breakdown.oemMatch = Math.max(entry.breakdown.oemMatch, 40);
      } else if (productNormOem === normalizedOem) {
        entry.breakdown.oemMatch = Math.max(entry.breakdown.oemMatch, 30);
      } else if (productNormOem.includes(normalizedOem) || normalizedOem.includes(productNormOem)) {
        entry.breakdown.oemMatch = Math.max(entry.breakdown.oemMatch, 20);
      }

      // Price competitiveness (lower is better vs avg)
      if (avgPrice > 0 && sp.costPrice > 0) {
        const priceRatio = avgPrice / sp.costPrice;
        const priceScore = Math.min(20, Math.round(priceRatio * 10));
        entry.breakdown.priceCompetitiveness = Math.max(
          entry.breakdown.priceCompetitiveness,
          priceScore
        );
      }

      // Stock availability
      if (sp.stockQty >= quantity) {
        entry.breakdown.stockAvailability = Math.max(
          entry.breakdown.stockAvailability,
          10
        );
      } else if (sp.stockQty > 0) {
        entry.breakdown.stockAvailability = Math.max(
          entry.breakdown.stockAvailability,
          5
        );
      }

      // Lead time (lower is better)
      if (sp.leadTimeDays <= 3) {
        entry.breakdown.leadTime = Math.max(entry.breakdown.leadTime, 10);
      } else if (sp.leadTimeDays <= 7) {
        entry.breakdown.leadTime = Math.max(entry.breakdown.leadTime, 7);
      } else if (sp.leadTimeDays <= 14) {
        entry.breakdown.leadTime = Math.max(entry.breakdown.leadTime, 4);
      } else {
        entry.breakdown.leadTime = Math.max(entry.breakdown.leadTime, 1);
      }

      // Preferred supplier
      if (sp.isPreferred) {
        entry.breakdown.isPreferred = 10;
      }

      // Quality grade
      const gradeScore = QUALITY_SCORES[product.qualityGrade] || 0;
      entry.breakdown.qualityGrade = Math.max(entry.breakdown.qualityGrade, gradeScore);
    }

    // Calculate total scores and sort
    const matches = Array.from(supplierMap.values()).map((m) => {
      m.score =
        m.breakdown.oemMatch +
        m.breakdown.priceCompetitiveness +
        m.breakdown.stockAvailability +
        m.breakdown.leadTime +
        m.breakdown.isPreferred +
        m.breakdown.qualityGrade;
      return m;
    });

    matches.sort((a, b) => b.score - a.score);
    const top5 = matches.slice(0, 5);

    // Auto-create InquiryQuote records for top 3 matches if they don't exist
    const top3 = top5.slice(0, 3);
    const existingQuotes = await prisma.inquiryQuote.findMany({
      where: { inquiryId },
      select: { supplierId: true },
    });
    const existingSupplierIds = new Set(existingQuotes.map((q) => q.supplierId));

    const toCreate = top3.filter((m) => {
      if (existingSupplierIds.has(m.supplierId)) return false;
      const bestProduct = m.matchingProducts[0];
      if (!bestProduct || bestProduct.stockQty < quantity) return false;
      if (bestProduct.leadTimeDays > 30) return false;
      return true;
    });
    if (toCreate.length > 0) {
      await prisma.inquiryQuote.createMany({
        data: toCreate.map((m) => {
          const bestProduct = m.matchingProducts[0]!;
          return {
            inquiryId,
            supplierId: m.supplierId,
            price: bestProduct.costPrice,
            currency: "CNY",
            stockQuantity: bestProduct.stockQty,
            leadTimeDays: bestProduct.leadTimeDays,
            status: "ACTIVE",
          };
        }),
      });
    }

    // Update inquiry status to PROCESSING if PENDING
    if (inquiry.status === "PENDING") {
      await prisma.inquiry.update({
        where: { id: inquiryId },
        data: { status: "PROCESSING" },
      });
    }

    return NextResponse.json({
      matches: top5,
      inquiryId,
      autoQuotesCreated: toCreate.length,
    });
  } catch (error) {
    console.error("Supplier match error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
