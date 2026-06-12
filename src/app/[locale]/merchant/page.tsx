"use client";

import { useState, useEffect, useCallback } from "react";
import MerchantActions from "./MerchantActions";
import type { InquiryItem } from "./types";

const STATUS_OPTIONS = [
  { value: "", label: "全部状态" },
  { value: "PENDING", label: "待处理" },
  { value: "PROCESSING", label: "处理中" },
  { value: "QUOTED", label: "已报价" },
  { value: "SHIPPED", label: "已发货" },
  { value: "COMPLETED", label: "已完成" },
  { value: "CANCELLED", label: "已取消" },
];

export default function MerchantPage() {
  const [items, setItems] = useState<InquiryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [vinInput, setVinInput] = useState("");
  const [oemInput, setOemInput] = useState("");
  const [searchVin, setSearchVin] = useState("");
  const [searchOem, setSearchOem] = useState("");
  const [loading, setLoading] = useState(true);

  const pageSize = 20;

  const fetchInquiries = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (status) params.set("status", status);
    if (searchVin.trim()) params.set("vin", searchVin.trim());
    if (searchOem.trim()) params.set("oem", searchOem.trim());

    try {
      const res = await fetch(`/api/merchant/inquiries?${params}`);
      const data = await res.json();
      setItems(data.items);
      setTotal(data.total);
    } catch {
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, status, searchVin, searchOem]);

  useEffect(() => {
    fetchInquiries();
  }, [fetchInquiries]);

  const handleVinSearch = () => {
    setSearchVin(vinInput);
    setPage(1);
  };

  const handleOemSearch = () => {
    setSearchOem(oemInput);
    setPage(1);
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="flex flex-col flex-1 bg-background">
      <div className="max-w-5xl mx-auto w-full px-4 py-12">
        <h1 className="text-2xl font-bold text-foreground mb-6">商家后台 - 询价管理</h1>

        {/* 筛选栏 */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            className="h-10 rounded-lg bg-card border border-border px-3 text-sm text-foreground"
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="VIN 搜索"
              value={vinInput}
              onChange={(e) => setVinInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleVinSearch(); }}
              className="h-10 w-48 rounded-lg bg-card border border-border px-3 text-sm text-muted-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
            />
            <button
              onClick={handleVinSearch}
              className="h-10 px-4 rounded-lg bg-primary text-xs text-primary-foreground font-medium hover:bg-primary hover:brightness-90 transition cursor-pointer"
            >
              搜索
            </button>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="OEM 搜索"
              value={oemInput}
              onChange={(e) => setOemInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleOemSearch(); }}
              className="h-10 w-48 rounded-lg bg-card border border-border px-3 text-sm text-muted-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
            />
            <button
              onClick={handleOemSearch}
              className="h-10 px-4 rounded-lg bg-primary text-xs text-primary-foreground font-medium hover:bg-primary hover:brightness-90 transition cursor-pointer"
            >
              搜索
            </button>
          </div>

          <span className="text-xs text-muted-foreground ml-auto">
            共 {total} 条记录
          </span>
        </div>

        {/* Loading */}
        {loading && (
          <div className="rounded-xl bg-card border border-border p-12 text-center">
            <p className="text-sm text-muted-foreground">加载中...</p>
          </div>
        )}

        {/* 空状态 */}
        {!loading && items.length === 0 && (
          <div className="rounded-xl bg-card border border-border p-12 text-center">
            <p className="text-muted-foreground">暂无询价记录</p>
          </div>
        )}

        {/* 列表 */}
        {!loading && items.length > 0 && (
          <>
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-card border border-border p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-3">
                      {item.vin && (
                        <span className="text-sm font-mono text-muted-foreground">
                          VIN: {item.vin}
                        </span>
                      )}
                      {item.partOem && (
                        <span className="text-sm font-mono text-primary">
                          OEM: {item.partOem}
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground">
                        数量: {item.quantity}
                      </span>
                    </div>

                    {item.notes && (
                      <p className="text-sm text-muted-foreground truncate">
                        备注: {item.notes}
                      </p>
                    )}

                    <p className="text-xs text-muted-foreground">
                      {new Date(item.createdAt).toLocaleString("zh-CN", {
                        year: "numeric",
                        month: "2-digit",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <MerchantActions inquiry={item} />
                  </div>
                </div>
              ))}
            </div>

            {/* 分页 */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 mt-8">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="h-9 px-4 rounded-lg bg-card border border-border text-sm text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  上一页
                </button>
                <span className="text-sm text-muted-foreground">
                  第 {page} / {totalPages} 页
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="h-9 px-4 rounded-lg bg-card border border-border text-sm text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                >
                  下一页
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
