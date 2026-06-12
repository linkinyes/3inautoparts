"use client";

import { useEffect, useState } from "react";

interface FunnelData {
  stages: {
    PENDING: number;
    PROCESSING: number;
    QUOTED: number;
    SHIPPED: number;
    ORDERED: number;
    COMPLETED: number;
    CANCELLED: number;
  };
  total: number;
  avgTimeToQuote: number;
  avgTimeToOrder: number;
  topSources: { merchantId: string; count: number }[];
}

const STAGE_LABELS: Record<string, string> = {
  PENDING: "Pending",
  PROCESSING: "Processing",
  QUOTED: "Quoted",
  SHIPPED: "Shipped",
  ORDERED: "Ordered",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

const STAGE_COLORS: Record<string, string> = {
  PENDING: "#f59e0b",
  PROCESSING: "#3b82f6",
  QUOTED: "#8b5cf6",
  SHIPPED: "#06b6d4",
  ORDERED: "#10b981",
  COMPLETED: "#22c55e",
  CANCELLED: "#ef4444",
};

export default function FunnelPage() {
  const [data, setData] = useState<FunnelData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/analytics/inquiry-funnel")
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

  if (loading) return <div style={{ padding: 32, color: "#64748b" }}>Loading...</div>;
  if (error) return <div style={{ padding: 32, color: "#ef4444" }}>Error: {error}</div>;
  if (!data) return null;

  const stageOrder = ["PENDING", "PROCESSING", "QUOTED", "ORDERED", "SHIPPED", "COMPLETED", "CANCELLED"];
  const maxCount = Math.max(1, ...stageOrder.map((s) => data.stages[s as keyof typeof data.stages] || 0));

  return (
    <div style={{ padding: 32 }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24, color: "#1e293b" }}>
        Inquiry Funnel
      </h1>

      {/* Metrics Cards */}
      <div style={{ display: "flex", gap: 16, marginBottom: 32 }}>
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: "20px 24px", flex: 1 }}>
          <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Avg Time to Quote</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#3b82f6" }}>
            {data.avgTimeToQuote}h
          </div>
        </div>
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: "20px 24px", flex: 1 }}>
          <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Avg Time to Order</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#8b5cf6" }}>
            {data.avgTimeToOrder}h
          </div>
        </div>
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: "20px 24px", flex: 1 }}>
          <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Total Inquiries</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#1e293b" }}>
            {data.total}
          </div>
        </div>
      </div>

      {/* Funnel Chart */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 8,
          padding: 24,
          marginBottom: 24,
        }}
      >
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20, color: "#1e293b" }}>
          Funnel Stages
        </h2>
        {stageOrder.map((stage) => {
          const count = data.stages[stage as keyof typeof data.stages] || 0;
          const pct = Math.round((count / maxCount) * 100);
          return (
            <div key={stage} style={{ marginBottom: 12 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 4,
                  fontSize: 13,
                }}
              >
                <span style={{ fontWeight: 500, color: "#475569" }}>
                  {STAGE_LABELS[stage]}
                </span>
                <span style={{ color: "#64748b" }}>
                  {count} ({data.total > 0 ? Math.round((count / data.total) * 100) : 0}%)
                </span>
              </div>
              <div
                style={{
                  height: 28,
                  background: "#f1f5f9",
                  borderRadius: 4,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${pct}%`,
                    background: STAGE_COLORS[stage],
                    borderRadius: 4,
                    transition: "width 0.5s ease",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Top Sources */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 8,
          padding: 24,
        }}
      >
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16, color: "#1e293b" }}>
          Top Sources
        </h2>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #e2e8f0" }}>
              <th style={{ textAlign: "left", padding: "8px 4px", color: "#64748b", fontWeight: 500 }}>#</th>
              <th style={{ textAlign: "left", padding: "8px 4px", color: "#64748b", fontWeight: 500 }}>Merchant ID</th>
              <th style={{ textAlign: "right", padding: "8px 4px", color: "#64748b", fontWeight: 500 }}>Inquiries</th>
            </tr>
          </thead>
          <tbody>
            {data.topSources.map((s, i) => (
              <tr key={s.merchantId} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "8px 4px", color: "#94a3b8" }}>{i + 1}</td>
                <td style={{ padding: "8px 4px", color: "#1e293b" }}>{s.merchantId || "Anonymous"}</td>
                <td style={{ padding: "8px 4px", textAlign: "right", color: "#475569", fontWeight: 600 }}>
                  {s.count}
                </td>
              </tr>
            ))}
            {data.topSources.length === 0 && (
              <tr>
                <td colSpan={3} style={{ padding: 16, textAlign: "center", color: "#94a3b8" }}>
                  No data available
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
