import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import type { InquiryStatus } from "@/app/[locale]/merchant/types";

interface PatchPayload {
  id: string;
  status?: string;
  quotedPrice?: number;
  notes?: string | null;
}

const VALID_STATUSES = ["PENDING", "PROCESSING", "QUOTED", "SHIPPED", "COMPLETED", "CANCELLED"];

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get("pageSize") || "20")));
  const status = searchParams.get("status");
  const vin = searchParams.get("vin");
  const oem = searchParams.get("oem");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = {};

  if (status && VALID_STATUSES.includes(status)) {
    where.status = status as InquiryStatus;
  }
  if (vin) {
    where.vin = { contains: vin, mode: "insensitive" };
  }
  if (oem) {
    where.partOem = { contains: oem, mode: "insensitive" };
  }

  const [total, items] = await Promise.all([
    prisma.inquiry.count({ where }),
    prisma.inquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return NextResponse.json({ total, page, pageSize, items });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as PatchPayload;
    const { id, status, quotedPrice, notes } = body;

    if (!id) {
      return NextResponse.json(
        { error: "缺少询价 ID" },
        { status: 400 }
      );
    }

    const existing = await prisma.inquiry.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "询价记录不存在" },
        { status: 404 }
      );
    }

    const updateData: Record<string, unknown> = {};

    if (status) {
      if (!VALID_STATUSES.includes(status)) {
        return NextResponse.json(
          { error: `无效状态: ${status}` },
          { status: 400 }
        );
      }
      updateData.status = status;
    }

    if (quotedPrice !== undefined) {
      updateData.quotedPrice = quotedPrice;
      updateData.quotedAt = new Date();
    }

    if (notes !== undefined) {
      updateData.notes = notes;
    }

    const updated = await prisma.inquiry.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true, id: updated.id });
  } catch (error) {
    console.error("Merchant inquiry PATCH error:", error);
    return NextResponse.json(
      { error: "服务器内部错误" },
      { status: 500 }
    );
  }
}