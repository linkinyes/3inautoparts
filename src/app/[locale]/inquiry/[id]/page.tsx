import { notFound } from "next/navigation";
import prisma from "@/lib/db";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, locale } = await params;

  const inquiry = await prisma.inquiry.findUnique({
    where: { id },
    select: { id: true, partOem: true },
  });

  if (!inquiry) return { title: "询价不存在 — EPC汽车配件平台" };

  const title = `询价详情 #${inquiry.id.slice(0, 8)} — EPC汽车配件平台`;
  const description = inquiry.partOem
    ? `查看 OEM ${inquiry.partOem} 的询价详情及供应商报价`
    : "查看询价详情及供应商报价";
  const url = `https://3inautoparts.com/${locale}/inquiry/${inquiry.id}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "EPC汽车配件平台",
      type: "website",
    },
    twitter: { card: "summary", title, description },
  };
}

export default async function InquiryDetailPage({ params }: Props) {
  const { id } = await params;

  const inquiry = await prisma.inquiry.findUnique({
    where: { id },
    include: {
      quotes: {
        orderBy: { createdAt: "desc" },
        include: {
          supplier: {
            select: { name: true, company: true, country: true },
          },
        },
      },
    },
  });

  if (!inquiry) notFound();

  const statusLabels: Record<string, string> = {
    PENDING: "待处理",
    PROCESSING: "处理中",
    QUOTED: "已报价",
    SHIPPED: "已发货",
    COMPLETED: "已完成",
    CANCELLED: "已取消",
  };

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-4xl mx-auto px-4 py-16">
        <h1 className="text-2xl font-bold text-white mb-8">询价详情</h1>

        {/* Inquiry Info */}
        <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-6 mb-8">
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <span className="text-xs font-mono text-zinc-500">#{inquiry.id.slice(0, 12)}</span>
            <span className="inline-flex text-xs font-medium px-2.5 py-1 rounded-md border bg-amber-900/30 text-amber-400 border-amber-700">
              {statusLabels[inquiry.status] ?? inquiry.status}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            {inquiry.vin && (
              <div>
                <dt className="text-zinc-500">VIN</dt>
                <dd className="font-mono text-zinc-300 mt-0.5">{inquiry.vin}</dd>
              </div>
            )}
            {inquiry.partOem && (
              <div>
                <dt className="text-zinc-500">OEM 编号</dt>
                <dd className="font-mono text-zinc-300 mt-0.5">{inquiry.partOem}</dd>
              </div>
            )}
            <div>
              <dt className="text-zinc-500">数量</dt>
              <dd className="text-zinc-300 mt-0.5">{inquiry.quantity}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">提交时间</dt>
              <dd className="text-zinc-300 mt-0.5">
                {new Date(inquiry.createdAt).toLocaleString("zh-CN")}
              </dd>
            </div>
          </div>

          {inquiry.notes && (
            <div className="mt-4 pt-4 border-t border-zinc-800">
              <dt className="text-sm text-zinc-500 mb-1">备注</dt>
              <dd className="text-sm text-zinc-400">{inquiry.notes}</dd>
            </div>
          )}
        </div>

        {/* Quotes */}
        <h2 className="text-xl font-semibold text-white mb-4">
          报价列表
          {inquiry.quotes.length > 0 && (
            <span className="ml-2 text-sm font-normal text-zinc-500">
              共 {inquiry.quotes.length} 条
            </span>
          )}
        </h2>

        {inquiry.quotes.length === 0 && (
          <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-12 text-center">
            <p className="text-zinc-500">暂无报价，请耐心等待</p>
          </div>
        )}

        {inquiry.quotes.length > 0 && (
          <div className="space-y-4">
            {inquiry.quotes.map((quote) => (
              <div
                key={quote.id}
                className="rounded-xl bg-zinc-900 border border-zinc-800 p-5"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-medium text-zinc-200">
                      {quote.supplier.name}
                    </h3>
                    {quote.supplier.company && (
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {quote.supplier.company}
                        {quote.supplier.country && ` · ${quote.supplier.country}`}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-emerald-400">
                      {quote.currency === "CNY" ? "¥" : quote.currency}
                      {quote.price.toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-zinc-400">
                  <span>库存: {quote.stockQuantity} 件</span>
                  <span>交期: {quote.leadTimeDays} 天</span>
                </div>

                {quote.notes && (
                  <p className="mt-3 pt-3 border-t border-zinc-800 text-sm text-zinc-500">
                    {quote.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Back link */}
        <div className="mt-8">
          <a
            href="/inquiry"
            className="text-sm text-blue-400 hover:text-blue-300 transition"
          >
            ← 返回询价
          </a>
        </div>
      </div>
    </div>
  );
}
