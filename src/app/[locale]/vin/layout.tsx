import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "VIN码查询 — EPC汽车配件平台",
  description: "输入17位VIN码查询车辆原厂配件信息，支持奇瑞、比亚迪、特斯拉等主流新能源品牌",
  alternates: { canonical: "/vin" },
  openGraph: {
    title: "VIN码查询 — EPC汽车配件平台",
    description: "输入17位VIN码查询车辆原厂配件信息，支持奇瑞、比亚迪、特斯拉等主流新能源品牌",
    siteName: "EPC汽车配件平台",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "VIN码查询 — EPC汽车配件平台",
    description: "输入17位VIN码查询车辆原厂配件信息，支持奇瑞、比亚迪、特斯拉等主流新能源品牌",
  },
};

export default function VinLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
