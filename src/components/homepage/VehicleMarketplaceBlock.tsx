interface Vehicle {
  id: string;
  slug: string;
  brand: string;
  modelName: string;
  year: number;
  type: string;
  price: number | null;
  currency?: string;
  mileage?: number | null;
  batteryRange?: number | null;
  images?: string[];
}

interface VehicleMarketplaceBlockProps {
  vehicles: Vehicle[];
}

const placeholderBrands = [
  { name: "BYD", logo: "/brands/byd.svg" },
  { name: "Tesla", logo: "/brands/tesla.svg" },
  { name: "NIO", logo: "/brands/nio.svg" },
  { name: "Geely", logo: "/brands/geely.svg" },
  { name: "Xpeng", logo: "/brands/xpeng.svg" },
  { name: "Li Auto", logo: "/brands/liauto.svg" },
];

export default function VehicleMarketplaceBlock({ vehicles }: VehicleMarketplaceBlockProps) {
  const typeLabels: Record<string, string> = {
    NEW_EV: "新车",
    USED_EV: "二手车",
    EXPORT_EV: "出口车",
  };

  return (
    <section className="py-16 px-4 bg-zinc-900">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-2">
          <h2 className="text-2xl font-bold text-white">整车市场</h2>
          <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-600/20 text-blue-400 border border-blue-500/30">
            Coming Soon
          </span>
        </div>
        <p className="text-zinc-500 mb-8">全球新能源汽车在线选购、二手车交易及出口服务</p>

        {/* Tabs - visual only */}
        <div className="flex gap-1 mb-6 border-b border-zinc-800">
          {["NEW_EV", "USED_EV", "EXPORT_EV"].map((t) => (
            <button
              key={t}
              className={`px-4 py-2 text-sm font-medium transition border-b-2 ${
                t === "NEW_EV"
                  ? "text-blue-400 border-blue-400"
                  : "text-zinc-500 border-transparent hover:text-zinc-300"
              }`}
            >
              {typeLabels[t] || t}
            </button>
          ))}
        </div>

        {vehicles.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {vehicles.map((v) => (
              <div
                key={v.id}
                className="rounded-xl bg-zinc-800 border border-zinc-700 p-4 hover:border-blue-500/50 transition"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <span className="text-xs text-zinc-500 bg-zinc-900 px-2 py-0.5 rounded">
                      {typeLabels[v.type] || v.type}
                    </span>
                  </div>
                  <span className="text-xs text-zinc-500">{v.year}</span>
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">
                  {v.brand} {v.modelName}
                </h3>
                {v.batteryRange && (
                  <p className="text-xs text-zinc-400 mb-2">续航 {v.batteryRange}km</p>
                )}
                {v.price && (
                  <p className="text-lg font-bold text-blue-400">
                    {v.currency === "USD" ? "$" : "¥"}
                    {v.price.toLocaleString()}
                  </p>
                )}
                {v.mileage && v.mileage > 0 && (
                  <p className="text-xs text-zinc-500 mt-1">{v.mileage.toLocaleString()} km</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {placeholderBrands.map((b) => (
              <div
                key={b.name}
                className="flex flex-col items-center justify-center rounded-xl bg-zinc-800 border border-zinc-700 p-6 gap-2"
              >
                <div className="w-10 h-10 rounded-lg bg-zinc-700 flex items-center justify-center text-zinc-400 text-xs font-bold">
                  {b.name[0]}
                </div>
                <span className="text-xs text-zinc-500">{b.name}</span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <button className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-500 transition cursor-pointer">
            注册为经销商
          </button>
          <button className="px-5 py-2.5 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-300 text-sm font-medium hover:bg-zinc-700 transition cursor-pointer">
            订阅上线通知
          </button>
        </div>
      </div>
    </section>
  );
}
