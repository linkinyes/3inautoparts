import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { status } = body;

    if (!id) {
      return NextResponse.json({ error: "缺少通知 ID" }, { status: 400 });
    }

    if (status !== "SENT" && status !== "FAILED") {
      return NextResponse.json(
        { error: "无效状态，仅允许 SENT 或 FAILED" },
        { status: 400 }
      );
    }

    const existing = await prisma.notification.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "通知不存在" }, { status: 404 });
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: {
        status,
        sentAt: status === "SENT" ? new Date() : undefined,
      },
    });

    return NextResponse.json({ success: true, id: updated.id });
  } catch (error) {
    console.error("Notification PATCH error:", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}
