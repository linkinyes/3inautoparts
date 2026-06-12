"use client";

import { useEffect, useState } from "react";

interface ProductRanking {
  rank: number;
  productId: string;
  oem: string;
  name: string;
  brand: string | null;
  category: string | null;
  inquiryCount: number;
  orderCount: number;
  searchCount: number;
  popularityScore: number;
}

export default function ProductRankingPage() {
  const [data, setData] = useState<ProductRanking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    params.set("limit", "50");

    setLoading(true);
    fetch(`/api/admin/analytics/product-ranking?${params.toString()}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => {
        setData(d);
        // Extract categories from data
        const cats = new Set<string>();
        (d as ProductRanking[]).forEach((p) => {
          if (p.category) cats.add(p.category);
        });
        setCategories(Array.from(cats).sort());
        setLoading(false);
      })
      .catch((e) => {
        setError(e.message);
        setLoading(false);
      });
  }, [category]);

  if (loading) return <div style={{ padding: 32, color: "#64748b" }}>Loading...</div>;
  if (error) return <div style={{ padding: 32, color: "#ef4444" }}>Error: {error}</div>;

  return (
    <div style={{ padding: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: "#1e293b", margin: 0 }}>
          Product Popularity Ranking
        </h1>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          style={{
            padding: "8px 16px",
            border: "1px solid #e2e8f0",
            borderRadius: 6,
            fontSize: 13,
            color: "#1e293b",
            background: "#fff",
            cursor: "pointer",
          }}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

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
                <th style={{ padding: "10px 8px", color: "#64748b", fontWeight: 600, textAlign: "center", width: 50 }}>#</th>
                <th style={{ padding: "10px 8px", color: "#64748b", fontWeight: 600, textAlign: "left" }}>OEM</th>
                <th style={{ padding: "10px 8px", color: "#64748b", fontWeight: 600, textAlign: "left" }}>Product</th>
                <th style={{ padding: "10px 8px", color: "#64748b", fontWeight: 600, textAlign: "left" }}>Brand</th>
                <th style={{ padding: "10px 8px", color: "#64748b", fontWeight: 600, textAlign: "left" }}>Category</th>
                <th style={{ padding: "10px 8px", color: "#64748b", fontWeight: 600, textAlign: "center" }}>Inquiries</th>
                <th style={{ padding: "10px 8px", color: "#64748b", fontWeight: 600, textAlign: "center" }}>Orders</th>
                <th style={{ padding: "10px 8px", color: "#64748b", fontWeight: 600, textAlign: "center" }}>Score</th>
              </tr>
            </thead>
            <tbody>
              {data.map((p) => (
                <tr
                  key={p.productId}
                  style={{
                    borderBottom: "1px solid #f1f5f9",
                    background: p.rank <= 3 ? "#fffbeb" : "transparent",
                  }}
                >
                  <td style={{ padding: "10px 8px", textAlign: "center", fontWeight: 700, color: "#64748b" }}>
                    {p.rank <= 3 ? ["🥇", "🥈", "🥉"][p.rank - 1] : p.rank}
                  </td>
                  <td style={{ padding: "10px 8px", fontFamily: "monospace", color: "#3b82f6", fontWeight: 600 }}>
                    {p.oem}
                  </td>
                  <td style={{ padding: "10px 8px", color: "#1e293b", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {p.name}
                  </td>
                  <td style={{ padding: "10px 8px", color: "#475569" }}>{p.brand || "-"}</td>
                  <td style={{ padding: "10px 8px", color: "#475569" }}>{p.category || "-"}</td>
                  <td style={{ padding: "10px 8px", textAlign: "center", color: "#475569", fontWeight: 600 }}>
                    {p.inquiryCount}
                  </td>
                  <td style={{ padding: "10px 8px", textAlign: "center", color: "#16a34a", fontWeight: 600 }}>
                    {p.orderCount}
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
                          p.popularityScore > 50
                            ? "#dcfce7"
                            : p.popularityScore > 20
                            ? "#fef3c7"
                            : "#fee2e2",
                        color:
                          p.popularityScore > 50
                            ? "#166534"
                            : p.popularityScore > 20
                            ? "#92400e"
                            : "#991b1b",
                      }}
                    >
                      {p.popularityScore}
                    </span>
                  </td>
                </tr>
              ))}
              {data.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ padding: 32, textAlign: "center", color: "#94a3b8" }}>
                    No product data available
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
