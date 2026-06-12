import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import prisma from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    // Read session via cookie
    const cookie = request.headers.get("cookie") || "";
    const match = cookie.match(/epc_token=([^;]+)/);
    const token = match?.[1];

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const session = await verifyToken(token);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.userId;
    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get("status");

    const where: Record<string, unknown> = { userId };
    if (statusFilter) {
      where.status = statusFilter;
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: {
          include: { product: true },
        },
        shipments: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    });

    // Fetch suppliers for all items
    const allSupplierIds = [
      ...new Set(
        orders.flatMap((o) => o.items.map((i) => i.supplierId).filter(Boolean))
      ),
    ];
    const suppliers = allSupplierIds.length > 0
      ? await prisma.supplier.findMany({
          where: { id: { in: allSupplierIds } },
          select: { id: true, name: true, company: true, email: true, country: true },
        })
      : [];
    const supplierMap = new Map(suppliers.map((s) => [s.id, s]));

    const result = orders.map((order) => ({
      ...order,
      items: order.items.map((item) => ({
        ...item,
        supplier: supplierMap.get(item.supplierId) || null,
      })),
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error("List orders error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
