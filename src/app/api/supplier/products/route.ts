import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/epc_token=([^;]+)/);
  const token = match?.[1];
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const session = await verifyToken(token);
  if (!session || session.role !== "SUPPLIER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supplierId = session.userId;

  try {
    const products = await prisma.supplierProduct.findMany({
      where: { supplierId },
      include: {
        product: {
          include: {
            images: { orderBy: { sortOrder: "asc" } },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    // Transform for frontend
    const result = products.map((sp) => ({
      supplierProductId: sp.id,
      productId: sp.product.id,
      oem: sp.product.oem,
      oemNormalized: sp.product.oemNormalized,
      description: sp.product.description,
      weightKg: sp.product.weightKg,
      moq: sp.product.moq,
      warrantyMonths: sp.product.warrantyMonths,
      qualityGrade: sp.product.qualityGrade,
      category: sp.product.category,
      brand: sp.product.brand,
      costPrice: sp.costPrice,
      currency: sp.currency,
      stockQty: sp.stockQty,
      leadTimeDays: sp.leadTimeDays,
      images: sp.product.images,
    }));

    return NextResponse.json(result);
  } catch (e) {
    console.error("Products error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
