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
    // Verify this supplier has access to this product
    const sp = await prisma.supplierProduct.findFirst({
      where: { productId: id, supplierId },
    });
    if (!sp) {
      return NextResponse.json({ error: "Not found or unauthorized" }, { status: 404 });
    }

    const { description, weightKg, moq, warrantyMonths } = await request.json();

    // Only allow these fields to be updated
    const updateData: Record<string, unknown> = {};
    if (description !== undefined) updateData.description = description;
    if (weightKg !== undefined) updateData.weightKg = weightKg;
    if (moq !== undefined) updateData.moq = moq;
    if (warrantyMonths !== undefined) updateData.warrantyMonths = warrantyMonths;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "No updatable fields provided" }, { status: 400 });
    }

    const updated = await prisma.product.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true, product: updated });
  } catch (e) {
    console.error("Edit product error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
