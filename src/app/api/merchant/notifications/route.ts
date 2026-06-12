import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get("pageSize") || "20")));
    const status = searchParams.get("status");
    const recipient = searchParams.get("recipient");

    const where: Record<string, any> = {};
    if (status) where.status = status;
    if (recipient) where.recipient = recipient;

    const [total, items] = await Promise.all([
      prisma.notification.count({ where }),
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return NextResponse.json({ total, page, pageSize, items });
  } catch (error) {
    console.error("Notifications GET error:", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}
