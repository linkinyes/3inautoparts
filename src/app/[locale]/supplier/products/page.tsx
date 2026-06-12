"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

interface ProductItem {
  supplierProductId: string;
  productId: string;
  oem: string;
  oemNormalized: string | null;
  description: string | null;
  brand: string | null;
  category: string | null;
  costPrice: number;
  currency: string;
  stockQty: number;
  leadTimeDays: number;
  weightKg: number | null;
  moq: number | null;
  warrantyMonths: number | null;
  images: { url: string }[];
}

export default function SupplierProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/supplier/products")
      .then((r) => {
        if (r.status === 401) router.push("/supplier/login");
        return r.json();
      })
      .then((d) => {
        if (d.error) setError(d.error);
        else setProducts(d);
      })
      .catch(() => setError("Failed to load products"));
  }, []);

  if (error) {
    return <div style={{ padding: 40, color: "#dc2626" }}>{error}</div>;
  }

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: 40 }}>
      <h1 style={{ fontSize: 28, marginBottom: 24 }}>My Products</h1>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {products.map((p) => (
          <div
            key={p.supplierProductId}
            style={{
              background: "#fff",
              borderRadius: 10,
              padding: 20,
              boxShadow: "0 1px 8px rgba(0,0,0,0.05)",
              display: "flex",
              gap: 20,
              alignItems: "flex-start",
            }}
          >
            {/* Thumbnail */}
            <div style={{
              width: 80,
              height: 80,
              background: "#f1f5f9",
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              overflow: "hidden",
            }}>
              {p.images[0] ? (
                <Image
                  src={p.images[0].url}
                  alt=""
                  width={80}
                  height={80}
                  style={{ objectFit: "cover" }}
                />
              ) : (
                <span style={{ color: "#94a3b8", fontSize: 12 }}>No image</span>
              )}
            </div>

            {/* Info */}
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <span style={{
                    background: "#e0e7ff",
                    color: "#3730a3",
                    padding: "2px 10px",
                    borderRadius: 4,
                    fontSize: 13,
                    fontWeight: 600,
                  }}>
                    {p.oem}
                  </span>
                  {p.brand && (
                    <span style={{ marginLeft: 10, color: "#64748b", fontSize: 14 }}>
                      {p.brand}
                    </span>
                  )}
                  {p.category && (
                    <span style={{ marginLeft: 10, color: "#94a3b8", fontSize: 13 }}>
                      {p.category}
                    </span>
                  )}
                </div>
                <Link
                  href={`/supplier/products/${p.productId}`}
                  style={{
                    padding: "6px 16px",
                    background: "#2563eb",
                    color: "#fff",
                    borderRadius: 6,
                    fontSize: 13,
                    textDecoration: "none",
                    fontWeight: 500,
                  }}
                >
                  Edit
                </Link>
              </div>

              {p.description && (
                <p style={{ margin: "8px 0 0", color: "#475569", fontSize: 14, lineHeight: 1.5 }}>
                  {p.description.length > 120
                    ? p.description.slice(0, 120) + "..."
                    : p.description}
                </p>
              )}

              <div style={{
                display: "flex",
                gap: 20,
                marginTop: 12,
                fontSize: 13,
                color: "#64748b",
              }}>
                <span>Cost: {p.currency} {p.costPrice}</span>
                <span>Stock: {p.stockQty}</span>
                <span>Lead: {p.leadTimeDays}d</span>
                {p.moq && <span>MOQ: {p.moq}</span>}
              </div>
            </div>
          </div>
        ))}

        {products.length === 0 && (
          <div style={{ textAlign: "center", padding: 60, color: "#94a3b8" }}>
            No products assigned yet.
          </div>
        )}
      </div>
    </div>
  );
}
