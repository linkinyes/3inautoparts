import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json({ error: "Order ID required" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: { include: { product: true } },
        shipments: { orderBy: { createdAt: "desc" } },
        inquiry: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Fetch suppliers for each item (no direct relation on OrderItem)
    const supplierIds = [...new Set(order.items.map((i) => i.supplierId).filter(Boolean))];
    const suppliers = supplierIds.length > 0
      ? await prisma.supplier.findMany({
          where: { id: { in: supplierIds } },
          select: { id: true, name: true, company: true, email: true, country: true },
        })
      : [];

    const supplierMap = new Map(suppliers.map((s) => [s.id, s]));

    return NextResponse.json({
      ...order,
      items: order.items.map((item) => ({
        ...item,
        supplier: supplierMap.get(item.supplierId) || null,
      })),
    });
  } catch (error) {
    console.error("Get order error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
