"use client";

import { useState, FormEvent } from "react";

export default function InquiryForm() {
  const [vin, setVin] = useState("");
  const [partOem, setPartOem] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (!vin.trim() && !partOem.trim()) {
      setResult({ success: false, message: "VIN 码和 OEM 编号至少填写一个" });
      return;
    }

    setSubmitting(true);
    setResult(null);

    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vin: vin.trim() || null,
          partOem: partOem.trim() || null,
          quantity,
          notes: notes.trim() || null,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setResult({ success: true, message: "询价已提交，我们会尽快回复" });
        if (data.id) {
          window.location.href = `/inquiry/${data.id}`;
        }
        setVin("");
        setPartOem("");
        setQuantity(1);
        setNotes("");
      } else {
        setResult({ success: false, message: data.error ?? "提交失败，请重试" });
      }
    } catch {
      setResult({ success: false, message: "网络错误，请重试" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-lg mx-auto space-y-6">
      {/* VIN Code */}
      <div>
        <label htmlFor="vin" className="block text-sm font-medium text-foreground mb-1.5">
          VIN 码 <span className="text-muted-foreground">（可选）</span>
        </label>
        <input
          id="vin"
          type="text"
          value={vin}
          onChange={(e) => setVin(e.target.value.toUpperCase())}
          placeholder="17位车辆识别码"
          maxLength={17}
          className="w-full h-11 rounded-lg bg-card border border-border px-4 text-muted-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/50 focus:border-primary transition"
        />
      </div>

      {/* OEM Number */}
      <div>
        <label htmlFor="partOem" className="block text-sm font-medium text-foreground mb-1.5">
          OEM 编号 <span className="text-muted-foreground">（可选）</span>
        </label>
        <input
          id="partOem"
          type="text"
          value={partOem}
          onChange={(e) => setPartOem(e.target.value)}
          placeholder="如 BYD-12345678"
          className="w-full h-11 rounded-lg bg-card border border-border px-4 text-muted-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/50 focus:border-primary transition"
        />
      </div>

      <p className="text-xs text-muted-foreground -mt-4">VIN 码和 OEM 编号至少填写一个</p>

      {/* Quantity */}
      <div>
        <label htmlFor="quantity" className="block text-sm font-medium text-foreground mb-1.5">
          数量
        </label>
        <input
          id="quantity"
          type="number"
          value={quantity}
          onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
          min={1}
          className="w-full h-11 rounded-lg bg-card border border-border px-4 text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/50 focus:border-primary transition"
        />
      </div>

      {/* Notes */}
      <div>
        <label htmlFor="notes" className="block text-sm font-medium text-foreground mb-1.5">
          备注
        </label>
        <textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="补充说明…"
          rows={3}
          className="w-full rounded-lg bg-card border border-border px-4 py-2.5 text-muted-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/50 focus:border-primary transition resize-none"
        />
      </div>

      {/* Result Message */}
      {result && (
        <div
          className={`rounded-lg px-4 py-3 text-sm ${
            result.success
              ? "bg-emerald-900/30 border border-emerald-700 text-emerald-300"
              : "bg-red-900/30 border border-red-700 text-red-300"
          }`}
        >
          {result.message}
        </div>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={submitting}
        className="w-full h-12 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary hover:brightness-90 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
      >
        {submitting ? "提交中…" : "提交询价"}
      </button>
    </form>
  );
}