import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { company, contactName, email, phone, country, website, productCategories, notes } = body;

    if (!company || !contactName || !email || !phone) {
      return NextResponse.json(
        { error: "公司名称、联系人、邮箱、电话为必填项" },
        { status: 400 }
      );
    }

    // 检查是否已申请
    const existing = await prisma.supplierApplication.findFirst({
      where: { email, status: "PENDING" },
    });
    if (existing) {
      return NextResponse.json(
        { error: "该邮箱已有待审核的申请" },
        { status: 409 }
      );
    }

    const application = await prisma.supplierApplication.create({
      data: {
        company,
        contactName,
        email,
        phone,
        country: country || null,
        website: website || null,
        productCategories: productCategories || null,
        notes: notes || null,
      },
    });

    return NextResponse.json(
      { success: true, id: application.id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Partner apply error:", error);
    return NextResponse.json(
      { error: "服务器内部错误" },
      { status: 500 }
    );
  }
}