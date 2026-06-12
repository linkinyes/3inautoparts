import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { inquiryId, quoteId } = body;

    if (!inquiryId || !quoteId) {
      return NextResponse.json(
        { error: "inquiryId and quoteId are required" },
        { status: 400 }
      );
    }

    // Fetch quote and verify it belongs to inquiry
    const quote = await prisma.inquiryQuote.findUnique({
      where: { id: quoteId },
      include: { inquiry: true },
    });

    if (!quote) {
      return NextResponse.json({ error: "Quote not found" }, { status: 404 });
    }

    if (quote.inquiryId !== inquiryId) {
      return NextResponse.json(
        { error: "Quote does not belong to this inquiry" },
        { status: 400 }
      );
    }

    // Verify inquiry status
    if (quote.inquiry.status !== "PENDING" && quote.inquiry.status !== "PROCESSING") {
      return NextResponse.json(
        { error: `Cannot create order: inquiry status is ${quote.inquiry.status}` },
        { status: 400 }
      );
    }

    // Look up product by OEM
    const product = quote.inquiry.partOem
      ? await prisma.product.findUnique({ where: { oem: quote.inquiry.partOem } })
      : null;

    if (!product && quote.inquiry.partOem) {
      return NextResponse.json(
        { error: `Product not found for OEM: ${quote.inquiry.partOem}` },
        { status: 404 }
      );
    }

    const quantity = quote.inquiry.quantity;
    const unitPrice = quote.price;
    const totalAmount = unitPrice * quantity;

    // Create order, order item, and update inquiry status in a transaction
    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          userId: quote.inquiry.userId || "anonymous",
          inquiryId,
          totalAmount,
          currency: quote.currency,
          status: "PENDING",
          items: {
            create: {
              productId: product?.id || "",
              supplierId: quote.supplierId,
              quantity,
              unitPrice,
              totalPrice: totalAmount,
            },
          },
        },
        include: {
          items: { include: { product: true } },
          inquiry: true,
        },
      });

      await tx.inquiry.update({
        where: { id: inquiryId },
        data: { status: "QUOTED" },
      });

      return created;
    });

    return NextResponse.json({ success: true, order }, { status: 201 });
  } catch (error) {
    console.error("Create order error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
