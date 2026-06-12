import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { verifyToken } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("epc_token")?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const payload = await verifyToken(token);
    if (!payload || payload.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [
      totalProducts,
      totalSuppliers,
      totalInquiries,
      totalOrders,
      ordersAgg,
      inquiriesQuoted,
      recentInquiries,
      recentOrders,
    ] = await Promise.all([
      prisma.product.count(),
      prisma.supplier.count(),
      prisma.inquiry.count(),
      prisma.order.count(),
      prisma.order.aggregate({ _sum: { totalAmount: true } }),
      prisma.inquiry.count({
        where: {
          status: { in: ["QUOTED", "SHIPPED", "COMPLETED"] },
        },
      }),
      prisma.inquiry.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          product: { select: { name: true, oem: true } },
        },
      }),
      prisma.order.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const totalRevenue = ordersAgg._sum.totalAmount || 0;
    const ordersCreated = await prisma.order.count();
    const conversionRate =
      inquiriesQuoted > 0
        ? Math.round((ordersCreated / inquiriesQuoted) * 10000) / 100
        : 0;

    return NextResponse.json({
      totalProducts,
      totalSuppliers,
      totalInquiries,
      totalOrders,
      totalRevenue,
      conversionRate,
      recentInquiries,
      recentOrders,
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
