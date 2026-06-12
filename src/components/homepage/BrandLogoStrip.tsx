import Link from "next/link";

interface BrandLogoStripProps {
  brands: { brandName: string; logoUrl: string | null }[];
}

export default function BrandLogoStrip({ brands }: BrandLogoStripProps) {
  if (!brands || brands.length === 0) return null;

  return (
    <div className="w-full overflow-x-auto scrollbar-hide">
      <div className="flex justify-center flex-wrap gap-3 px-4 py-2">
        {brands.map((b) => (
          <Link
            key={b.brandName}
            href={`/search?brand=${encodeURIComponent(b.brandName)}`}
            className="flex items-center justify-center rounded-lg bg-zinc-800 p-3 hover:bg-zinc-700 transition min-w-[100px] text-center"
          >
            {b.logoUrl ? (
              <img
                src={b.logoUrl}
                alt={b.brandName}
                className="h-5 w-auto object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                  (e.target as HTMLImageElement).nextElementSibling?.classList.remove("hidden");
                }}
              />
            ) : null}
            <span className={b.logoUrl ? "hidden" : "text-sm text-zinc-400"}>{b.brandName}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
