"use client";

import { useEffect, useState, use } from "react";

interface InquiryDetail {
  inquiry: {
    id: string;
    partOem: string | null;
    vin: string | null;
    quantity: number;
    status: string;
    notes: string | null;
    createdAt: string;
    product: { name: string; oem: string; category: string | null; brand: string | null } | null;
    quotes: {
      id: string;
      price: number;
      currency: string;
      stockQuantity: number;
      leadTimeDays: number;
      status: string;
      supplier: { id: string; name: string; company: string | null };
    }[];
  };
  matches: {
    supplierId: string;
    supplierName: string;
    supplierCompany: string | null;
    score: number;
    breakdown: Record<string, number>;
    matchingProducts: {
      productId: string;
      oem: string;
      name: string;
      costPrice: number;
      stockQty: number;
      leadTimeDays: number;
    }[];
  }[];
}

export default function SupplierMatchDetailPage({
  params,
}: {
  params: Promise<{ inquiryId: string; locale: string }>;
}) {
  const { inquiryId } = use(params);
  const [data, setData] = useState<InquiryDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [autoquoting, setAutoquoting] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch(`/api/admin/supplier-match/${inquiryId}`)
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
  }, [inquiryId]);

  const handleCreateQuote = async (supplierId: string, product: { costPrice: number; stockQty: number; leadTimeDays: number }) => {
    setAutoquoting((prev) => ({ ...prev, [supplierId]: true }));
    try {
      const r = await fetch("/api/admin/supplier-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inquiryId }),
      });
      const d = await r.json();
      if (d.matches) {
        setData((prev) =>
          prev
            ? {
                ...prev,
                inquiry: {
                  ...prev.inquiry,
                  quotes: [
                    ...prev.inquiry.quotes,
                    ...d.matches
                      .filter((m: { supplierId: string }) => m.supplierId === supplierId)
                      .map((m: { supplierId: string; supplierName: string; supplierCompany: string | null; matchingProducts: { costPrice: number; stockQty: number; leadTimeDays: number }[] }) => ({
                        id: "new-" + Date.now(),
                        price: m.matchingProducts[0]?.costPrice || 0,
                        currency: "CNY",
                        stockQuantity: m.matchingProducts[0]?.stockQty || 0,
                        leadTimeDays: m.matchingProducts[0]?.leadTimeDays || 7,
                        status: "ACTIVE",
                        supplier: {
                          id: m.supplierId,
                          name: m.supplierName,
                          company: m.supplierCompany,
                        },
                      })),
                  ],
                },
              }
            : prev
        );
      }
    } catch (e) {
      console.error(e);
    }
    setAutoquoting((prev) => ({ ...prev, [supplierId]: false }));
  };

  if (loading) return <div style={{ padding: 32, color: "#64748b" }}>Loading...</div>;
  if (error) return <div style={{ padding: 32, color: "#ef4444" }}>Error: {error}</div>;
  if (!data) return null;

  const { inquiry, matches } = data;

  const existingQuoteSuppliers = new Set(inquiry.quotes.map((q) => q.supplier.id));

  return (
    <div style={{ padding: 32 }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24, color: "#1e293b" }}>
        Supplier Match Details
      </h1>

      {/* Inquiry Info */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 8,
          padding: 20,
          marginBottom: 24,
        }}
      >
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12, color: "#1e293b" }}>
          Inquiry #{inquiry.id.slice(0, 8)}
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, fontSize: 13 }}>
          <div>
            <span style={{ color: "#94a3b8" }}>OEM: </span>
            <span style={{ color: "#1e293b", fontWeight: 600 }}>{inquiry.partOem || "-"}</span>
          </div>
          <div>
            <span style={{ color: "#94a3b8" }}>Quantity: </span>
            <span style={{ color: "#1e293b", fontWeight: 600 }}>{inquiry.quantity}</span>
          </div>
          <div>
            <span style={{ color: "#94a3b8" }}>Status: </span>
            <span style={{ color: "#3b82f6", fontWeight: 600 }}>{inquiry.status}</span>
          </div>
          <div>
            <span style={{ color: "#94a3b8" }}>VIN: </span>
            <span style={{ color: "#1e293b" }}>{inquiry.vin || "-"}</span>
          </div>
          <div>
            <span style={{ color: "#94a3b8" }}>Product: </span>
            <span style={{ color: "#1e293b" }}>
              {inquiry.product ? `${inquiry.product.oem} - ${inquiry.product.name}` : "-"}
            </span>
          </div>
          <div>
            <span style={{ color: "#94a3b8" }}>Created: </span>
            <span style={{ color: "#1e293b" }}>
              {new Date(inquiry.createdAt).toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Existing Quotes */}
      {inquiry.quotes.length > 0 && (
        <div
          style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            padding: 20,
            marginBottom: 24,
          }}
        >
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12, color: "#1e293b" }}>
            Existing Quotes ({inquiry.quotes.length})
          </h2>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #e2e8f0" }}>
                <th style={{ textAlign: "left", padding: "8px 4px", color: "#64748b" }}>Supplier</th>
                <th style={{ textAlign: "right", padding: "8px 4px", color: "#64748b" }}>Price</th>
                <th style={{ textAlign: "center", padding: "8px 4px", color: "#64748b" }}>Stock</th>
                <th style={{ textAlign: "center", padding: "8px 4px", color: "#64748b" }}>Lead</th>
                <th style={{ textAlign: "left", padding: "8px 4px", color: "#64748b" }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {inquiry.quotes.map((q) => (
                <tr key={q.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "8px 4px", color: "#1e293b", fontWeight: 600 }}>
                    {q.supplier.name}
                  </td>
                  <td style={{ padding: "8px 4px", textAlign: "right", fontFamily: "monospace", color: "#475569" }}>
                    ¥{q.price}
                  </td>
                  <td style={{ padding: "8px 4px", textAlign: "center", color: "#475569" }}>
                    {q.stockQuantity}
                  </td>
                  <td style={{ padding: "8px 4px", textAlign: "center", color: "#475569" }}>
                    {q.leadTimeDays}d
                  </td>
                  <td style={{ padding: "8px 4px", color: "#16a34a" }}>{q.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Match Results */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 8,
          padding: 20,
        }}
      >
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16, color: "#1e293b" }}>
          Match Results ({matches.length})
        </h2>

        {matches.length === 0 && (
          <div style={{ padding: 24, textAlign: "center", color: "#94a3b8" }}>
            No matching suppliers found
          </div>
        )}

        {matches.map((m, idx) => {
          const hasQuote = existingQuoteSuppliers.has(m.supplierId);
          const bestProduct = m.matchingProducts[0];
          return (
            <div
              key={m.supplierId}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                padding: 16,
                marginBottom: 12,
                background: idx === 0 ? "#fffbeb" : "#fff",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "#1e293b" }}>
                    {idx + 1}. {m.supplierName}
                  </div>
                  <div style={{ fontSize: 12, color: "#94a3b8" }}>
                    {m.supplierCompany || "No company"}
                  </div>
                  {bestProduct && (
                    <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                      {bestProduct.oem} - {bestProduct.name}
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      padding: "6px 14px",
                      borderRadius: 12,
                      fontWeight: 700,
                      fontSize: 16,
                      background:
                        m.score >= 70 ? "#dcfce7" : m.score >= 50 ? "#fef3c7" : "#fee2e2",
                      color:
                        m.score >= 70 ? "#166534" : m.score >= 50 ? "#92400e" : "#991b1b",
                    }}
                  >
                    {m.score}
                  </div>
                  {bestProduct && !hasQuote && (
                    <button
                      onClick={() => handleCreateQuote(m.supplierId, bestProduct)}
                      disabled={autoquoting[m.supplierId]}
                      style={{
                        padding: "6px 16px",
                        borderRadius: 6,
                        border: "none",
                        background: autoquoting[m.supplierId] ? "#94a3b8" : "#3b82f6",
                        color: "#fff",
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: autoquoting[m.supplierId] ? "not-allowed" : "pointer",
                      }}
                    >
                      {autoquoting[m.supplierId] ? "Creating..." : "Create Quote"}
                    </button>
                  )}
                  {hasQuote && (
                    <span style={{ fontSize: 11, color: "#16a34a", fontWeight: 600 }}>
                      Quoted
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 4 }}>
                {Object.entries(m.breakdown).map(([key, value]) => {
                  const maxVals: Record<string, number> = {
                    oemMatch: 40,
                    priceCompetitiveness: 20,
                    stockAvailability: 10,
                    leadTime: 10,
                    isPreferred: 10,
                    qualityGrade: 5,
                  };
                  const max = maxVals[key] || 10;
                  return (
                    <div key={key} style={{ marginBottom: 4 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 2 }}>
                        <span style={{ color: "#64748b" }}>{key.replace(/([A-Z])/g, " $1").trim()}</span>
                        <span style={{ color: "#1e293b", fontWeight: 600 }}>{value}/{max}</span>
                      </div>
                      <div style={{ height: 5, background: "#f1f5f9", borderRadius: 3, overflow: "hidden" }}>
                        <div
                          style={{
                            height: "100%",
                            width: `${Math.min(100, (value / max) * 100)}%`,
                            background: value === max ? "#10b981" : value > max * 0.5 ? "#3b82f6" : "#f59e0b",
                            borderRadius: 3,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
