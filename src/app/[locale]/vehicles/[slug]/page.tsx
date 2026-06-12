import prisma from "@/lib/db";
import { routing } from "@/i18n/routing";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

const CANONICAL_HOST = "https://3inautoparts.com";

const TYPE_LABELS: Record<string, string> = {
  NEW_EV: "新车",
  USED_EV: "二手车",
  EXPORT_EV: "出口车",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const vehicle = await prisma.vehicleListing.findUnique({ where: { slug } });

  if (!vehicle || !vehicle.isPublished) {
    return { title: "车辆未找到 — EPC新能源汽车生态平台" };
  }

  const title = `${vehicle.brand} ${vehicle.modelName} (${vehicle.year}) — EPC整车市场`;
  const description =
    vehicle.description?.slice(0, 160) ||
    `${vehicle.brand} ${vehicle.modelName}，${vehicle.year}年款${TYPE_LABELS[vehicle.type] || ""}`;

  return {
    title,
    description,
    alternates: {
      canonical: `${CANONICAL_HOST}/vehicles/${slug}`,
      languages: Object.fromEntries(
        routing.locales.map((l) => [
          l,
          `${CANONICAL_HOST}${l === routing.defaultLocale ? "" : "/" + l}/vehicles/${slug}`,
        ])
      ),
    },
    openGraph: {
      title,
      description,
      url: `${CANONICAL_HOST}/vehicles/${slug}`,
      siteName: "EPC新能源汽车生态平台",
      locale: "zh_CN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function VehicleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const vehicle = await prisma.vehicleListing.findUnique({ where: { slug } });

  if (!vehicle || !vehicle.isPublished) {
    notFound();
  }

  const carJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Car",
    name: `${vehicle.brand} ${vehicle.modelName}`,
    brand: { "@type": "Brand", name: vehicle.brand },
    model: vehicle.modelName,
    vehicleModelDate: `${vehicle.year}`,
    ...(vehicle.mileage ? { mileageFromOdometer: `${vehicle.mileage} km` } : {}),
    fuelType: "Electric",
    ...(vehicle.price
      ? {
          offers: {
            "@type": "Offer",
            price: vehicle.price,
            priceCurrency: vehicle.currency || "CNY",
          },
        }
      : {}),
    ...(vehicle.images?.[0] ? { image: vehicle.images[0] } : {}),
  });

  return (
    <main className="min-h-screen bg-zinc-950">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: carJsonLd }}
      />

      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-zinc-500 mb-8">
          <Link href="/" className="hover:text-zinc-300 transition">
            首页
          </Link>
          <span>/</span>
          <Link href="/vehicles" className="hover:text-zinc-300 transition">
            整车市场
          </Link>
          <span>/</span>
          <span className="text-zinc-300">
            {vehicle.brand} {vehicle.modelName}
          </span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Image Gallery */}
          <div className="space-y-4">
            <div className="relative aspect-[4/3] rounded-xl bg-zinc-800 overflow-hidden">
              {vehicle.images?.[0] ? (
                <Image
                  src={vehicle.images[0]}
                  alt={`${vehicle.brand} ${vehicle.modelName}`}
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  priority
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-zinc-700">
                  <svg className="w-20 h-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              )}
            </div>
            {vehicle.images && vehicle.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto">
                {vehicle.images.slice(1, 6).map((img, i) => (
                  <div
                    key={i}
                    className="relative w-24 h-24 rounded-lg bg-zinc-800 overflow-hidden flex-shrink-0"
                  >
                    <Image
                      src={img}
                      alt={`${vehicle.brand} ${vehicle.modelName} ${i + 2}`}
                      fill
                      className="object-cover"
                      sizes="96px"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Specs & Info */}
          <div>
            <span className="inline-block px-3 py-1 rounded text-sm font-medium bg-blue-600/20 text-blue-400 border border-blue-500/30 mb-3">
              {TYPE_LABELS[vehicle.type] || vehicle.type}
            </span>
            <h1 className="text-2xl lg:text-3xl font-bold text-white mb-1">
              {vehicle.brand} {vehicle.modelName}
            </h1>
            <p className="text-zinc-500 mb-6">{vehicle.year} 年款</p>

            {vehicle.price ? (
              <div className="mb-6">
                <p className="text-3xl font-bold text-blue-400">
                  {vehicle.currency === "USD" ? "$" : "¥"}
                  {vehicle.price.toLocaleString()}
                </p>
              </div>
            ) : (
              <p className="text-zinc-600 mb-6">价格面议</p>
            )}

            {/* Specs Table */}
            <div className="rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden mb-6">
              <table className="w-full text-sm">
                <tbody>
                  <SpecRow label="品牌" value={vehicle.brand} />
                  <SpecRow label="型号" value={vehicle.modelName} />
                  <SpecRow label="年份" value={String(vehicle.year)} />
                  <SpecRow
                    label="类型"
                    value={TYPE_LABELS[vehicle.type] || vehicle.type}
                  />
                  {vehicle.price != null && (
                    <SpecRow
                      label="价格"
                      value={`${vehicle.currency === "USD" ? "$" : "¥"}${vehicle.price.toLocaleString()}`}
                    />
                  )}
                  {vehicle.mileage != null && (
                    <SpecRow
                      label="里程数"
                      value={`${vehicle.mileage.toLocaleString()} km`}
                    />
                  )}
                  {vehicle.exteriorColor && (
                    <SpecRow label="外观颜色" value={vehicle.exteriorColor} />
                  )}
                  {vehicle.interiorColor && (
                    <SpecRow label="内饰颜色" value={vehicle.interiorColor} />
                  )}
                  {vehicle.batteryRange != null && (
                    <SpecRow
                      label="续航里程"
                      value={`${vehicle.batteryRange} km`}
                    />
                  )}
                  {vehicle.batterySize != null && (
                    <SpecRow
                      label="电池容量"
                      value={`${vehicle.batterySize} kWh`}
                    />
                  )}
                  {vehicle.motorType && (
                    <SpecRow label="电机类型" value={vehicle.motorType} />
                  )}
                </tbody>
              </table>
            </div>

            {vehicle.description && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-white mb-3">
                  车辆描述
                </h2>
                <p className="text-zinc-400 text-sm leading-relaxed whitespace-pre-wrap">
                  {vehicle.description}
                </p>
              </div>
            )}

            <button className="w-full sm:w-auto px-8 py-3 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-500 transition">
              联系经销商
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <tr className="border-b border-zinc-800 last:border-0">
      <td className="px-4 py-3 text-zinc-500 w-32">{label}</td>
      <td className="px-4 py-3 text-zinc-200">{value}</td>
    </tr>
  );
}
