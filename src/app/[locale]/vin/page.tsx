"use client";

import { useState } from "react";
import Image from "next/image";

interface VinVehicle {
  brand?: string;
  model?: string;
  year?: number;
  engineCode?: string;
  bodyStyle?: string;
  wmi?: string;
  vds?: string;
  vis?: string;
  plant?: string;
  serialNumber?: string;
}

interface VinPart {
  id: string;
  oem: string;
  name: string;
  brand: string | null;
  price: number | null;
  imageUrl: string | null;
  category: string | null;
  groupName: string | null;
  groupCode: string | null;
}

interface VinDecodeResult {
  valid: boolean;
  vin: string;
  error?: string;
  vehicle?: VinVehicle;
  vinModelId?: string | null;
  parts?: VinPart[];
}

const EXAMPLE_VINS = [
  "LVVDB21B0RD000000",
  "LC0CE4CB0R0000000",
  "LRW3E7E0XRC000000",
  "LJ1E6A1U0R0000000",
];

export default function VinPage() {
  const [vin, setVin] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VinDecodeResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vin.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/vin-decode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vin: vin.trim() }),
      });
      const data: VinDecodeResult = await res.json();
      setResult(data);
    } catch {
      setError("网络请求失败，请重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50">
      <div className="max-w-5xl mx-auto px-6 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-zinc-900">VIN 查询</h1>
          <p className="text-sm text-zinc-500 mt-1">
            输入 17 位 VIN 码查询车型信息及可用 EPC 零件
          </p>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSubmit} className="mb-8">
          <div className="flex gap-3">
            <input
              type="text"
              value={vin}
              onChange={(e) => setVin(e.target.value.toUpperCase())}
              placeholder="输入 17 位 VIN 码，如 LVVDB21B0RD000000"
              maxLength={17}
              className="flex-1 px-4 py-3 border border-zinc-300 rounded-lg text-sm font-mono placeholder:text-zinc-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
            />
            <button
              type="submit"
              disabled={loading || vin.trim().length !== 17}
              className="px-6 py-3 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? "查询中..." : "查询"}
            </button>
          </div>
          {/* Example VINs */}
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="text-xs text-zinc-400">示例：</span>
            {EXAMPLE_VINS.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  setVin(v);
                  setResult(null);
                  setError(null);
                }}
                className="text-xs text-blue-500 hover:text-blue-700 font-mono bg-blue-50 px-2 py-0.5 rounded"
              >
                {v}
              </button>
            ))}
          </div>
        </form>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-6">
            {error}
          </div>
        )}

        {/* Result Error */}
        {result && !result.valid && (
          <div className="bg-amber-50 border border-amber-200 text-amber-700 px-4 py-3 rounded-lg text-sm mb-6">
            {result.error ?? "无法识别该 VIN"}
          </div>
        )}

        {/* Vehicle Info */}
        {result?.valid && result.vehicle && (
          <section className="bg-white border border-zinc-200 rounded-xl p-6 mb-8">
            <h2 className="font-semibold text-lg text-zinc-900 mb-4">
              车型信息
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              <InfoItem label="品牌" value={result.vehicle.brand} />
              <InfoItem label="车型" value={result.vehicle.model} />
              <InfoItem label="年份" value={result.vehicle.year?.toString()} />
              <InfoItem label="发动机" value={result.vehicle.engineCode} />
              <InfoItem label="车身" value={result.vehicle.bodyStyle} />
              <InfoItem label="WMI" value={result.vehicle.wmi} />
              <InfoItem label="VDS" value={result.vehicle.vds} />
              <InfoItem label="VIS" value={result.vehicle.vis} />
              {result.vehicle.plant && (
                <InfoItem label="工厂" value={result.vehicle.plant} />
              )}
              {result.vehicle.serialNumber && (
                <InfoItem label="序列号" value={result.vehicle.serialNumber} />
              )}
            </div>
          </section>
        )}

        {/* Parts List */}
        {result?.valid && result.parts && result.parts.length > 0 && (
          <section>
            <h2 className="font-semibold text-lg text-zinc-900 mb-4">
              可用 EPC 零件
              <span className="ml-2 text-sm font-normal text-zinc-400">
                共 {result.parts.length} 个
              </span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {result.parts.map((p) => (
                <a
                  key={p.id}
                  href={`/products/${p.oem}`}
                  className="block bg-white border border-zinc-200 rounded-lg p-4 hover:shadow-md hover:border-zinc-300 transition-all"
                >
                  {p.imageUrl && (
                    <div className="aspect-video bg-zinc-100 rounded-md mb-3 overflow-hidden">
                      <Image
                        src={p.imageUrl}
                        alt={p.name}
                        width={400}
                        height={225}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex items-center gap-2 mb-1.5">
                    {p.groupName && (
                      <span className="text-[11px] text-zinc-400 bg-zinc-50 px-1.5 py-0.5 rounded">
                        {p.groupName}
                      </span>
                    )}
                  </div>
                  <h3 className="font-medium text-sm text-zinc-900 mb-2 line-clamp-2">
                    {p.name}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-zinc-500 mb-2">
                    <span className="bg-zinc-100 px-1.5 py-0.5 rounded font-mono text-[11px]">
                      {p.oem}
                    </span>
                    {p.brand && (
                      <span className="bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded">
                        {p.brand}
                      </span>
                    )}
                  </div>
                  {p.price != null && (
                    <p className="text-lg font-semibold text-zinc-900">
                      ¥{p.price.toLocaleString()}
                    </p>
                  )}
                </a>
              ))}
            </div>
          </section>
        )}

        {/* No Parts */}
        {result?.valid && result.parts && result.parts.length === 0 && (
          <div className="text-center py-12 text-zinc-400 text-sm">
            该车型暂无匹配的 EPC 零件
          </div>
        )}
      </div>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <dt className="text-xs text-zinc-400 mb-0.5">{label}</dt>
      <dd className="text-sm font-medium text-zinc-800">
        {value ?? <span className="text-zinc-300">—</span>}
      </dd>
    </div>
  );
}
