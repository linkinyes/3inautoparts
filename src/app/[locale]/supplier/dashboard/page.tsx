"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface DashboardData {
  productCount: number;
  totalStock: number;
  pendingInquiryCount: number;
  quotedCount: number;
}

export default function SupplierDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/supplier/dashboard")
      .then((r) => {
        if (r.status === 401) router.push("/supplier/login");
        return r.json();
      })
      .then((d) => {
        if (d.error) setError(d.error);
        else setData(d);
      })
      .catch(() => setError("Failed to load dashboard"));
  }, []);

  if (error) {
    return (
      <div style={{ padding: 40, color: "#dc2626" }}>{error}</div>
    );
  }

  if (!data) {
    return (
      <div style={{ padding: 40, color: "#666" }}>Loading...</div>
    );
  }

  const cards = [
    { label: "My Products", value: data.productCount, href: "/supplier/products" },
    { label: "Total Stock", value: data.totalStock, href: "/supplier/products" },
    { label: "Pending Inquiries", value: data.pendingInquiryCount, href: "#" },
    { label: "Quotes Submitted", value: data.quotedCount, href: "#" },
  ];

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: 40 }}>
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Supplier Dashboard</h1>
      <p style={{ color: "#666", marginBottom: 32 }}>
        Overview of your products and activity
      </p>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
        gap: 20,
      }}>
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            style={{
              display: "block",
              padding: 24,
              background: "#fff",
              borderRadius: 12,
              boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
              textDecoration: "none",
              color: "inherit",
            }}
          >
            <div style={{ fontSize: 13, color: "#888", marginBottom: 8 }}>
              {card.label}
            </div>
            <div style={{ fontSize: 36, fontWeight: 700, color: "#1e293b" }}>
              {card.value}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
