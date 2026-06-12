import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET(_request: NextRequest) {
  try {
    const suppliers = await prisma.supplier.findMany({
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ items: suppliers, total: suppliers.length });
  } catch (error) {
    console.error("Suppliers GET error:", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}
