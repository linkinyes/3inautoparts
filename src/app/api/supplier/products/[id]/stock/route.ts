import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/epc_token=([^;]+)/);
  const token = match?.[1];
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const session = await verifyToken(token);
  if (!session || session.role !== "SUPPLIER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const supplierId = session.userId;

  try {
    const { stockQty } = await request.json();

    if (stockQty === undefined || typeof stockQty !== "number" || stockQty < 0) {
      return NextResponse.json({ error: "Valid stockQty (non-negative number) required" }, { status: 400 });
    }

    const sp = await prisma.supplierProduct.findFirst({
      where: { productId: id, supplierId },
    });
    if (!sp) {
      return NextResponse.json({ error: "Not found or unauthorized" }, { status: 404 });
    }

    const updated = await prisma.supplierProduct.update({
      where: { id: sp.id },
      data: { stockQty },
    });

    return NextResponse.json({ success: true, stockQty: updated.stockQty });
  } catch (e) {
    console.error("Update stock error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
