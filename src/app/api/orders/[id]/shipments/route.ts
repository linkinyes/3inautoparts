import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: orderId } = await params;

    if (!orderId) {
      return NextResponse.json({ error: "Order ID required" }, { status: 400 });
    }

    const body = await request.json();
    const { trackingNumber, carrier, status: shipmentStatus } = body as {
      trackingNumber?: string;
      carrier?: string;
      status?: string;
    };

    // Verify order exists
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Create shipment in a transaction with optional order status update
    const shipment = await prisma.$transaction(async (tx) => {
      const created = await tx.shipment.create({
        data: {
          orderId,
          trackingNumber: trackingNumber || null,
          carrier: carrier || null,
          status: (shipmentStatus as "PREPARING" | "IN_TRANSIT" | "DELIVERED" | "RETURNED") || "PREPARING",
        },
      });

      // Update order status based on shipment status
      if (shipmentStatus === "IN_TRANSIT") {
        await tx.order.update({
          where: { id: orderId },
          data: { status: "SHIPPED" },
        });
      } else if (shipmentStatus === "DELIVERED") {
        await tx.order.update({
          where: { id: orderId },
          data: { status: "DELIVERED" },
        });
      }

      return created;
    });

    return NextResponse.json({ success: true, shipment }, { status: 201 });
  } catch (error) {
    console.error("Create shipment error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
