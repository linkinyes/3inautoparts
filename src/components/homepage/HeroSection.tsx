import Link from "next/link";
import BrandLogoStrip from "./BrandLogoStrip";

interface HeroSectionProps {
  brands: { brandName: string; logoUrl: string | null }[];
}

export default function HeroSection({ brands }: HeroSectionProps) {
  return (
    <section className="relative flex flex-col items-center justify-center py-24 px-4 bg-linear-to-b from-card to-background text-center">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(59,130,246,0.12),transparent_70%)]" />
      <div className="relative z-10 max-w-3xl w-full">
        <BrandLogoStrip brands={brands} />

        <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl mt-8">
          新能源原厂配件
          <span className="block text-primary">在线查询与采购平台</span>
        </h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-xl mx-auto">
          覆盖奇瑞、比亚迪、特斯拉、蔚来、理想等主流新能源品牌，OEM 编号精准匹配
        </p>

        <form action="/search" method="GET" className="mt-10 flex gap-3 max-w-xl mx-auto">
          <input
            name="q"
            type="text"
            placeholder="输入 OEM 编号或配件名称…"
            className="flex-1 h-12 rounded-xl bg-card border border-border px-5 text-muted-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/50 focus:border-primary transition"
          />
          <button
            type="submit"
            className="h-12 px-6 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary hover:brightness-90 transition cursor-pointer"
          >
            搜索
          </button>
        </form>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/vin"
            className="inline-flex items-center gap-2 rounded-lg bg-card border border-border px-5 py-2.5 text-sm text-foreground hover:bg-muted hover:text-foreground transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
            </svg>
            VIN 码查询
          </Link>
          <Link
            href="/epc"
            className="inline-flex items-center gap-2 rounded-lg bg-card border border-border px-5 py-2.5 text-sm text-foreground hover:bg-muted hover:text-foreground transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            电子零件目录
          </Link>
          <Link
            href="/inquiry"
            className="inline-flex items-center gap-2 rounded-lg bg-primary/20 border border-primary/30 px-5 py-2.5 text-sm text-primary hover:bg-primary/30 hover:text-primary transition"
          >
            在线询价
          </Link>
        </div>
      </div>
    </section>
  );
}
