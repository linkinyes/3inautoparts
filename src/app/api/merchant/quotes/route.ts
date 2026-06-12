import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { inquiryId, supplierId, price, currency, stockQuantity, leadTimeDays, notes } = body;

    if (!inquiryId || !supplierId || price === undefined || price === null) {
      return NextResponse.json(
        { error: "缺少必填参数: inquiryId, supplierId, price" },
        { status: 400 }
      );
    }

    const inquiry = await prisma.inquiry.findUnique({ where: { id: inquiryId } });
    if (!inquiry) {
      return NextResponse.json(
        { error: "询价记录不存在" },
        { status: 404 }
      );
    }

    const supplier = await prisma.supplier.findUnique({ where: { id: supplierId } });
    if (!supplier) {
      return NextResponse.json(
        { error: "供应商不存在" },
        { status: 404 }
      );
    }

    const quote = await prisma.inquiryQuote.create({
      data: {
        inquiryId,
        supplierId,
        price,
        currency: currency || "CNY",
        stockQuantity: stockQuantity ?? 0,
        leadTimeDays: leadTimeDays ?? 7,
        notes: notes || null,
      },
    });

    // 更新 Inquiry 状态为 QUOTED
    await prisma.inquiry.update({
      where: { id: inquiryId },
      data: { status: "QUOTED", quotedAt: new Date() },
    });

    return NextResponse.json({ success: true, id: quote.id });
  } catch (error) {
    console.error("Merchant quotes POST error:", error);
    return NextResponse.json(
      { error: "服务器内部错误" },
      { status: 500 }
    );
  }
}
