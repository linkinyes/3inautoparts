import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import prisma from "@/lib/db";
import { AddToCartButton } from "./AddToCartButton";

export const dynamic = "force-dynamic";

interface ProductPageProps {
  params: Promise<{ locale: string; oem: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { oem: rawOem, locale } = await params;
  const oem = decodeURIComponent(rawOem);

  const product = await prisma.product.findUnique({
    where: { oem },
    select: { name: true, description: true, imageUrl: true, price: true, brand: true, oem: true },
  });

  if (!product) {
    return { title: "产品不存在 — EPC汽车配件平台" };
  }

  const title = `${product.name} (${product.oem}) — EPC汽车配件平台`;
  const description = product.description || `${product.name} — OEM编号 ${product.oem}${product.brand ? `，适用品牌 ${product.brand}` : ''}，在线询价，全球供应商报价`;
  const url = `https://3inautoparts.com/${locale}/products/${encodeURIComponent(oem)}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "EPC汽车配件平台",
      images: product.imageUrl ? [{ url: product.imageUrl, width: 600, height: 400, alt: product.name }] : [],
      locale: locale === "zh" ? "zh_CN" : "en_US",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: product.imageUrl ? [product.imageUrl] : [],
    },
    other: {
      "product:price:amount": String(product.price || ""),
      "product:price:currency": "CNY",
    },
  };
}

interface Props {
  params: Promise<{ locale: string; oem: string }>;
}

export default async function ProductDetailPage({ params }: Props) {
  const { oem: rawOem } = await params;
  const oem = decodeURIComponent(rawOem);

  const product = await prisma.product.findUnique({
    where: { oem },
    include: {
      partCrossReferences: true,
    },
  });

  if (!product) notFound();

  return (
    <>
    <div className="mx-auto max-w-5xl px-4 py-10">
      {/* Breadcrumb */}
      <nav className="mb-6 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-primary">首页</Link>
        <span className="mx-2">/</span>
        <span className="text-foreground">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Image */}
        <div className="flex items-center justify-center rounded-2xl bg-muted p-10">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={product.name}
              width={600}
              height={400}
              className="max-h-96 w-full rounded-xl object-cover"
            />
          ) : (
            <svg className="h-32 w-32 text-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          )}
        </div>

        {/* Info */}
        <div>
          <p className="mb-1 text-sm font-medium text-primary">
            {product.brand || "品牌未标注"}
          </p>
          <h1 className="text-2xl font-bold text-foreground">{product.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            OEM: <span className="font-mono text-foreground">{product.oem}</span>
          </p>

          {product.category && (
            <p className="mt-1 text-sm text-muted-foreground">
              分类: {product.category}
            </p>
          )}

          {product.price != null && (
            <p className="mt-4 text-3xl font-extrabold text-red-600">
              ¥{product.price.toFixed(2)}
            </p>
          )}

          <p className="mt-2 text-sm text-muted-foreground">
            库存:{" "}
            <span
              className={
                product.stock > 0 ? "font-semibold text-green-600" : "text-red-500"
              }
            >
              {product.stock > 0 ? `${product.stock} 件` : "暂时缺货"}
            </span>
          </p>

          {product.description && (
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          )}

          {/* Actions */}
          <div className="mt-8 flex flex-wrap gap-3">
            <AddToCartButton productOem={product.oem} />
            <Link
              href={`/inquiry?oem=${product.oem}`}
              className="rounded-lg border border-blue-600 px-6 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-blue-50"
            >
              发起询价
            </Link>
          </div>
        </div>
      </div>

      {/* Cross References */}
      {product.partCrossReferences.length > 0 && (
        <div className="mt-12">
          <h2 className="mb-4 text-xl font-bold text-foreground">替换件 / 交叉引用</h2>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="px-4 py-3 font-medium text-muted-foreground">OEM</th>
                  <th className="px-4 py-3 font-medium text-muted-foreground">品牌</th>
                  <th className="px-4 py-3 font-medium text-muted-foreground">描述</th>
                  <th className="px-4 py-3 font-medium text-muted-foreground">兼容性</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {product.partCrossReferences.map((ref) => (
                  <tr key={ref.id} className="hover:bg-muted">
                    <td className="px-4 py-3 font-mono text-sm">{ref.crossOem}</td>
                    <td className="px-4 py-3">{ref.crossBrand}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {ref.crossDescription || "-"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {ref.compatibility || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Inquiry CTA */}
      <div className="mt-12 rounded-2xl bg-blue-50 p-8 text-center">
        <h3 className="text-xl font-bold text-blue-900">需要批量采购？</h3>
        <p className="mt-2 text-blue-700">提交询价单，我们将在 24 小时内回复</p>
        <Link
          href={`/inquiry?oem=${product.oem}`}
          className="mt-4 inline-block rounded-lg bg-primary px-8 py-3 font-semibold text-primary-foreground transition-colors hover:bg-primary hover:brightness-90"
        >
          立即询价
        </Link>
      </div>
    </div>

    {/* JSON-LD Structured Data */}
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          description: product.description || "",
          sku: product.oem,
          brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
          offers: product.price ? {
            "@type": "Offer",
            price: product.price,
            priceCurrency: "CNY",
            availability: product.stock > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
          } : undefined,
          image: product.imageUrl || undefined,
        }),
      }}
    />
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "首页", "item": "https://3inautoparts.com" },
            { "@type": "ListItem", "position": 2, "name": "产品", "item": "https://3inautoparts.com/search" },
            { "@type": "ListItem", "position": 3, "name": product.name }
          ]
        }),
      }}
    />
    </>
  );
}
