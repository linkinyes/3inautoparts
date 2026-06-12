import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "缺少询价 ID" },
        { status: 400 }
      );
    }

    const inquiry = await prisma.inquiry.findUnique({ where: { id } });
    if (!inquiry) {
      return NextResponse.json(
        { error: "询价记录不存在" },
        { status: 404 }
      );
    }

    const quotes = await prisma.inquiryQuote.findMany({
      where: { inquiryId: id },
      orderBy: { createdAt: "desc" },
      include: {
        supplier: {
          select: { name: true, company: true, country: true },
        },
      },
    });

    return NextResponse.json(quotes);
  } catch (error) {
    console.error("Inquiry quotes GET error:", error);
    return NextResponse.json(
      { error: "服务器内部错误" },
      { status: 500 }
    );
  }
}
