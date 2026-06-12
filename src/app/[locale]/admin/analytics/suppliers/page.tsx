"use client";

import { useEffect, useState } from "react";

interface RankingEntry {
  rank: number;
  supplierId: string;
  name: string;
  company: string | null;
  totalQuotes: number;
  quoteResponseRate: number;
  quoteWinRate: number;
  avgResponseTimeHours: number;
  avgPrice: number;
  marketAvgPrice: number;
  stockReliability: number;
  composite: number;
}

export default function SupplierRankingPage() {
  const [data, setData] = useState<RankingEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/analytics/supplier-ranking")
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

  const getRankStyle = (rank: number): React.CSSProperties => {
    if (rank === 1) return { background: "linear-gradient(135deg, #fff9c4, #ffe082)", fontWeight: 700 };
    if (rank === 2) return { background: "#f5f5f5", fontWeight: 600 };
    if (rank === 3) return { background: "#fff8e1", fontWeight: 600 };
    return {};
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return `#${rank}`;
  };

  return (
    <div style={{ padding: 32 }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24, color: "#1e293b" }}>
        Supplier Performance Ranking
      </h1>

      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 8,
          overflow: "hidden",
        }}
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #e2e8f0", background: "#f8fafc" }}>
                <th style={{ padding: "10px 8px", color: "#64748b", fontWeight: 600, textAlign: "center", width: 50 }}>Rank</th>
                <th style={{ padding: "10px 8px", color: "#64748b", fontWeight: 600, textAlign: "left" }}>Supplier</th>
                <th style={{ padding: "10px 8px", color: "#64748b", fontWeight: 600, textAlign: "center" }}>Quotes</th>
                <th style={{ padding: "10px 8px", color: "#64748b", fontWeight: 600, textAlign: "center" }}>Win Rate</th>
                <th style={{ padding: "10px 8px", color: "#64748b", fontWeight: 600, textAlign: "center" }}>Response</th>
                <th style={{ padding: "10px 8px", color: "#64748b", fontWeight: 600, textAlign: "right" }}>Avg Price</th>
                <th style={{ padding: "10px 8px", color: "#64748b", fontWeight: 600, textAlign: "center" }}>Stock</th>
                <th style={{ padding: "10px 8px", color: "#64748b", fontWeight: 600, textAlign: "center" }}>Score</th>
              </tr>
            </thead>
            <tbody>
              {data.map((entry) => (
                <tr
                  key={entry.supplierId}
                  style={{
                    borderBottom: "1px solid #f1f5f9",
                    ...getRankStyle(entry.rank),
                  }}
                >
                  <td style={{ padding: "10px 8px", textAlign: "center", fontSize: 16 }}>
                    {getRankIcon(entry.rank)}
                  </td>
                  <td style={{ padding: "10px 8px" }}>
                    <div style={{ fontWeight: 600, color: "#1e293b" }}>{entry.name}</div>
                    <div style={{ fontSize: 11, color: "#94a3b8" }}>{entry.company || "-"}</div>
                  </td>
                  <td style={{ padding: "10px 8px", textAlign: "center", color: "#475569" }}>
                    {entry.totalQuotes}
                  </td>
                  <td style={{ padding: "10px 8px", textAlign: "center" }}>
                    <span
                      style={{
                        color: entry.quoteWinRate > 50 ? "#16a34a" : entry.quoteWinRate > 20 ? "#d97706" : "#dc2626",
                        fontWeight: 600,
                      }}
                    >
                      {entry.quoteWinRate}%
                    </span>
                  </td>
                  <td style={{ padding: "10px 8px", textAlign: "center", color: "#475569" }}>
                    {entry.avgResponseTimeHours}h
                  </td>
                  <td style={{ padding: "10px 8px", textAlign: "right", color: "#475569", fontFamily: "monospace" }}>
                    ¥{entry.avgPrice}
                  </td>
                  <td style={{ padding: "10px 8px", textAlign: "center" }}>
                    <span
                      style={{
                        color: entry.stockReliability > 80 ? "#16a34a" : entry.stockReliability > 50 ? "#d97706" : "#dc2626",
                        fontWeight: 600,
                      }}
                    >
                      {entry.stockReliability}%
                    </span>
                  </td>
                  <td style={{ padding: "10px 8px", textAlign: "center" }}>
                    <span
                      style={{
                        display: "inline-block",
                        padding: "2px 10px",
                        borderRadius: 12,
                        fontWeight: 700,
                        fontSize: 12,
                        background:
                          entry.composite > 70
                            ? "#dcfce7"
                            : entry.composite > 50
                            ? "#fef3c7"
                            : "#fee2e2",
                        color:
                          entry.composite > 70
                            ? "#166534"
                            : entry.composite > 50
                            ? "#92400e"
                            : "#991b1b",
                      }}
                    >
                      {entry.composite}
                    </span>
                  </td>
                </tr>
              ))}
              {data.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ padding: 32, textAlign: "center", color: "#94a3b8" }}>
                    No supplier data available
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
