"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface OrderProduct {
  id: string;
  oem: string;
  name: string;
  brand: string | null;
}

interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  product: OrderProduct;
}

interface SupplierOrder {
  id: string;
  userId: string;
  status: string;
  totalAmount: number;
  currency: string;
  createdAt: string;
  items: OrderItem[];
  shipments: { id: string; status: string; trackingNumber?: string }[];
  supplier: { id: string; name: string; company: string | null };
}

const statusColors: Record<string, string> = {
  PENDING: "#f59e0b",
  PAID: "#3b82f6",
  PROCESSING: "#8b5cf6",
  SHIPPED: "#06b6d4",
  DELIVERED: "#10b981",
  CANCELLED: "#ef4444",
};

export default function SupplierOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<SupplierOrder[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/supplier/orders")
      .then((r) => {
        if (r.status === 401) router.push("/supplier/login");
        return r.json();
      })
      .then((d) => {
        if (d.error) setError(d.error);
        else setOrders(d);
      })
      .catch(() => setError("Failed to load orders"))
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return <div style={{ padding: 40, color: "#666" }}>Loading...</div>;
  }

  if (error) {
    return <div style={{ padding: 40, color: "#dc2626" }}>{error}</div>;
  }

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: 40 }}>
      <h1 style={{ fontSize: 28, marginBottom: 24 }}>Orders</h1>

      {orders.length === 0 && (
        <div style={{
          textAlign: "center",
          padding: 60,
          color: "#94a3b8",
          background: "#fff",
          borderRadius: 12,
          boxShadow: "0 1px 8px rgba(0,0,0,0.05)",
        }}>
          No orders yet.
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {orders.map((order) => {
          const primaryItem = order.items[0];
          const statusColor = statusColors[order.status] || "#94a3b8";

          return (
            <Link
              key={order.id}
              href={`/supplier/orders/${order.id}`}
              style={{
                background: "#fff",
                borderRadius: 10,
                padding: 20,
                boxShadow: "0 1px 8px rgba(0,0,0,0.05)",
                display: "flex",
                alignItems: "center",
                gap: 20,
                textDecoration: "none",
                color: "inherit",
              }}
            >
              {/* Order ID */}
              <div style={{ minWidth: 120 }}>
                <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 2 }}>
                  Order ID
                </div>
                <div style={{ fontSize: 14, fontFamily: "monospace", fontWeight: 600, color: "#1e293b" }}>
                  #{order.id.slice(0, 10)}
                </div>
              </div>

              {/* Product Info */}
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  {primaryItem && (
                    <span style={{
                      background: "#e0e7ff",
                      color: "#3730a3",
                      padding: "2px 8px",
                      borderRadius: 4,
                      fontSize: 12,
                      fontWeight: 600,
                    }}>
                      {primaryItem.product.oem}
                    </span>
                  )}
                  {primaryItem?.product.name && (
                    <span style={{ fontSize: 14, color: "#334155", fontWeight: 500 }}>
                      {primaryItem.product.name}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 13, color: "#64748b" }}>
                  Qty: {order.items.reduce((sum, i) => sum + i.quantity, 0)}
                  {" · "}
                  {order.items.length} item(s)
                </div>
              </div>

              {/* Total */}
              <div style={{ textAlign: "right", minWidth: 100 }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: "#1e293b" }}>
                  {order.currency} {order.totalAmount.toLocaleString()}
                </div>
              </div>

              {/* Status */}
              <div style={{ minWidth: 100, textAlign: "right" }}>
                <span style={{
                  display: "inline-block",
                  padding: "4px 12px",
                  borderRadius: 20,
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#fff",
                  background: statusColor,
                }}>
                  {order.status}
                </span>
              </div>

              {/* Arrow */}
              <div style={{ color: "#94a3b8", fontSize: 18 }}>&rarr;</div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
