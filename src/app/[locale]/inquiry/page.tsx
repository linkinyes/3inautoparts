import type { Metadata } from "next";
import InquiryForm from "./InquiryForm";

export const metadata: Metadata = {
  title: "在线询价 — EPC汽车配件平台",
  description: "提交询价单获取全球供应商实时报价，涵盖新能源汽车原厂配件",
  alternates: { canonical: "/inquiry" },
  openGraph: {
    title: "在线询价 — EPC汽车配件平台",
    description: "提交询价单获取全球供应商实时报价，涵盖新能源汽车原厂配件",
    siteName: "EPC汽车配件平台",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "在线询价 — EPC汽车配件平台",
    description: "提交询价单获取全球供应商实时报价，涵盖新能源汽车原厂配件",
  },
};

export default function InquiryPage() {
  return (
    <div className="flex flex-col flex-1 bg-background">
      <div className="max-w-2xl mx-auto w-full px-4 py-16">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-foreground">在线询价</h1>
          <p className="mt-3 text-muted-foreground">
            填写以下信息，我们会尽快为您提供配件报价
          </p>
        </div>
        <div className="rounded-2xl bg-card border border-border p-8">
          <InquiryForm />
        </div>
      </div>
    </div>
  );
}