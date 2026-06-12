import prisma from "@/lib/db";
import { EpcBrowser } from "./epc-browser";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "电子零件目录 — EPC汽车配件平台",
  description: "按分类浏览新能源汽车原厂配件目录，查看 OEM 编号、品牌、价格及库存信息",
  alternates: { canonical: "/epc" },
  openGraph: {
    title: "电子零件目录 — EPC汽车配件平台",
    description: "按分类浏览新能源汽车原厂配件目录，查看 OEM 编号、品牌、价格及库存信息",
    siteName: "EPC汽车配件平台",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "电子零件目录 — EPC汽车配件平台",
    description: "按分类浏览新能源汽车原厂配件目录，查看 OEM 编号、品牌、价格及库存信息",
  },
};

export default async function EpcPage() {
  const groups = await prisma.partGroup.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      mappings: {
        include: {
          product: {
            select: {
              id: true,
              oem: true,
              name: true,
              brand: true,
              price: true,
              imageUrl: true,
              category: true,
            },
          },
        },
      },
    },
  });

  const plain = groups.map((g) => ({
    id: g.id,
    parentId: g.parentId,
    level: g.level,
    system: g.system,
    subsystem: g.subsystem,
    groupCode: g.groupCode,
    groupName: g.groupName,
    sortOrder: g.sortOrder,
    mappings: g.mappings.map((m) => ({
      id: m.id,
      isPrimary: m.isPrimary,
      product: {
        id: m.product.id,
        oem: m.product.oem,
        name: m.product.name,
        brand: m.product.brand,
        price: m.product.price,
        imageUrl: m.product.imageUrl,
        category: m.product.category,
      },
    })),
  }));

  return <EpcBrowser groups={plain} />;
}
