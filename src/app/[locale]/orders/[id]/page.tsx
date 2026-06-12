"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";

interface OrderProduct {
  id: string;
  oem: string;
  name: string;
  brand: string | null;
  imageUrl: string | null;
}

interface SupplierInfo {
  id: string;
  name: string;
  company: string | null;
  email: string;
  country: string | null;
}

interface OrderItemData {
  id: string;
  productId: string;
  supplierId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  product: OrderProduct;
  supplier: SupplierInfo | null;
}

interface ShipmentData {
  id: string;
  trackingNumber: string | null;
  carrier: string | null;
  status: string;
  shippedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
}

interface OrderDetail {
  id: string;
  userId: string;
  inquiryId: string | null;
  status: string;
  totalAmount: number;
  currency: string;
  shippingAddress: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemData[];
  shipments: ShipmentData[];
  inquiry: { id: string; partOem: string | null } | null;
}

const STEP_LABELS: Record<string, string> = {
  PENDING: "Pending",
  PAID: "Paid",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
};

const STATUS_ORDER = ["PENDING", "PAID", "PROCESSING", "SHIPPED", "DELIVERED"];

const statusColors: Record<string, string> = {
  PENDING: "bg-amber-500",
  PAID: "bg-blue-500",
  PROCESSING: "bg-purple-500",
  SHIPPED: "bg-cyan-500",
  DELIVERED: "bg-emerald-500",
  CANCELLED: "bg-red-500",
};

export default function CustomerOrderDetailPage() {
  const router = useRouter();
  const params = useParams();
  const orderId = params.id as string;

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/orders/${orderId}`)
      .then((r) => {
        if (!r.ok) throw new Error(r.status === 404 ? "Order not found" : "Failed to load");
        return r.json();
      })
      .then((d) => setOrder(d))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-red-400">{error || "Order not found"}</p>
      </div>
    );
  }

  const currentStepIndex = order.status === "CANCELLED"
    ? -1
    : STATUS_ORDER.indexOf(order.status);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-16">
        {/* Back link */}
        <a href="/orders" className="text-sm text-primary hover:text-primary transition mb-6 inline-block">
          &larr; Back to Orders
        </a>

        {/* Header */}
        <div className="flex flex-wrap items-center gap-4 mb-8">
          <h1 className="text-2xl font-bold text-foreground">Order #{order.id.slice(0, 10)}</h1>
          <span className={`inline-flex text-xs font-medium px-3 py-1 rounded-full text-foreground ${statusColors[order.status] || "bg-muted"}`}>
            {order.status}
          </span>
        </div>

        {/* Status Timeline */}
        <div className="rounded-2xl bg-card border border-border p-6 mb-8">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-6">
            Order Progress
          </h2>

          {order.status === "CANCELLED" ? (
            <div className="flex items-center gap-3 p-4 rounded-lg bg-red-900/20 border border-red-800">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <span className="text-red-400 font-medium">This order has been cancelled</span>
            </div>
          ) : (
            <div className="relative">
              {/* Connector line */}
              <div className="absolute top-4 left-4 right-4 h-0.5 bg-card" style={{ width: "calc(100% - 32px)" }} />

              <div className="relative flex justify-between">
                {STATUS_ORDER.map((step, idx) => {
                  const isCompleted = idx <= currentStepIndex;
                  const isCurrent = idx === currentStepIndex;

                  return (
                    <div key={step} className="flex flex-col items-center gap-2" style={{ flex: 1 }}>
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold z-10
                          ${isCompleted ? statusColors[step] + " text-foreground" : "bg-card text-muted-foreground"}`}
                      >
                        {isCompleted ? "✓" : idx + 1}
                      </div>
                      <span className={`text-xs ${isCurrent ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                        {STEP_LABELS[step]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Order Items */}
        <div className="rounded-2xl bg-card border border-border p-6 mb-8">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
            Items
          </h2>

          <div className="space-y-3">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-4 rounded-lg bg-card border border-border"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                    {item.product.imageUrl ? (
                      <Image
                        src={item.product.imageUrl}
                        alt=""
                        width={48}
                        height={48}
                        className="w-full h-full object-cover rounded-lg"
                      />
                    ) : (
                      <span className="text-muted-foreground text-xs">IMG</span>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-muted text-foreground">
                        {item.product.oem}
                      </span>
                      <span className="text-sm font-medium text-muted-foreground">
                        {item.product.name}
                      </span>
                    </div>
                    {item.product.brand && (
                      <p className="text-xs text-muted-foreground mt-1">{item.product.brand}</p>
                    )}
                    {item.supplier && (
                      <p className="text-xs text-muted-foreground">
                        Supplier: {item.supplier.name}
                        {item.supplier.company ? ` (${item.supplier.company})` : ""}
                      </p>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-sm text-foreground">
                    {order.currency === "CNY" ? "¥" : order.currency}
                    {item.unitPrice.toLocaleString()} x {item.quantity}
                  </div>
                  <div className="text-base font-semibold text-foreground mt-0.5">
                    {order.currency === "CNY" ? "¥" : order.currency}
                    {item.totalPrice.toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Total */}
          <div className="flex justify-end mt-4 pt-4 border-t border-border">
            <div className="text-right">
              <div className="text-sm text-muted-foreground">Total</div>
              <div className="text-2xl font-bold text-foreground">
                {order.currency === "CNY" ? "¥" : order.currency}
                {order.totalAmount.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {/* Shipments */}
        <div className="rounded-2xl bg-card border border-border p-6 mb-8">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">
            Shipments
          </h2>

          {order.shipments.length === 0 ? (
            <p className="text-muted-foreground text-sm">No shipments yet</p>
          ) : (
            <div className="space-y-3">
              {order.shipments.map((ship) => (
                <div
                  key={ship.id}
                  className="flex items-center justify-between p-4 rounded-lg bg-card border border-border"
                >
                  <div>
                    {ship.trackingNumber && (
                      <p className="text-sm font-mono text-foreground">
                        {ship.trackingNumber}
                      </p>
                    )}
                    {ship.carrier && (
                      <p className="text-xs text-muted-foreground">{ship.carrier}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <span className={`inline-flex text-xs font-medium px-2.5 py-1 rounded-full text-foreground ${statusColors[ship.status] || "bg-muted"}`}>
                      {ship.status}
                    </span>
                    {ship.shippedAt && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Shipped: {new Date(ship.shippedAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Order Info */}
        {order.notes && (
          <div className="rounded-2xl bg-card border border-border p-6">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Notes
            </h2>
            <p className="text-sm text-muted-foreground">{order.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}
