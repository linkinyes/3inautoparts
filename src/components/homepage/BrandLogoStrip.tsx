import Link from "next/link";

interface BrandLogoStripProps {
  brands: { brandName: string; logoUrl: string | null }[];
}

export default function BrandLogoStrip({ brands }: BrandLogoStripProps) {
  if (!brands || brands.length === 0) return null;

  return (
    <div className="w-full overflow-x-auto scrollbar-hide">
      <div className="flex justify-center flex-wrap gap-2 px-4 py-2">
        {brands.map((b) => (
          <Link
            key={b.brandName}
            href={`/search?brand=${encodeURIComponent(b.brandName)}`}
            className="flex items-center justify-center rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-muted hover:text-primary transition"
          >
            {b.brandName}
          </Link>
        ))}
      </div>
    </div>
  );
}
