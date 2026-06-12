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

    const [counts, analysis] = await Promise.all([
      Promise.all([
        prisma.inquiry.count({ where: { status: "PENDING" } }),
        prisma.inquiry.count({ where: { status: "PROCESSING" } }),
        prisma.inquiry.count({ where: { status: "QUOTED" } }),
        prisma.inquiry.count({ where: { status: "SHIPPED" } }),
        prisma.inquiry.count({ where: { status: "COMPLETED" } }),
        prisma.inquiry.count({ where: { status: "CANCELLED" } }),
        prisma.inquiry.count({
          where: { orders: { some: {} } },
        }),
      ]),
      Promise.all([
        prisma.inquiry.findMany({
          where: {
            quotedAt: { not: null },
            createdAt: { not: undefined },
          },
          select: { createdAt: true, quotedAt: true },
        }),
        prisma.inquiry.findMany({
          where: {
            orders: { some: {} },
          },
          select: {
            createdAt: true,
            orders: { select: { createdAt: true }, take: 1, orderBy: { createdAt: "asc" } },
          },
        }),
        prisma.inquiry.groupBy({
          by: ["merchantId"],
          _count: { id: true },
          where: { merchantId: { not: null } },
          orderBy: { _count: { id: "desc" } },
        }),
      ]),
    ]);

    const [
      pending,
      processing,
      quoted,
      shipped,
      completed,
      cancelled,
      inquiriesWithOrders,
    ] = counts as [number, number, number, number, number, number, number];

    const [
      inquiriesWithQuotes,
      inquiriesWithOrdersData,
      merchantDistribution,
    ] = analysis as [
      { createdAt: Date; quotedAt: Date }[],
      { createdAt: Date; orders: { createdAt: Date }[] }[],
      { merchantId: string; _count: { id: number } }[],
    ];

    // Calculate avg time to quote (hours)
    let avgTimeToQuote = 0;
    if (inquiriesWithQuotes.length > 0) {
      const totalHours = inquiriesWithQuotes.reduce((sum, i) => {
        const diff = i.quotedAt!.getTime() - i.createdAt.getTime();
        return sum + diff / (1000 * 60 * 60);
      }, 0);
      avgTimeToQuote = Math.round((totalHours / inquiriesWithQuotes.length) * 10) / 10;
    }

    // Calculate avg time to order (hours)
    let avgTimeToOrder = 0;
    if (inquiriesWithOrdersData.length > 0) {
      const totalHours = inquiriesWithOrdersData.reduce((sum, i) => {
        const orderCreated = i.orders[0]?.createdAt;
        if (orderCreated) {
          const diff = orderCreated.getTime() - i.createdAt.getTime();
          return sum + diff / (1000 * 60 * 60);
        }
        return sum;
      }, 0);
      avgTimeToOrder = Math.round((totalHours / inquiriesWithOrdersData.length) * 10) / 10;
    }

    const total = pending + processing + quoted + shipped + completed + cancelled;

    return NextResponse.json({
      stages: {
        PENDING: pending,
        PROCESSING: processing,
        QUOTED: quoted,
        SHIPPED: shipped,
        ORDERED: inquiriesWithOrders,
        COMPLETED: completed,
        CANCELLED: cancelled,
      },
      total,
      avgTimeToQuote,
      avgTimeToOrder,
      topSources: merchantDistribution.slice(0, 10).map((m) => ({
        merchantId: m.merchantId,
        count: m._count.id,
      })),
    });
  } catch (error) {
    console.error("Inquiry funnel error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
