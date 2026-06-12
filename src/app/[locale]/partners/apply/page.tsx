"use client";

import { useState, FormEvent } from "react";

export default function ApplyPage() {
  const [form, setForm] = useState({
    company: "",
    contactName: "",
    email: "",
    phone: "",
    country: "",
    website: "",
    productCategories: "",
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  function updateField(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.company || !form.contactName || !form.email || !form.phone) {
      setResult({ success: false, message: "请填写所有必填字段" });
      return;
    }

    setSubmitting(true);
    setResult(null);

    try {
      const res = await fetch("/api/partners/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: form.company.trim(),
          contactName: form.contactName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          country: form.country.trim() || null,
          website: form.website.trim() || null,
          productCategories: form.productCategories.trim() || null,
          notes: form.notes.trim() || null,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setResult({ success: true, message: "申请已提交，我们将在 1-3 个工作日内审核并邮件通知您" });
      } else {
        setResult({ success: false, message: data.error || "提交失败，请重试" });
      }
    } catch {
      setResult({ success: false, message: "网络错误，请重试" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto px-4 py-16">
        <h1 className="text-2xl font-bold text-foreground mb-2">供应商入驻申请</h1>
        <p className="text-muted-foreground mb-8">填写以下信息提交入驻申请，我们会在审核后通知您</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              公司名称 <span className="text-red-400">*</span>
            </label>
            <input type="text" value={form.company} onChange={updateField("company")}
              placeholder="您的公司全称"
              className="w-full h-11 rounded-lg bg-card border border-border px-4 text-muted-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/50" />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              联系人 <span className="text-red-400">*</span>
            </label>
            <input type="text" value={form.contactName} onChange={updateField("contactName")}
              placeholder="您的姓名"
              className="w-full h-11 rounded-lg bg-card border border-border px-4 text-muted-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/50" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                邮箱 <span className="text-red-400">*</span>
              </label>
              <input type="email" value={form.email} onChange={updateField("email")}
                placeholder="your@company.com"
                className="w-full h-11 rounded-lg bg-card border border-border px-4 text-muted-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">
                电话 <span className="text-red-400">*</span>
              </label>
              <input type="tel" value={form.phone} onChange={updateField("phone")}
                placeholder="+86 13800138000"
                className="w-full h-11 rounded-lg bg-card border border-border px-4 text-muted-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/50" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">国家</label>
            <input type="text" value={form.country} onChange={updateField("country")}
              placeholder="如 China"
              className="w-full h-11 rounded-lg bg-card border border-border px-4 text-muted-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/50" />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">网站</label>
            <input type="url" value={form.website} onChange={updateField("website")}
              placeholder="https://www.yourcompany.com"
              className="w-full h-11 rounded-lg bg-card border border-border px-4 text-muted-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/50" />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">主营产品类别</label>
            <input type="text" value={form.productCategories} onChange={updateField("productCategories")}
              placeholder="如 大灯总成、保险杠、发动机部件"
              className="w-full h-11 rounded-lg bg-card border border-border px-4 text-muted-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/50" />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">备注</label>
            <textarea value={form.notes} onChange={updateField("notes")}
              placeholder="其他想补充的信息…"
              rows={3}
              className="w-full rounded-lg bg-card border border-border px-4 py-2.5 text-muted-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/50 resize-none" />
          </div>

          {result && (
            <div className={`rounded-lg px-4 py-3 text-sm ${
              result.success
                ? "bg-emerald-900/30 border border-emerald-700 text-emerald-300"
                : "bg-red-900/30 border border-red-700 text-red-300"
            }`}>
              {result.message}
            </div>
          )}

          <button type="submit" disabled={submitting}
            className="w-full h-12 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary hover:brightness-90 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer">
            {submitting ? "提交中…" : "提交申请"}
          </button>
        </form>
      </div>
    </div>
  );
}