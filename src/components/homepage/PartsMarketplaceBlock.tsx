import Link from "next/link";

interface PartGroup {
  id: string;
  groupCode: string;
  groupName: string;
  imageUrl?: string | null;
}

interface Product {
  id: string;
  oem: string;
  name: string;
  brand: string | null;
  price: number | null;
  imageUrl?: string | null;
  stock?: number;
  qualityGrade?: string;
  category?: string | null;
}

interface PartsMarketplaceBlockProps {
  brands: string[];
  categories: PartGroup[];
  products: Product[];
}

export default function PartsMarketplaceBlock({ brands, categories, products }: PartsMarketplaceBlockProps) {
  return (
    <section className="py-16 px-4 bg-zinc-950">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-2xl font-bold text-white mb-2">配件市场</h2>
        <p className="text-zinc-500 mb-8">检索全球新能源原厂及优质替换件</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Popular Brands */}
          <div>
            <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4">热门品牌</h3>
            <div className="flex flex-wrap gap-2">
              {brands.slice(0, 12).map((brand) => (
                <Link
                  key={brand}
                  href={`/search?brand=${encodeURIComponent(brand)}`}
                  className="px-3 py-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-sm text-zinc-300 hover:bg-zinc-700 hover:text-white transition"
                >
                  {brand}
                </Link>
              ))}
            </div>
          </div>

          {/* Hot Categories */}
          <div>
            <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4">热门分类</h3>
            <div className="space-y-2">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/epc?group=${cat.groupCode}`}
                  className="flex items-center gap-3 rounded-lg bg-zinc-800 border border-zinc-700 p-3 hover:border-blue-500/50 hover:bg-zinc-700/80 transition"
                >
                  <div className="w-8 h-8 rounded-lg bg-blue-600/10 flex items-center justify-center text-blue-400 shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <span className="text-sm text-zinc-300">{cat.groupName}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Top Products */}
          <div>
            <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4">热门产品</h3>
            <div className="space-y-3">
              {products.map((part) => (
                <Link
                  key={part.id}
                  href={`/products/${part.oem}`}
                  className="flex flex-col rounded-lg bg-zinc-800 border border-zinc-700 p-3 hover:border-blue-500/50 transition"
                >
                  <div className="flex items-start justify-between mb-1">
                    <span className="text-xs font-mono text-zinc-500 bg-zinc-900 px-1.5 py-0.5 rounded">
                      {part.oem}
                    </span>
                    {part.brand && (
                      <span className="text-xs text-zinc-500">{part.brand}</span>
                    )}
                  </div>
                  <h4 className="text-sm font-medium text-zinc-200 line-clamp-2 mb-1">{part.name}</h4>
                  {part.price !== null && (
                    <span className="text-sm font-bold text-blue-400">
                      ¥{part.price.toLocaleString()}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/search"
            className="inline-flex items-center gap-2 text-blue-400 hover:text-blue-300 transition text-sm"
          >
            浏览全部配件 →
          </Link>
        </div>
      </div>
    </section>
  );
}
