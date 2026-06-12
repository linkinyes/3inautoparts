"use client";

import { useEffect, useState } from "react";

interface Inquiry {
  id: string;
  partOem: string | null;
  vin: string | null;
  quantity: number;
  status: string;
  createdAt: string;
  product: { name: string; oem: string } | null;
}

interface MatchResult {
  supplierId: string;
  supplierName: string;
  supplierCompany: string | null;
  score: number;
  breakdown: {
    oemMatch: number;
    priceCompetitiveness: number;
    stockAvailability: number;
    leadTime: number;
    isPreferred: number;
    qualityGrade: number;
  };
  matchingProducts: {
    productId: string;
    oem: string;
    name: string;
    costPrice: number;
    stockQty: number;
    leadTimeDays: number;
  }[];
}

export default function SupplierMatchPage() {
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [matchMsg, setMatchMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [matching, setMatching] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/inquiry?status=PENDING&limit=50")
      .then((r) => r.json())
      .then((d) => {
        setInquiries(Array.isArray(d) ? d : d.items || []);
        setLoading(false);
      })
      .catch((e) => {
        setError(e.message);
        setLoading(false);
      });
  }, []);

  const handleSelect = (id: string) => {
    setSelectedId(id);
    runMatch(id);
  };

  const runMatch = (inquiryId: string) => {
    setMatching(true);
    setMatches([]);
    setMatchMsg("");
    fetch("/api/admin/supplier-match", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inquiryId }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.matches) setMatches(d.matches);
        if (d.message) setMatchMsg(d.message);
        setMatching(false);
      })
      .catch((e) => {
        setMatchMsg(e.message);
        setMatching(false);
      });
  };

  const renderScoreBar = (label: string, value: number, max: number) => (
    <div style={{ marginBottom: 4 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 2 }}>
        <span style={{ color: "#64748b" }}>{label}</span>
        <span style={{ color: "#1e293b", fontWeight: 600 }}>{value}/{max}</span>
      </div>
      <div style={{ height: 6, background: "#f1f5f9", borderRadius: 3, overflow: "hidden" }}>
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

  if (loading) return <div style={{ padding: 32, color: "#64748b" }}>Loading...</div>;
  if (error) return <div style={{ padding: 32, color: "#ef4444" }}>Error: {error}</div>;

  return (
    <div style={{ padding: 32 }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24, color: "#1e293b" }}>
        Supplier Match Engine
      </h1>

      <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: 24 }}>
        {/* Left: Pending Inquiries */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: 8,
            padding: 16,
            maxHeight: "calc(100vh - 120px)",
            overflowY: "auto",
          }}
        >
          <h2 style={{ fontSize: 14, fontWeight: 600, color: "#1e293b", marginBottom: 12 }}>
            Pending Inquiries ({inquiries.length})
          </h2>
          {inquiries.map((inq) => (
            <div
              key={inq.id}
              onClick={() => handleSelect(inq.id)}
              style={{
                padding: "10px 12px",
                marginBottom: 8,
                borderRadius: 6,
                border: "1px solid",
                borderColor: selectedId === inq.id ? "#3b82f6" : "#e2e8f0",
                background: selectedId === inq.id ? "#eff6ff" : "#fff",
                cursor: "pointer",
                transition: "all 0.15s",
              }}
            >
              <div style={{ fontSize: 12, fontFamily: "monospace", color: "#475569", marginBottom: 4 }}>
                {inq.id.slice(0, 8)}
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#1e293b" }}>
                {inq.partOem || "-"}
              </div>
              <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 4 }}>
                Qty: {inq.quantity} | {new Date(inq.createdAt).toLocaleDateString()}
              </div>
            </div>
          ))}
          {inquiries.length === 0 && (
            <div style={{ padding: 20, textAlign: "center", color: "#94a3b8", fontSize: 13 }}>
              No pending inquiries
            </div>
          )}
        </div>

        {/* Right: Match Results */}
        <div>
          {!selectedId && (
            <div
              style={{
                background: "#fff",
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                padding: 48,
                textAlign: "center",
                color: "#94a3b8",
              }}
            >
              Select a pending inquiry to find matching suppliers
            </div>
          )}

          {matching && (
            <div style={{ padding: 32, color: "#64748b" }}>Matching suppliers...</div>
          )}

          {matchMsg && !matching && (
            <div
              style={{
                background: "#fff",
                border: "1px solid #fef3c7",
                borderRadius: 8,
                padding: 16,
                marginBottom: 16,
                color: "#92400e",
                fontSize: 13,
              }}
            >
              {matchMsg}
            </div>
          )}

          {matches.length > 0 && (
            <div>
              {matches.map((m, idx) => (
                <div
                  key={m.supplierId}
                  style={{
                    background: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: 8,
                    padding: 20,
                    marginBottom: 16,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: "#1e293b" }}>
                        {idx + 1}. {m.supplierName}
                      </div>
                      <div style={{ fontSize: 12, color: "#94a3b8" }}>
                        {m.supplierCompany || "No company"}
                      </div>
                      {m.matchingProducts.length > 0 && (
                        <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
                          {m.matchingProducts[0].oem} - {m.matchingProducts[0].name} | ¥{m.matchingProducts[0].costPrice} | Stock: {m.matchingProducts[0].stockQty} | Lead: {m.matchingProducts[0].leadTimeDays}d
                        </div>
                      )}
                    </div>
                    <div
                      style={{
                        padding: "8px 16px",
                        borderRadius: 12,
                        fontWeight: 700,
                        fontSize: 18,
                        background:
                          m.score >= 70 ? "#dcfce7" : m.score >= 50 ? "#fef3c7" : "#fee2e2",
                        color:
                          m.score >= 70 ? "#166534" : m.score >= 50 ? "#92400e" : "#991b1b",
                      }}
                    >
                      {m.score}
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 16, rowGap: 4 }}>
                    {renderScoreBar("OEM Match", m.breakdown.oemMatch, 40)}
                    {renderScoreBar("Price", m.breakdown.priceCompetitiveness, 20)}
                    {renderScoreBar("Stock", m.breakdown.stockAvailability, 10)}
                    {renderScoreBar("Lead Time", m.breakdown.leadTime, 10)}
                    {renderScoreBar("Preferred", m.breakdown.isPreferred, 10)}
                    {renderScoreBar("Quality", m.breakdown.qualityGrade, 5)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
