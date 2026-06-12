"use client";

import { useEffect, useState } from "react";

interface DashboardData {
  totalProducts: number;
  totalSuppliers: number;
  totalInquiries: number;
  totalOrders: number;
  totalRevenue: number;
  conversionRate: number;
  recentInquiries: {
    id: string;
    partOem: string | null;
    quantity: number;
    status: string;
    createdAt: string;
    product: { name: string; oem: string } | null;
  }[];
  recentOrders: {
    id: string;
    totalAmount: number;
    currency: string;
    status: string;
    createdAt: string;
  }[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/dashboard")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch((e) => {
        setError(e.message);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div style={{ padding: 32, color: "#64748b" }}>Loading...</div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 32, color: "#ef4444" }}>Error: {error}</div>
    );
  }

  if (!data) return null;

  const kpis = [
    { label: "Products", value: data.totalProducts, color: "#3b82f6" },
    { label: "Suppliers", value: data.totalSuppliers, color: "#10b981" },
    { label: "Inquiries", value: data.totalInquiries, color: "#f59e0b" },
    { label: "Orders", value: data.totalOrders, color: "#8b5cf6" },
    { label: "Revenue", value: `${data.totalRevenue.toLocaleString()} CNY`, color: "#f97316" },
    { label: "Conversion", value: `${data.conversionRate}%`, color: "#06b6d4" },
  ];

  return (
    <div style={{ padding: 32 }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24, color: "#1e293b" }}>
        Admin Dashboard
      </h1>

      {/* KPI Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 16,
          marginBottom: 32,
        }}
      >
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            style={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: 8,
              padding: "20px 16px",
            }}
          >
            <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8, fontWeight: 500 }}>
              {kpi.label}
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: kpi.color }}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Two columns */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 24,
        }}
      >
        {/* Recent Inquiries */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            padding: 20,
          }}
        >
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16, color: "#1e293b" }}>
            Recent Inquiries
          </h2>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                <th style={{ textAlign: "left", padding: "8px 4px", color: "#64748b", fontWeight: 500 }}>ID</th>
                <th style={{ textAlign: "left", padding: "8px 4px", color: "#64748b", fontWeight: 500 }}>OEM</th>
                <th style={{ textAlign: "center", padding: "8px 4px", color: "#64748b", fontWeight: 500 }}>Qty</th>
                <th style={{ textAlign: "left", padding: "8px 4px", color: "#64748b", fontWeight: 500 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recentInquiries.map((inq) => (
                <tr key={inq.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "8px 4px", color: "#475569", fontFamily: "monospace" }}>
                    {inq.id.slice(0, 8)}
                  </td>
                  <td style={{ padding: "8px 4px", color: "#1e293b" }}>
                    {inq.partOem || (inq.product?.oem) || "-"}
                  </td>
                  <td style={{ padding: "8px 4px", textAlign: "center", color: "#475569" }}>
                    {inq.quantity}
                  </td>
                  <td style={{ padding: "8px 4px" }}>
                    <StatusBadge status={inq.status} />
                  </td>
                </tr>
              ))}
              {data.recentInquiries.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ padding: 16, textAlign: "center", color: "#94a3b8" }}>
                    No inquiries yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Recent Orders */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            padding: 20,
          }}
        >
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16, color: "#1e293b" }}>
            Recent Orders
          </h2>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                <th style={{ textAlign: "left", padding: "8px 4px", color: "#64748b", fontWeight: 500 }}>ID</th>
                <th style={{ textAlign: "right", padding: "8px 4px", color: "#64748b", fontWeight: 500 }}>Amount</th>
                <th style={{ textAlign: "left", padding: "8px 4px", color: "#64748b", fontWeight: 500 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recentOrders.map((ord) => (
                <tr key={ord.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "8px 4px", color: "#475569", fontFamily: "monospace" }}>
                    {ord.id.slice(0, 8)}
                  </td>
                  <td style={{ padding: "8px 4px", textAlign: "right", color: "#1e293b" }}>
                    {ord.totalAmount.toLocaleString()} {ord.currency}
                  </td>
                  <td style={{ padding: "8px 4px" }}>
                    <StatusBadge status={ord.status} />
                  </td>
                </tr>
              ))}
              {data.recentOrders.length === 0 && (
                <tr>
                  <td colSpan={3} style={{ padding: 16, textAlign: "center", color: "#94a3b8" }}>
                    No orders yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, { bg: string; text: string }> = {
    PENDING: { bg: "#fef3c7", text: "#92400e" },
    PROCESSING: { bg: "#dbeafe", text: "#1e40af" },
    QUOTED: { bg: "#e0e7ff", text: "#3730a3" },
    SHIPPED: { bg: "#d1fae5", text: "#065f46" },
    COMPLETED: { bg: "#dcfce7", text: "#166534" },
    CANCELLED: { bg: "#fee2e2", text: "#991b1b" },
    PAID: { bg: "#e0e7ff", text: "#3730a3" },
    DELIVERED: { bg: "#dcfce7", text: "#166534" },
  };
  const c = colors[status] || { bg: "#f1f5f9", text: "#475569" };
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 8px",
        borderRadius: 4,
        fontSize: 11,
        fontWeight: 600,
        background: c.bg,
        color: c.text,
      }}
    >
      {status}
    </span>
  );
}
