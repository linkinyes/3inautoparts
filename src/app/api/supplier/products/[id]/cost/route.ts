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
    const { costPrice, currency, leadTimeDays } = await request.json();

    const sp = await prisma.supplierProduct.findFirst({
      where: { productId: id, supplierId },
    });
    if (!sp) {
      return NextResponse.json({ error: "Not found or unauthorized" }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (costPrice !== undefined) updateData.costPrice = costPrice;
    if (currency !== undefined) updateData.currency = currency;
    if (leadTimeDays !== undefined) updateData.leadTimeDays = leadTimeDays;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "No updatable fields provided" }, { status: 400 });
    }

    const updated = await prisma.supplierProduct.update({
      where: { id: sp.id },
      data: updateData,
    });

    return NextResponse.json({ success: true, supplierProduct: updated });
  } catch (e) {
    console.error("Update cost error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
