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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ inquiryId: string }> }
) {
  try {
    const token = request.cookies.get("epc_token")?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const payload = await verifyToken(token);
    if (!payload || payload.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { inquiryId } = await params;

    const inquiry = await prisma.inquiry.findUnique({
      where: { id: inquiryId },
      include: {
        product: { select: { name: true, oem: true, category: true, brand: true } },
        quotes: {
          include: { supplier: { select: { id: true, name: true, company: true } } },
        },
      },
    });

    if (!inquiry) {
      return NextResponse.json({ error: "Inquiry not found" }, { status: 404 });
    }

    if (!inquiry.partOem) {
      return NextResponse.json({
        inquiry,
        matches: [],
        message: "Inquiry has no partOem",
      });
    }

    const normalizedOem = normalizeOem(inquiry.partOem);
    const quantity = inquiry.quantity;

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

    const productIds = matchingProducts.map((p) => p.id);

    const supplierProducts = await prisma.supplierProduct.findMany({
      where: { productId: { in: productIds } },
      include: {
        supplier: { select: { id: true, name: true, company: true } },
      },
    });

    const allPrices = supplierProducts.map((sp) => sp.costPrice);
    const avgPrice =
      allPrices.length > 0
        ? allPrices.reduce((a, b) => a + b, 0) / allPrices.length
        : 0;

    const supplierMap = new Map<
      string,
      {
        supplierId: string;
        supplierName: string;
        supplierCompany: string | null;
        score: number;
        breakdown: Record<string, number>;
        matchingProducts: unknown[];
      }
    >();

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

      const productNormOem = normalizeOem(product.oem);
      if (product.oem.toUpperCase() === inquiry.partOem.toUpperCase()) {
        entry.breakdown.oemMatch = Math.max(entry.breakdown.oemMatch, 40);
      } else if (productNormOem === normalizedOem) {
        entry.breakdown.oemMatch = Math.max(entry.breakdown.oemMatch, 30);
      } else if (productNormOem.includes(normalizedOem) || normalizedOem.includes(productNormOem)) {
        entry.breakdown.oemMatch = Math.max(entry.breakdown.oemMatch, 20);
      }

      if (avgPrice > 0 && sp.costPrice > 0) {
        entry.breakdown.priceCompetitiveness = Math.max(
          entry.breakdown.priceCompetitiveness,
          Math.min(20, Math.round((avgPrice / sp.costPrice) * 10))
        );
      }

      entry.breakdown.stockAvailability = Math.max(
        entry.breakdown.stockAvailability,
        sp.stockQty >= quantity ? 10 : sp.stockQty > 0 ? 5 : 0
      );

      if (sp.leadTimeDays <= 3) entry.breakdown.leadTime = Math.max(entry.breakdown.leadTime, 10);
      else if (sp.leadTimeDays <= 7) entry.breakdown.leadTime = Math.max(entry.breakdown.leadTime, 7);
      else if (sp.leadTimeDays <= 14) entry.breakdown.leadTime = Math.max(entry.breakdown.leadTime, 4);
      else entry.breakdown.leadTime = Math.max(entry.breakdown.leadTime, 1);

      if (sp.isPreferred) entry.breakdown.isPreferred = 10;
      entry.breakdown.qualityGrade = Math.max(
        entry.breakdown.qualityGrade,
        QUALITY_SCORES[product.qualityGrade] || 0
      );
    }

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

    return NextResponse.json({
      inquiry,
      matches,
    });
  } catch (error) {
    console.error("Supplier match detail error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
