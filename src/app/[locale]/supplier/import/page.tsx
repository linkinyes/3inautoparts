"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

type ImportTab = "products" | "images" | "pricing" | "stock";

interface ImportReport {
  total?: number;
  imported?: number;
  uploaded?: number;
  updated?: number;
  created?: number;
  skipped?: number;
  duplicates?: string[];
  notFound?: string[];
  images?: { id: string; url: string }[];
  skippedDetails?: string[];
}

const TABS: { key: ImportTab; label: string; endpoint: string; accept: string }[] = [
  { key: "products", label: "Products", endpoint: "/api/supplier/import/products", accept: ".xlsx" },
  { key: "images", label: "Images", endpoint: "/api/supplier/import/images", accept: "image/*" },
  { key: "pricing", label: "Pricing", endpoint: "/api/supplier/import/pricing", accept: ".xlsx" },
  { key: "stock", label: "Stock", endpoint: "/api/supplier/import/stock", accept: ".xlsx" },
];

export default function SupplierImportPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ImportTab>("products");
  const [file, setFile] = useState<File | null>(null);
  const [productId, setProductId] = useState("");
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeConfig = TABS.find((t) => t.key === activeTab)!;

  const handleSubmit = async () => {
    if ((activeTab === "images" && !productId) || (!file && activeTab !== "images")) {
      setError("Please provide required fields");
      return;
    }

    if (activeTab !== "images" && !file) {
      setError("Please select a file");
      return;
    }

    if (activeTab === "images" && !file && !productId) {
      setError("Please select images and provide product ID");
      return;
    }

    setLoading(true);
    setError("");
    setReport(null);

    try {
      const formData = new FormData();
      if (file) formData.append("file", file);
      if (activeTab === "images" && productId) formData.append("productId", productId);

      // For images tab, append files individually
      if (activeTab === "images" && fileInputRef.current?.files) {
        const filesList = fileInputRef.current.files;
        for (let i = 0; i < filesList.length; i++) {
          formData.append("images", filesList[i]);
        }
      }

      const res = await fetch(activeConfig.endpoint, {
        method: "POST",
        body: formData,
      });

      if (res.status === 401) {
        router.push("/supplier/login");
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Import failed");
        return;
      }

      setReport(data);
    } catch {
      setError("Network error during import");
    } finally {
      setLoading(false);
    }
  };

  const downloadTemplate = () => {
    let csv = "";
    if (activeTab === "products") {
      csv = "oem,name,description,category,brand,price,qualityGrade,weightKg,lengthCm,widthCm,heightCm,moq,warrantyMonths\n";
      csv += "OEM-001,Example Product,A sample part,Engine,ACME,99.99,AFTERMARKET,1.5,10,5,3,10,12\n";
    } else if (activeTab === "pricing") {
      csv = "oem,costPrice,currency,leadTimeDays\n";
      csv += "OEM-001,85.50,CNY,7\n";
    } else if (activeTab === "stock") {
      csv = "oem,stockQty\n";
      csv += "OEM-001,100\n";
    }

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeTab}_template.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: "0 auto" }}>
      <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 24, color: "#1e293b" }}>
        Import Data
      </h1>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, marginBottom: 24, borderBottom: "2px solid #e2e8f0" }}>
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => { setActiveTab(tab.key); setReport(null); setError(""); setFile(null); setProductId(""); }}
            style={{
              padding: "10px 20px",
              fontSize: 14,
              fontWeight: activeTab === tab.key ? 600 : 400,
              color: activeTab === tab.key ? "#2563eb" : "#64748b",
              background: "transparent",
              border: "none",
              borderBottom: activeTab === tab.key ? "2px solid #2563eb" : "2px solid transparent",
              cursor: "pointer",
              marginBottom: -2,
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Upload Area */}
      <div style={{
        background: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: 8,
        padding: 24,
        marginBottom: 24,
      }}>
        {activeTab === "images" && (
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontSize: 14, fontWeight: 500, marginBottom: 6, color: "#334155" }}>
              Product ID
            </label>
            <input
              type="text"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              placeholder="Enter product ID"
              style={{
                width: "100%",
                maxWidth: 400,
                padding: "8px 12px",
                border: "1px solid #cbd5e1",
                borderRadius: 6,
                fontSize: 14,
              }}
            />
          </div>
        )}

        <div style={{ marginBottom: 16 }}>
          <label style={{ display: "block", fontSize: 14, fontWeight: 500, marginBottom: 6, color: "#334155" }}>
            {activeTab === "images" ? "Select Images" : "Upload Excel File"}
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept={activeConfig.accept}
            multiple={activeTab === "images"}
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            style={{
              display: "block",
              padding: "8px 0",
              fontSize: 14,
            }}
          />
          {file && (
            <p style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>
              Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)
            </p>
          )}
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{
              padding: "10px 24px",
              background: loading ? "#93c5fd" : "#2563eb",
              color: "#fff",
              border: "none",
              borderRadius: 6,
              fontSize: 14,
              fontWeight: 500,
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "Importing..." : "Start Import"}
          </button>
          <button
            onClick={downloadTemplate}
            style={{
              padding: "10px 24px",
              background: "#f1f5f9",
              color: "#334155",
              border: "1px solid #cbd5e1",
              borderRadius: 6,
              fontSize: 14,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            Download Template
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={{
          padding: "12px 16px",
          background: "#fef2f2",
          border: "1px solid #fecaca",
          borderRadius: 6,
          color: "#dc2626",
          fontSize: 14,
          marginBottom: 16,
        }}>
          {error}
        </div>
      )}

      {/* Report */}
      {report && (
        <div style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: 8,
          padding: 24,
        }}>
          <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16, color: "#1e293b" }}>
            Import Report
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {report.total !== undefined && (
              <p style={{ fontSize: 14 }}>Total rows: <strong>{report.total}</strong></p>
            )}
            {report.imported !== undefined && (
              <p style={{ fontSize: 14, color: "#16a34a" }}>Imported: <strong>{report.imported}</strong></p>
            )}
            {report.uploaded !== undefined && (
              <p style={{ fontSize: 14, color: "#16a34a" }}>Uploaded: <strong>{report.uploaded}</strong></p>
            )}
            {report.updated !== undefined && (
              <p style={{ fontSize: 14, color: "#2563eb" }}>Updated: <strong>{report.updated}</strong></p>
            )}
            {report.created !== undefined && (
              <p style={{ fontSize: 14, color: "#16a34a" }}>Created: <strong>{report.created}</strong></p>
            )}
            {report.skipped !== undefined && report.skipped > 0 && (
              <p style={{ fontSize: 14, color: "#d97706" }}>Skipped: <strong>{report.skipped}</strong></p>
            )}

            {report.images && report.images.length > 0 && (
              <div>
                <p style={{ fontSize: 14, marginBottom: 8 }}>Uploaded images:</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {report.images.map((img) => (
                    <div key={img.id} style={{ width: 80, height: 80, background: "#f1f5f9", borderRadius: 6, overflow: "hidden", position: "relative" }}>
                      <Image src={img.url} alt="" fill style={{ objectFit: "cover" }} sizes="80px" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {report.duplicates && report.duplicates.length > 0 && (
              <div>
                <p style={{ fontSize: 14, fontWeight: 500, color: "#d97706", marginTop: 8 }}>
                  Duplicate OEMs ({report.duplicates.length}):
                </p>
                <ul style={{ fontSize: 13, color: "#64748b", paddingLeft: 20, marginTop: 4 }}>
                  {report.duplicates.slice(0, 20).map((oem, i) => (
                    <li key={i}>{oem}</li>
                  ))}
                  {report.duplicates.length > 20 && (
                    <li>...and {report.duplicates.length - 20} more</li>
                  )}
                </ul>
              </div>
            )}

            {report.notFound && report.notFound.length > 0 && (
              <div>
                <p style={{ fontSize: 14, fontWeight: 500, color: "#dc2626", marginTop: 8 }}>
                  Not Found ({report.notFound.length}):
                </p>
                <ul style={{ fontSize: 13, color: "#64748b", paddingLeft: 20, marginTop: 4 }}>
                  {report.notFound.slice(0, 20).map((oem, i) => (
                    <li key={i}>{oem}</li>
                  ))}
                  {report.notFound.length > 20 && (
                    <li>...and {report.notFound.length - 20} more</li>
                  )}
                </ul>
              </div>
            )}

            {report.skippedDetails && report.skippedDetails.length > 0 && (
              <div>
                <p style={{ fontSize: 14, fontWeight: 500, color: "#d97706", marginTop: 8 }}>
                  Skipped Details ({report.skippedDetails.length}):
                </p>
                <ul style={{ fontSize: 13, color: "#64748b", paddingLeft: 20, marginTop: 4 }}>
                  {report.skippedDetails.slice(0, 10).map((detail, i) => (
                    <li key={i}>{detail}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
