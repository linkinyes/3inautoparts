import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { sendInquiryNotification } from "@/lib/notifications/notification-service";

interface InquiryPayload {
  vin?: string | null;
  partOem?: string | null;
  quantity?: number;
  notes?: string | null;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50")));

    const where: Record<string, unknown> = {};
    if (status) {
      where.status = status;
    }

    const inquiries = await prisma.inquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        product: { select: { name: true, oem: true } },
      },
    });

    return NextResponse.json(inquiries);
  } catch (error) {
    console.error("Inquiry GET error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as InquiryPayload;
    const { vin, partOem, quantity, notes } = body;

    if (!vin && !partOem) {
      return NextResponse.json(
        { error: "VIN 码和 OEM 编号至少填写一个" },
        { status: 400 }
      );
    }

    const inquiry = await prisma.inquiry.create({
      data: {
        userId: null,
        vin: vin ?? null,
        partOem: partOem ?? null,
        quantity: quantity && quantity > 0 ? quantity : 1,
        notes: notes ?? null,
        status: "PENDING",
      },
    });

    // 逐条创建通知并异步发送邮件
    const suppliers = await prisma.supplier.findMany();
    for (const supplier of suppliers) {
      const notification = await prisma.notification.create({
        data: {
          type: "NEW_INQUIRY",
          recipient: supplier.email,
          subject: `新询价 #${inquiry.id.slice(0, 8)}`,
          content: `收到新询价:\n${inquiry.vin ? `VIN: ${inquiry.vin}\n` : ''}${inquiry.partOem ? `OEM: ${inquiry.partOem}\n` : ''}数量: ${inquiry.quantity}${inquiry.notes ? `\n备注: ${inquiry.notes}` : ''}`,
        },
      });

      // 异步发送邮件（不阻塞 API 响应）
      sendInquiryNotification(
        supplier.email,
        supplier.name,
        inquiry.id,
        inquiry.vin,
        inquiry.partOem,
        inquiry.quantity,
        inquiry.notes,
        notification.id
      ).catch((err) => console.error(`Failed to send notification ${notification.id}:`, err));
    }

    return NextResponse.json({ success: true, id: inquiry.id }, { status: 201 });
  } catch (error) {
    console.error("Inquiry API error:", error);
    return NextResponse.json(
      { error: "服务器内部错误" },
      { status: 500 }
    );
  }
}