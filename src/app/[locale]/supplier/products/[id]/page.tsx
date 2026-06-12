"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";

interface ProductDetail {
  supplierProductId: string;
  productId: string;
  oem: string;
  oemNormalized: string | null;
  description: string | null;
  brand: string | null;
  category: string | null;
  weightKg: number | null;
  moq: number | null;
  warrantyMonths: number | null;
  qualityGrade: string | null;
  costPrice: number;
  currency: string;
  stockQty: number;
  leadTimeDays: number;
  images: { id: string; url: string; isPrimary: boolean }[];
}

type Tab = "info" | "cost" | "stock" | "images";

export default function SupplierProductDetailPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [tab, setTab] = useState<Tab>("info");

  // Form states
  const [description, setDescription] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [moq, setMoq] = useState("");
  const [warrantyMonths, setWarrantyMonths] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [currency, setCurrency] = useState("CNY");
  const [leadTimeDays, setLeadTimeDays] = useState("");
  const [stockQty, setStockQty] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);

  const fetchProduct = useCallback(async () => {
    const res = await fetch("/api/supplier/products");
    if (res.status === 401) { router.push("/supplier/login"); return; }
    const data: ProductDetail[] = await res.json();
    const found = data.find((p) => p.productId === productId);
    if (!found) { setError("Product not found"); return; }
    setProduct(found);
    setDescription(found.description || "");
    setWeightKg(found.weightKg?.toString() || "");
    setMoq(found.moq?.toString() || "");
    setWarrantyMonths(found.warrantyMonths?.toString() || "");
    setCostPrice(found.costPrice?.toString() || "");
    setCurrency(found.currency);
    setLeadTimeDays(found.leadTimeDays?.toString() || "");
    setStockQty(found.stockQty?.toString() || "");
  }, [productId, router]);

  useEffect(() => { fetchProduct(); }, [fetchProduct]);

  async function handleSaveInfo() {
    setSaving(true); setMsg("");
    const body: Record<string, unknown> = {};
    if (description !== (product?.description || "")) body.description = description;
    const w = weightKg ? parseFloat(weightKg) : null;
    if (w !== (product?.weightKg ?? null)) body.weightKg = w;
    const m = moq ? parseInt(moq) : null;
    if (m !== (product?.moq ?? null)) body.moq = m;
    const wm = warrantyMonths ? parseInt(warrantyMonths) : null;
    if (wm !== (product?.warrantyMonths ?? null)) body.warrantyMonths = wm;

    if (Object.keys(body).length === 0) { setMsg("No changes detected"); setSaving(false); return; }

    const res = await fetch(`/api/supplier/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) { setMsg("Product updated"); fetchProduct(); }
    else { const d = await res.json(); setMsg(d.error || "Update failed"); }
    setSaving(false);
  }

  async function handleSaveCost() {
    setSaving(true); setMsg("");
    const body: Record<string, unknown> = {};
    if (costPrice) body.costPrice = parseFloat(costPrice);
    body.currency = currency;
    body.leadTimeDays = parseInt(leadTimeDays);

    const res = await fetch(`/api/supplier/products/${productId}/cost`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) { setMsg("Cost updated"); fetchProduct(); }
    else { const d = await res.json(); setMsg(d.error || "Update failed"); }
    setSaving(false);
  }

  async function handleSaveStock() {
    setSaving(true); setMsg("");
    const res = await fetch(`/api/supplier/products/${productId}/stock`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stockQty: parseInt(stockQty) }),
    });
    if (res.ok) { setMsg("Stock updated"); fetchProduct(); }
    else { const d = await res.json(); setMsg(d.error || "Update failed"); }
    setSaving(false);
  }

  async function handleUploadImages() {
    if (imageFiles.length === 0) { setMsg("Select at least one image"); return; }
    setSaving(true); setMsg("");

    const formData = new FormData();
    imageFiles.forEach((f) => formData.append("files", f));

    const res = await fetch(`/api/supplier/products/${productId}/images`, {
      method: "POST",
      body: formData,
    });
    if (res.ok) { setMsg(`${imageFiles.length} image(s) uploaded`); setImageFiles([]); fetchProduct(); }
    else { const d = await res.json(); setMsg(d.error || "Upload failed"); }
    setSaving(false);
  }

  if (error) {
    return <div style={{ padding: 40, color: "#dc2626" }}>{error}</div>;
  }

  if (!product) {
    return <div style={{ padding: 40, color: "#666" }}>Loading...</div>;
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "info", label: "Product Info" },
    { key: "cost", label: "Cost & Lead" },
    { key: "stock", label: "Stock" },
    { key: "images", label: "Images" },
  ];

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: 40 }}>
      <button
        onClick={() => router.push("/supplier/products")}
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
        &larr; Back to Products
      </button>

      <h1 style={{ fontSize: 24, marginBottom: 4 }}>
        {product.oem}
        {product.brand && <span style={{ color: "#64748b", fontSize: 18 }}> — {product.brand}</span>}
      </h1>
      <p style={{ color: "#94a3b8", fontSize: 13, marginBottom: 24 }}>
        OEM: {product.oemNormalized || product.oem}
      </p>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 0, marginBottom: 0 }}>
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              padding: "10px 20px",
              background: tab === t.key ? "#fff" : "#f1f5f9",
              border: "none",
              borderBottom: tab === t.key ? "2px solid #2563eb" : "2px solid transparent",
              fontWeight: tab === t.key ? 600 : 400,
              fontSize: 14,
              cursor: "pointer",
              color: tab === t.key ? "#1e293b" : "#64748b",
              borderRadius: "8px 8px 0 0",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div style={{
        background: "#fff",
        padding: 24,
        borderRadius: "0 12px 12px 12px",
        boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
      }}>
        {msg && (
          <div style={{
            background: msg.includes("fail") || msg.includes("error") ? "#fef2f2" : "#f0fdf4",
            color: msg.includes("fail") || msg.includes("error") ? "#dc2626" : "#16a34a",
            padding: "8px 14px",
            borderRadius: 6,
            marginBottom: 16,
            fontSize: 14,
          }}>
            {msg}
          </div>
        )}

        {/* Tab: Info */}
        {tab === "info" && (
          <div>
            <Field label="OEM (locked)" value={product.oem} locked />
            <TextAreaField label="Description" value={description} onChange={setDescription} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <Field label="Weight (kg)" value={weightKg} onChange={setWeightKg} type="number" />
              <Field label="MOQ" value={moq} onChange={setMoq} type="number" />
            </div>
            <Field label="Warranty (months)" value={warrantyMonths} onChange={setWarrantyMonths} type="number" />
            <button
              onClick={handleSaveInfo}
              disabled={saving}
              style={btnStyle(saving)}
            >
              {saving ? "Saving..." : "Save Product Info"}
            </button>
          </div>
        )}

        {/* Tab: Cost */}
        {tab === "cost" && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <Field label="Cost Price" value={costPrice} onChange={setCostPrice} type="number" step="0.01" />
              <div>
                <label style={labelStyle}>Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  style={inputStyle}
                >
                  <option value="CNY">CNY</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="JPY">JPY</option>
                </select>
              </div>
            </div>
            <Field label="Lead Time (days)" value={leadTimeDays} onChange={setLeadTimeDays} type="number" />
            <button onClick={handleSaveCost} disabled={saving} style={btnStyle(saving)}>
              {saving ? "Saving..." : "Save Cost & Lead Time"}
            </button>
          </div>
        )}

        {/* Tab: Stock */}
        {tab === "stock" && (
          <div>
            <Field label="Stock Quantity" value={stockQty} onChange={setStockQty} type="number" />
            <p style={{ color: "#94a3b8", fontSize: 12, marginTop: -8, marginBottom: 16 }}>
              Current warehouse stock level
            </p>
            <button onClick={handleSaveStock} disabled={saving} style={btnStyle(saving)}>
              {saving ? "Saving..." : "Update Stock"}
            </button>
          </div>
        )}

        {/* Tab: Images */}
        {tab === "images" && (
          <div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
              {product.images.map((img) => (
                <div key={img.id} style={{
                  width: 120,
                  height: 120,
                  borderRadius: 8,
                  overflow: "hidden",
                  border: "1px solid #e2e8f0",
                  position: "relative",
                }}>
                  <Image
                    src={img.url}
                    alt=""
                    width={120}
                    height={120}
                    style={{ objectFit: "cover" }}
                  />
                  {img.isPrimary && (
                    <span style={{
                      position: "absolute",
                      bottom: 4,
                      left: 4,
                      background: "#2563eb",
                      color: "#fff",
                      fontSize: 10,
                      padding: "1px 6px",
                      borderRadius: 4,
                    }}>
                      Primary
                    </span>
                  )}
                </div>
              ))}
              {product.images.length === 0 && (
                <div style={{ color: "#94a3b8", fontSize: 14, padding: 20 }}>
                  No images uploaded yet
                </div>
              )}
            </div>

            <div style={{
              border: "2px dashed #e2e8f0",
              borderRadius: 8,
              padding: 24,
              textAlign: "center",
              marginBottom: 16,
            }}>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files) setImageFiles(Array.from(e.target.files));
                }}
                style={{ fontSize: 14 }}
              />
              {imageFiles.length > 0 && (
                <p style={{ marginTop: 8, fontSize: 13, color: "#475569" }}>
                  {imageFiles.length} file(s) selected
                </p>
              )}
            </div>

            <button onClick={handleUploadImages} disabled={saving} style={btnStyle(saving)}>
              {saving ? "Uploading..." : "Upload Images"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ====== inline helpers ====== */

const btnStyle = (disabled: boolean): React.CSSProperties => ({
  padding: "10px 24px",
  background: disabled ? "#93c5fd" : "#2563eb",
  color: "#fff",
  border: "none",
  borderRadius: 8,
  fontSize: 14,
  fontWeight: 600,
  cursor: disabled ? "not-allowed" : "pointer",
  marginTop: 8,
});

const labelStyle: React.CSSProperties = {
  display: "block",
  marginBottom: 4,
  fontSize: 13,
  fontWeight: 600,
  color: "#374151",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  border: "1px solid #e2e8f0",
  borderRadius: 8,
  fontSize: 14,
  boxSizing: "border-box",
};

function Field({
  label,
  value,
  onChange,
  type = "text",
  locked,
  step,
}: {
  label: string;
  value: string;
  onChange?: (v: string) => void;
  type?: string;
  locked?: boolean;
  step?: string;
}) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={labelStyle}>{label}</label>
      <input
        type={type}
        step={step}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={locked}
        style={{
          ...inputStyle,
          background: locked ? "#f8fafc" : "#fff",
          color: locked ? "#94a3b8" : "#1e293b",
        }}
      />
    </div>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={labelStyle}>{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={3}
        style={{ ...inputStyle, resize: "vertical" }}
      />
    </div>
  );
}
