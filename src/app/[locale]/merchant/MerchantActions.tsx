"use client";

import { useState } from "react";
import type { InquiryStatus } from "./types";

interface InquiryItem {
  id: string;
  vin: string | null;
  partOem: string | null;
  quantity: number;
  status: string;
  notes: string | null;
  quotedPrice: number | null;
  createdAt: string;
}

export default function MerchantActions({ inquiry }: { inquiry: InquiryItem }) {
  const [showQuote, setShowQuote] = useState(false);
  const [quotedPrice, setQuotedPrice] = useState("");
  const [quoteNotes, setQuoteNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [currentStatus, setCurrentStatus] = useState(inquiry.status);

  async function handleQuote() {
    const price = parseFloat(quotedPrice);
    if (isNaN(price) || price <= 0) return;

    setSaving(true);
    try {
      // 1. 创建 InquiryQuote 记录
      const supplierRes = await fetch("/api/merchant/suppliers");
      let supplierId = "";
      if (supplierRes.ok) {
        const suppliers = await supplierRes.json();
        if (suppliers.items && suppliers.items.length > 0) {
          supplierId = suppliers.items[0].id;
        }
      }

      if (supplierId) {
        await fetch("/api/merchant/quotes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            inquiryId: inquiry.id,
            supplierId,
            price,
            currency: "CNY",
            stockQuantity: 10,
            leadTimeDays: 7,
            notes: quoteNotes.trim() || null,
          }),
        });
      }

      // 2. 更新 Inquiry 状态
      const res = await fetch("/api/merchant/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: inquiry.id,
          status: "QUOTED" as InquiryStatus,
          quotedPrice: price,
          notes: quoteNotes.trim() || null,
        }),
      });

      if (res.ok) {
        setCurrentStatus("QUOTED");
        setShowQuote(false);
      }
    } catch {
      // ignore
    } finally {
      setSaving(false);
    }
  }

  const statusLabels: Record<string, string> = {
    PENDING: "待处理",
    PROCESSING: "处理中",
    QUOTED: "已报价",
    SHIPPED: "已发货",
    COMPLETED: "已完成",
    CANCELLED: "已取消",
  };

  const statusColors: Record<string, string> = {
    PENDING: "bg-amber-900/30 text-amber-400 border-amber-700",
    PROCESSING: "bg-blue-900/30 text-primary border-blue-700",
    QUOTED: "bg-emerald-900/30 text-emerald-400 border-emerald-700",
    SHIPPED: "bg-violet-900/30 text-violet-400 border-violet-700",
    COMPLETED: "bg-muted text-muted-foreground border-border",
    CANCELLED: "bg-red-900/30 text-red-400 border-red-700",
  };

  return (
    <div className="flex items-center gap-3">
      <span
        className={`inline-flex text-xs font-medium px-2.5 py-1 rounded-md border ${statusColors[currentStatus] ?? statusColors.PENDING}`}
      >
        {statusLabels[currentStatus] ?? currentStatus}
      </span>

      {inquiry.quotedPrice !== null && (
        <span className="text-sm text-emerald-400 font-medium">
          ¥{inquiry.quotedPrice.toLocaleString()}
        </span>
      )}

      {currentStatus !== "QUOTED" && !showQuote && (
        <button
          onClick={() => setShowQuote(true)}
          className="text-xs text-primary hover:text-primary transition cursor-pointer"
        >
          标记已报价
        </button>
      )}

      {showQuote && (
        <div className="flex items-center gap-2 ml-2">
          <input
            type="number"
            placeholder="报价金额"
            value={quotedPrice}
            onChange={(e) => setQuotedPrice(e.target.value)}
            min={0}
            step={0.01}
            className="w-28 h-8 rounded-md bg-muted border border-border px-2.5 text-xs text-muted-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
          />
          <input
            type="text"
            placeholder="备注（可选）"
            value={quoteNotes}
            onChange={(e) => setQuoteNotes(e.target.value)}
            className="w-36 h-8 rounded-md bg-muted border border-border px-2.5 text-xs text-muted-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
          />
          <button
            onClick={handleQuote}
            disabled={saving}
            className="h-8 px-3 rounded-md bg-emerald-600 text-xs text-foreground font-medium hover:bg-emerald-500 disabled:opacity-50 transition cursor-pointer"
          >
            {saving ? "…" : "确认"}
          </button>
          <button
            onClick={() => setShowQuote(false)}
            className="h-8 px-2 rounded-md text-xs text-muted-foreground hover:text-foreground transition cursor-pointer"
          >
            取消
          </button>
        </div>
      )}
    </div>
  );
}