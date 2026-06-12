"use client";

import { useEffect, useState } from "react";

interface WorkloadEntry {
  supplierId: string;
  name: string;
  company: string | null;
  totalInquiries: number;
  pendingInquiries: number;
  responseRate: number;
  isPreferred: boolean;
}

interface Suggestion {
  type: "ROUTE" | "WARN";
  message: string;
  inquiryId?: string;
  supplierId?: string;
  supplierName?: string;
  reason?: string;
}

interface LeadData {
  workloadReport: WorkloadEntry[];
  unmatchedInquiriesCount: number;
  overloadedSuppliers: number;
  underutilizedSuppliers: number;
  suggestions: Suggestion[];
}

export default function LeadDistributionPage() {
  const [data, setData] = useState<LeadData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/analytics/lead-distribution")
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

  const maxInquiries = Math.max(1, ...data.workloadReport.map((w) => w.totalInquiries));

  return (
    <div style={{ padding: 32 }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24, color: "#1e293b" }}>
        Lead Distribution
      </h1>

      {/* Summary Cards */}
      <div style={{ display: "flex", gap: 16, marginBottom: 24 }}>
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: "16px 24px", flex: 1 }}>
          <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Unmatched Inquiries</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: data.unmatchedInquiriesCount > 0 ? "#ef4444" : "#16a34a" }}>
            {data.unmatchedInquiriesCount}
          </div>
        </div>
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: "16px 24px", flex: 1 }}>
          <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Overloaded Suppliers</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: data.overloadedSuppliers > 0 ? "#f59e0b" : "#16a34a" }}>
            {data.overloadedSuppliers}
          </div>
        </div>
        <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 8, padding: "16px 24px", flex: 1 }}>
          <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Underutilized Suppliers</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#3b82f6" }}>
            {data.underutilizedSuppliers}
          </div>
        </div>
      </div>

      {/* Workload Chart */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 8,
          padding: 24,
          marginBottom: 24,
        }}
      >
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16, color: "#1e293b" }}>
          Supplier Workload
        </h2>
        {data.workloadReport.map((w) => {
          const pct = Math.round((w.totalInquiries / maxInquiries) * 100);
          const isOverloaded = w.pendingInquiries > 10;
          const isUnderutilized = w.totalInquiries < 3 && w.isPreferred;
          return (
            <div key={w.supplierId} style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                <span style={{ color: "#1e293b", fontWeight: 500 }}>
                  {w.name}
                  {w.isPreferred && (
                    <span style={{ fontSize: 10, color: "#f59e0b", marginLeft: 6 }}>★</span>
                  )}
                </span>
                <span style={{ color: "#64748b" }}>
                  {w.totalInquiries} total ({w.pendingInquiries} pending)
                </span>
              </div>
              <div style={{ height: 22, background: "#f1f5f9", borderRadius: 4, overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    width: `${pct}%`,
                    background: isOverloaded
                      ? "linear-gradient(90deg, #f59e0b, #ef4444)"
                      : isUnderutilized
                      ? "linear-gradient(90deg, #3b82f6, #06b6d4)"
                      : "linear-gradient(90deg, #10b981, #22c55e)",
                    borderRadius: 4,
                    transition: "width 0.5s",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Suggestions */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 8,
          padding: 24,
        }}
      >
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16, color: "#1e293b" }}>
          Suggestions ({data.suggestions.length})
        </h2>
        {data.suggestions.length === 0 && (
          <div style={{ padding: 20, textAlign: "center", color: "#94a3b8", fontSize: 13 }}>
            No suggestions available
          </div>
        )}
        {data.suggestions.map((s, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 12,
              padding: "12px 0",
              borderBottom: "1px solid #f1f5f9",
            }}
          >
            <span
              style={{
                display: "inline-block",
                padding: "2px 8px",
                borderRadius: 4,
                fontSize: 11,
                fontWeight: 700,
                background: s.type === "ROUTE" ? "#dcfce7" : "#fef3c7",
                color: s.type === "ROUTE" ? "#166534" : "#92400e",
                flexShrink: 0,
              }}
            >
              {s.type}
            </span>
            <div>
              <div style={{ fontSize: 13, color: "#1e293b" }}>{s.message}</div>
              {s.reason && (
                <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>{s.reason}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
