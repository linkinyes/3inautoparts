import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "EPC汽车配件平台 | 新能源原厂配件在线查询",
  description:
    "EPC汽车配件平台提供新能源原厂配件在线查询与采购服务，覆盖奇瑞、比亚迪、特斯拉、蔚来、理想等主流品牌，支持VIN码解码、OEM编号精准匹配和在线询价。",
  keywords: ["EPC", "汽车配件", "新能源", "原厂配件", "VIN码查询", "OEM", "在线询价"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="h-full">{children}</body>
    </html>
  );
}