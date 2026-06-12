import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  try {
    // Read session via cookie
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

    // Find orders that have items from this supplier
    const orders = await prisma.order.findMany({
      where: {
        items: {
          some: { supplierId },
        },
      },
      include: {
        items: {
          where: { supplierId },
          include: { product: true },
        },
        shipments: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    });

    // Fetch supplier info
    const supplier = await prisma.supplier.findUnique({
      where: { id: supplierId },
      select: { id: true, name: true, company: true },
    });

    const result = orders.map((order) => ({
      ...order,
      supplier,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error("Supplier orders error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
