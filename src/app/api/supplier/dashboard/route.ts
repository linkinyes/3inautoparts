import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  // Manual token verification for API-only use
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/epc_token=([^;]+)/);
  const token = match?.[1];

  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const session = await verifyToken(token);
  if (!session || session.role !== "SUPPLIER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supplierId = session.userId;

  try {
    // Product count
    const productCount = await prisma.supplierProduct.count({
      where: { supplierId },
    });

    // Total stock
    const stockResult = await prisma.supplierProduct.aggregate({
      where: { supplierId },
      _sum: { stockQty: true },
    });
    const totalStock = stockResult._sum.stockQty ?? 0;

    // Pending inquiry count (inquiries where this supplier hasn't quoted yet)
    const pendingInquiryCount = await prisma.inquiry.count({
      where: {
        status: "PENDING",
      },
    });

    // Quoted count
    const quotedCount = await prisma.inquiryQuote.count({
      where: { supplierId },
    });

    return NextResponse.json({
      productCount,
      totalStock,
      pendingInquiryCount,
      quotedCount,
    });
  } catch (e) {
    console.error("Dashboard error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
