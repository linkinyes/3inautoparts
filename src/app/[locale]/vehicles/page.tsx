import prisma from "@/lib/db";
import { routing } from "@/i18n/routing";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";

const TYPE_LABELS: Record<string, string> = {
  NEW_EV: "🆕 新车",
  USED_EV: "🔄 二手",
  EXPORT_EV: "🌍 出口",
};

const CANONICAL_HOST = "https://3inautoparts.com";

export const metadata: Metadata = {
  title: "整车市场 — EPC新能源汽车生态平台",
  description:
    "全球新能源汽车在线交易平台。新车选购、二手车交易、出口服务全覆盖。比亚迪、特斯拉、蔚来、小鹏等热门新能源车型一站式比价。",
  alternates: {
    canonical: `${CANONICAL_HOST}/vehicles`,
    languages: Object.fromEntries(
      routing.locales.map((l) => [
        l,
        `${CANONICAL_HOST}${l === routing.defaultLocale ? "" : "/" + l}/vehicles`,
      ])
    ),
  },
  openGraph: {
    title: "整车市场 — EPC新能源汽车生态平台",
    description:
      "全球新能源汽车在线交易平台。新车选购、二手车交易、出口服务全覆盖。",
    url: `${CANONICAL_HOST}/vehicles`,
    siteName: "EPC新能源汽车生态平台",
    locale: "zh_CN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "整车市场 — EPC新能源汽车生态平台",
    description:
      "全球新能源汽车在线交易平台。新车选购、二手车交易、出口服务全覆盖。",
  },
};

export default async function VehiclesPage() {
  const vehicles = await prisma.vehicleListing.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "desc" },
    take: 12,
  });

  return (
    <main className="min-h-screen bg-zinc-950">
      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-zinc-500 mb-8">
          <Link href="/" className="hover:text-zinc-300 transition">
            首页
          </Link>
          <span>/</span>
          <span className="text-zinc-300">整车市场</span>
        </nav>

        <h1 className="text-3xl font-bold text-white mb-2">整车市场</h1>
        <p className="text-zinc-500 mb-8">
          全球新能源汽车在线选购、二手车交易及出口服务
        </p>

        {/* Type tabs */}
        <div className="flex gap-1 mb-8 border-b border-zinc-800">
          {Object.entries(TYPE_LABELS).map(([key, label]) => (
            <Link
              key={key}
              href={`/vehicles?type=${key}`}
              className={`px-4 py-2.5 text-sm font-medium transition border-b-2 ${
                false
                  ? "text-blue-400 border-blue-400"
                  : "text-zinc-500 border-transparent hover:text-zinc-300"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>

        {vehicles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {vehicles.map((v) => (
              <Link
                key={v.id}
                href={`/vehicles/${v.slug}`}
                className="group flex flex-col rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden hover:border-blue-500/50 transition"
              >
                {/* Image */}
                <div className="relative h-52 bg-zinc-800 overflow-hidden">
                  {v.images?.[0] ? (
                    <Image
                      src={v.images[0]}
                      alt={`${v.brand} ${v.modelName}`}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-700">
                      <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  )}
                  <span className="absolute top-3 left-3 px-2 py-1 rounded text-xs font-medium bg-blue-600/80 text-white">
                    {TYPE_LABELS[v.type] || v.type}
                  </span>
                </div>

                {/* Info */}
                <div className="p-4 flex flex-col flex-1">
                  <div className="flex items-start justify-between mb-1">
                    <span className="text-xs text-zinc-500">{v.brand}</span>
                    <span className="text-xs text-zinc-500">{v.year}</span>
                  </div>
                  <h3 className="text-base font-semibold text-white group-hover:text-blue-400 transition line-clamp-1 mb-2">
                    {v.modelName}
                  </h3>
                  {v.batteryRange ? (
                    <p className="text-xs text-zinc-400 mb-2">
                      续航 {v.batteryRange} km
                    </p>
                  ) : null}
                  {v.mileage ? (
                    <p className="text-xs text-zinc-500 mb-1">
                      {v.mileage.toLocaleString()} km
                    </p>
                  ) : null}
                  {v.price ? (
                    <p className="mt-auto text-lg font-bold text-blue-400">
                      {v.currency === "USD" ? "$" : "¥"}
                      {v.price.toLocaleString()}
                    </p>
                  ) : (
                    <p className="mt-auto text-sm text-zinc-600">价格面议</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="text-zinc-600 mb-4">
              <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-zinc-400 mb-2">
              暂无整车信息，敬请期待
            </h3>
            <p className="text-sm text-zinc-600 mb-6">
              我们的整车市场正在筹备中，欢迎订阅邮件获取上线通知
            </p>
            <div className="inline-flex gap-3">
              <input
                type="email"
                placeholder="输入邮箱地址"
                className="px-4 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-white text-sm placeholder-zinc-500 w-56 focus:outline-none focus:border-blue-500"
              />
              <button className="px-5 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-500 transition">
                订阅通知
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
