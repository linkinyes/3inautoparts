"use client";

import { useState, FormEvent, useRef } from "react";

interface FieldMap {
  oem: string;
  name: string;
  brand: string;
  category: string;
  price: string;
  description: string;
}

interface ImportResult {
  total: number;
  created: number;
  skipped: number;
  errors: { row: number; oem: string; reason: string }[];
}

const SUGGESTED_HEADERS: Record<string, string[]> = {
  oem: ["OEM", "oem", "OEM编号", "零件号", "OE号"],
  name: ["名称", "name", "产品名称", "零件名称", "品名"],
  brand: ["品牌", "brand", "Brand", "适用品牌"],
  category: ["类别", "category", "分类", "品类"],
  price: ["价格", "price", "单价", "售价"],
  description: ["描述", "description", "备注", "说明"],
};

export default function ImportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [sheetName, setSheetName] = useState("");
  const [columns, setColumns] = useState<string[]>([]);
  const [preview, setPreview] = useState<Record<string, unknown>[]>([]);
  const [fieldMap, setFieldMap] = useState<FieldMap>({
    oem: "", name: "", brand: "", category: "", price: "", description: "",
  });
  const [result, setResult] = useState<ImportResult | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function guessField(header: string): string {
    const h = header.trim().toLowerCase();
    for (const [field, candidates] of Object.entries(SUGGESTED_HEADERS)) {
      if (candidates.map((c) => c.toLowerCase()).includes(h)) return field;
    }
    return "";
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setResult(null);
    parseFile(f);
  }

  async function parseFile(file: File) {
    const XLSX = (await import("xlsx")).default;
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(new Uint8Array(buf), { type: "array" });
    const sheet = sheetName || wb.SheetNames[0];
    if (!sheetName) setSheetName(sheet);

    const ws = wb.Sheets[sheet];
    const data = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: "" });

    if (data.length === 0) return;

    const headers = Object.keys(data[0]);
    setColumns(headers);
    setPreview(data.slice(0, 5));

    // Auto guess field mapping
    const map: Record<string, string> = { oem: "", name: "", brand: "", category: "", price: "", description: "" };
    for (const h of headers) {
      const g = guessField(h);
      if (g && !map[g]) {
        map[g] = h;
      }
    }
    setFieldMap(map as unknown as FieldMap);
  }

  async function handleImport() {
    if (!file) return;
    if (!fieldMap.oem || !fieldMap.name) {
      setResult({ total: 0, created: 0, skipped: 0, errors: [{ row: 0, oem: "", reason: "OEM 和 名称 为必选映射字段" }] });
      return;
    }

    setImporting(true);

    try {
      const XLSX = (await import("xlsx")).default;
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(new Uint8Array(buf), { type: "array" });
      const ws = wb.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: "" });

      const res = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows, fieldMap }),
      });

      const data = await res.json();
      setResult(data);
    } catch {
      setResult({ total: 0, created: 0, skipped: 0, errors: [{ row: 0, oem: "", reason: "网络错误" }] });
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-2xl font-bold text-foreground mb-2">产品批量导入</h1>
        <p className="text-muted-foreground mb-8">上传 Excel (.xlsx) 文件，映射字段后批量导入产品数据</p>

        {/* File Upload */}
        <div className="rounded-2xl bg-card border border-border p-8 mb-8">
          <input ref={fileRef} type="file" accept=".xlsx,.xls" onChange={handleFileSelect}
            className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-6 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-blue-500 file:transition file:cursor-pointer" />
        </div>

        {/* Preview */}
        {preview.length > 0 && (
          <div className="rounded-2xl bg-card border border-border p-6 mb-8">
            <h2 className="text-lg font-semibold text-foreground mb-4">数据预览（前 5 行）</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-foreground">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 px-3 text-muted-foreground">#</th>
                    {columns.map((c) => (
                      <th key={c} className="text-left py-2 px-3 text-muted-foreground">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.map((row, i) => (
                    <tr key={i} className="border-b border-border">
                      <td className="py-2 px-3 text-muted-foreground">{i + 1}</td>
                      {columns.map((c) => (
                        <td key={c} className="py-2 px-3">{String(row[c] ?? "")}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Field Mapping */}
        {columns.length > 0 && (
          <div className="rounded-2xl bg-card border border-border p-6 mb-8">
            <h2 className="text-lg font-semibold text-foreground mb-4">字段映射</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(["oem", "name", "brand", "category", "price", "description"] as const).map((field) => (
                <div key={field}>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    {field === "oem" ? "OEM *" : field === "name" ? "名称 *" : field}
                  </label>
                  <select value={fieldMap[field]} onChange={(e) => setFieldMap((prev) => ({ ...prev, [field]: e.target.value }))}
                    className="w-full h-10 rounded-lg bg-card border border-border px-3 text-sm text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/50">
                    <option value="">-- 不映射 --</option>
                    {columns.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <button onClick={handleImport} disabled={importing || !fieldMap.oem || !fieldMap.name}
              className="mt-6 px-8 py-3 rounded-xl bg-emerald-600 text-foreground font-medium hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer">
              {importing ? "导入中…" : `导入${preview.length >= 5 ? '（前5行为预览）' : ''}`}
            </button>
          </div>
        )}

        {/* Import Result */}
        {result && (
          <div className="rounded-2xl bg-card border border-border p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4">导入结果</h2>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="rounded-lg bg-card p-4 text-center">
                <p className="text-2xl font-bold text-muted-foreground">{result.total}</p>
                <p className="text-xs text-muted-foreground mt-1">总行数</p>
              </div>
              <div className="rounded-lg bg-card p-4 text-center">
                <p className="text-2xl font-bold text-emerald-400">{result.created}</p>
                <p className="text-xs text-muted-foreground mt-1">新建</p>
              </div>
              <div className="rounded-lg bg-card p-4 text-center">
                <p className="text-2xl font-bold text-amber-400">{result.skipped}</p>
                <p className="text-xs text-muted-foreground mt-1">跳过</p>
              </div>
            </div>

            {result.errors.length > 0 && (
              <div>
                <p className="text-sm font-medium text-red-400 mb-2">错误报告</p>
                <div className="rounded-lg bg-red-900/10 border border-red-800/30 overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-red-800/20">
                        <th className="text-left py-2 px-3 text-red-400">行号</th>
                        <th className="text-left py-2 px-3 text-red-400">OEM</th>
                        <th className="text-left py-2 px-3 text-red-400">原因</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.errors.map((err, i) => (
                        <tr key={i} className="border-b border-red-800/10">
                          <td className="py-2 px-3 text-red-300">{err.row}</td>
                          <td className="py-2 px-3 text-red-300">{err.oem}</td>
                          <td className="py-2 px-3 text-red-300">{err.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}