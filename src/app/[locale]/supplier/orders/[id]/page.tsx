"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";

interface OrderProduct {
  id: string;
  oem: string;
  name: string;
  brand: string | null;
}

interface OrderItemData {
  id: string;
  productId: string;
  supplierId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  product: OrderProduct;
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

interface SupplierOrderDetail {
  id: string;
  userId: string;
  status: string;
  totalAmount: number;
  currency: string;
  shippingAddress: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemData[];
  shipments: ShipmentData[];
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

export default function SupplierOrderDetailPage() {
  const router = useRouter();
  const params = useParams();
  const orderId = params.id as string;

  const [order, setOrder] = useState<SupplierOrderDetail | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // Shipment form state
  const [trackingNumber, setTrackingNumber] = useState("");
  const [carrier, setCarrier] = useState("");
  const [shipmentStatus, setShipmentStatus] = useState("PREPARING");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState("");

  const fetchOrder = async () => {
    try {
      const res = await fetch("/api/supplier/orders");
      if (res.status === 401) { router.push("/supplier/login"); return; }
      const orders: SupplierOrderDetail[] = await res.json();
      const found = orders.find((o) => o.id === orderId);
      if (!found) { setError("Order not found"); return; }
      setOrder(found);
    } catch {
      setError("Failed to load order");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchOrder(); }, [orderId]);

  async function handleAddShipment() {
    if (!trackingNumber.trim()) {
      setMsg("Tracking number is required");
      return;
    }
    setSubmitting(true);
    setMsg("");

    try {
      const res = await fetch(`/api/orders/${orderId}/shipments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackingNumber: trackingNumber.trim(),
          carrier: carrier.trim() || null,
          status: shipmentStatus,
        }),
      });

      if (res.ok) {
        setMsg("Shipment created successfully");
        setTrackingNumber("");
        setCarrier("");
        setShipmentStatus("PREPARING");
        // Refresh order
        setTimeout(() => fetchOrder(), 500);
      } else {
        const d = await res.json();
        setMsg(d.error || "Failed to create shipment");
      }
    } catch {
      setMsg("Network error");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div style={{ padding: 40, color: "#666" }}>Loading...</div>;
  }

  if (error || !order) {
    return <div style={{ padding: 40, color: "#dc2626" }}>{error || "Order not found"}</div>;
  }

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 40 }}>
      <button
        onClick={() => router.push("/supplier/orders")}
        style={{
          background: "none",
          border: "none",
          color: "#2563eb",
          cursor: "pointer",
          fontSize: 14,
          marginBottom: 16,
          padding: 0,
        }}
      >
        &larr; Back to Orders
      </button>

      {/* Header */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 24,
      }}>
        <div>
          <h1 style={{ fontSize: 24, marginBottom: 4 }}>
            Order #{order.id.slice(0, 10)}
          </h1>
          <p style={{ fontSize: 13, color: "#94a3b8" }}>
            Created {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>
        <span style={{
          display: "inline-block",
          padding: "6px 16px",
          borderRadius: 20,
          fontSize: 13,
          fontWeight: 600,
          color: "#fff",
          background: statusColors[order.status] || "#94a3b8",
        }}>
          {order.status}
        </span>
      </div>

      {/* Order Items */}
      <div style={{
        background: "#fff",
        borderRadius: 12,
        padding: 24,
        boxShadow: "0 1px 8px rgba(0,0,0,0.05)",
        marginBottom: 20,
      }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, color: "#1e293b", marginBottom: 16 }}>
          Items You Supply
        </h2>

        {order.items.map((item) => (
          <div
            key={item.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "12px 0",
              borderBottom: "1px solid #f1f5f9",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{
                  background: "#e0e7ff",
                  color: "#3730a3",
                  padding: "2px 8px",
                  borderRadius: 4,
                  fontSize: 12,
                  fontWeight: 600,
                }}>
                  {item.product.oem}
                </span>
                <span style={{ fontSize: 14, fontWeight: 500, color: "#1e293b" }}>
                  {item.product.name}
                </span>
              </div>
              {item.product.brand && (
                <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>
                  {item.product.brand}
                </p>
              )}
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 13, color: "#64748b" }}>
                {order.currency} {item.unitPrice.toLocaleString()} x {item.quantity}
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, color: "#1e293b" }}>
                {order.currency} {item.totalPrice.toLocaleString()}
              </div>
            </div>
          </div>
        ))}

        <div style={{
          display: "flex",
          justifyContent: "flex-end",
          marginTop: 16,
          paddingTop: 16,
          borderTop: "2px solid #e2e8f0",
        }}>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 13, color: "#64748b" }}>Total Order Amount</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#1e293b" }}>
              {order.currency} {order.totalAmount.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Shipments Section */}
      <div style={{
        background: "#fff",
        borderRadius: 12,
        padding: 24,
        boxShadow: "0 1px 8px rgba(0,0,0,0.05)",
        marginBottom: 20,
      }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, color: "#1e293b", marginBottom: 16 }}>
          Shipments
        </h2>

        {order.shipments.length === 0 ? (
          <p style={{ fontSize: 14, color: "#94a3b8", marginBottom: 16 }}>
            No shipments created yet
          </p>
        ) : (
          <div style={{ marginBottom: 20 }}>
            {order.shipments.map((ship) => (
              <div
                key={ship.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px 0",
                  borderBottom: "1px solid #f1f5f9",
                }}
              >
                <div>
                  {ship.trackingNumber && (
                    <p style={{ fontSize: 14, fontFamily: "monospace", fontWeight: 500 }}>
                      {ship.trackingNumber}
                    </p>
                  )}
                  {ship.carrier && (
                    <p style={{ fontSize: 12, color: "#64748b" }}>{ship.carrier}</p>
                  )}
                  <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>
                    Created {new Date(ship.createdAt).toLocaleString()}
                  </p>
                </div>
                <span style={{
                  display: "inline-block",
                  padding: "3px 12px",
                  borderRadius: 12,
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#fff",
                  background: statusColors[ship.status] || "#94a3b8",
                }}>
                  {ship.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Add Shipment Form */}
        <div style={{
          borderTop: "1px solid #e2e8f0",
          paddingTop: 20,
        }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: "#374151", marginBottom: 12 }}>
            Add Shipment Tracking
          </h3>

          {msg && (
            <div style={{
              padding: "8px 14px",
              borderRadius: 6,
              marginBottom: 12,
              fontSize: 14,
              background: msg.includes("fail") || msg.includes("error") ? "#fef2f2" : "#f0fdf4",
              color: msg.includes("fail") || msg.includes("error") ? "#dc2626" : "#16a34a",
            }}>
              {msg}
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 4 }}>
                Tracking Number *
              </label>
              <input
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="e.g. 1Z999AA10123456784"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  fontSize: 14,
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 4 }}>
                Carrier
              </label>
              <input
                type="text"
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                placeholder="e.g. FedEx, DHL, UPS"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  fontSize: 14,
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 4 }}>
              Status
            </label>
            <select
              value={shipmentStatus}
              onChange={(e) => setShipmentStatus(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                fontSize: 14,
                boxSizing: "border-box",
              }}
            >
              <option value="PREPARING">PREPARING</option>
              <option value="IN_TRANSIT">IN_TRANSIT</option>
              <option value="DELIVERED">DELIVERED</option>
              <option value="RETURNED">RETURNED</option>
            </select>
          </div>

          <button
            onClick={handleAddShipment}
            disabled={submitting}
            style={{
              padding: "10px 24px",
              background: submitting ? "#93c5fd" : "#2563eb",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              cursor: submitting ? "not-allowed" : "pointer",
            }}
          >
            {submitting ? "Submitting..." : "Add Shipment"}
          </button>
        </div>
      </div>

      {/* Order Info */}
      {order.shippingAddress && (
        <div style={{
          background: "#fff",
          borderRadius: 12,
          padding: 24,
          boxShadow: "0 1px 8px rgba(0,0,0,0.05)",
        }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, color: "#1e293b", marginBottom: 8 }}>
            Shipping Address
          </h2>
          <p style={{ fontSize: 14, color: "#475569" }}>{order.shippingAddress}</p>
        </div>
      )}
    </div>
  );
}
