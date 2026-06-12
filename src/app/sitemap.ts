import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import prisma from '@/lib/db';

const staticPages = ['', '/epc', '/vin', '/inquiry', '/search'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];

  // Static pages
  for (const locale of routing.locales) {
    for (const page of staticPages) {
      const path = page === '' ? `/${locale}` : `/${locale}${page}`;
      entries.push({
        url: `https://3inautoparts.com${path}`,
        lastModified: new Date(),
        changeFrequency: page === '' ? 'daily' : 'weekly',
        priority: page === '' ? 1 : 0.8,
        alternates: {
          languages: Object.fromEntries(
            routing.locales.map((l) => [l, `https://3inautoparts.com${page === '' ? '/' + l : '/' + l + page}`])
          ),
        },
      });
    }
  }

  // Dynamic product pages
  try {
    const products = await prisma.product.findMany({
      select: { oem: true, updatedAt: true },
      take: 5000,
    });

    for (const product of products) {
      for (const locale of routing.locales) {
        const oemEncoded = encodeURIComponent(product.oem);
        const pagePath = `/products/${oemEncoded}`;
        const path = locale === routing.defaultLocale
          ? pagePath
          : `/${locale}${pagePath}`;
        entries.push({
          url: `https://3inautoparts.com${path}`,
          lastModified: product.updatedAt,
          changeFrequency: 'weekly' as const,
          priority: 0.7,
          alternates: {
            languages: Object.fromEntries(
              routing.locales.map((l) => [
                l,
                `https://3inautoparts.com${l === routing.defaultLocale ? '' : '/' + l}/products/${oemEncoded}`,
              ])
            ),
          },
        });
      }
    }
  } catch {
    // DB not available at build time — skip dynamic entries
  }

  return entries;
}
