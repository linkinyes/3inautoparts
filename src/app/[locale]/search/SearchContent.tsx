"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import Link from "next/link";

interface SearchResult {
  id: string;
  oem: string;
  name: string;
  brand: string | null;
  price: number | null;
  imageUrl: string | null;
  category: string | null;
}

function SearchContentInner() {
  const searchParams = useSearchParams();
  const q = searchParams.get("q") || "";
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!q.trim()) return;
    setLoading(true);
    fetch(`/api/search?q=${encodeURIComponent(q.trim())}`)
      .then((r) => r.json())
      .then((data) => setResults(data.items || []))
      .finally(() => setLoading(false));
  }, [q]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="mb-2 text-2xl font-bold text-foreground">搜索结果</h1>
      <p className="mb-8 text-muted-foreground">
        {q ? `关键词: "${q}"` : "请输入搜索关键词"}
      </p>

      {loading && (
        <div className="py-20 text-center text-muted-foreground">搜索中...</div>
      )}

      {!loading && results.length === 0 && q && (
        <div className="py-20 text-center text-muted-foreground">
          未找到匹配 &ldquo;{q}&rdquo; 的产品
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((p) => (
            <Link
              key={p.id}
              href={`/products/${p.oem}`}
              className="rounded-xl border border-border p-4 transition-all hover:shadow-md"
            >
              <p className="mb-1 text-xs font-medium text-primary">
                {p.brand || "品牌"}
              </p>
              <h3 className="font-semibold text-foreground">{p.name}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{p.oem}</p>
              {p.price != null && (
                <p className="mt-2 font-bold text-red-600">
                  ¥{p.price.toFixed(2)}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function SearchContent() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-muted-foreground">加载中...</div>}>
      <SearchContentInner />
    </Suspense>
  );
}