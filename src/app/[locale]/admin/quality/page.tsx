import prisma from "@/lib/db";

export const dynamic = "force-dynamic";

interface QualityIssue {
  productId: string;
  oem: string;
  name: string;
  issue: string;
  severity: "HIGH" | "MEDIUM" | "LOW";
}

async function getQualityData() {
  const products = await prisma.product.findMany({
    select: {
      id: true,
      oem: true,
      name: true,
      imageUrl: true,
      brand: true,
      category: true,
    },
  });

  const issues: QualityIssue[] = [];

  // OEM duplicates
  const oemMap = new Map<string, string[]>();
  for (const p of products) {
    if (!oemMap.has(p.oem)) oemMap.set(p.oem, []);
    oemMap.get(p.oem)!.push(p.id);
  }
  for (const [, ids] of oemMap) {
    if (ids.length > 1) {
      for (const id of ids) {
        const p = products.find((x) => x.id === id)!;
        issues.push({
          productId: id,
          oem: p.oem,
          name: p.name,
          issue: "OEM 重复",
          severity: "HIGH",
        });
      }
    }
  }

  for (const p of products) {
    if (!p.imageUrl || p.imageUrl.includes("placehold.co")) {
      issues.push({
        productId: p.id,
        oem: p.oem,
        name: p.name,
        issue: "图片缺失/占位图",
        severity: "MEDIUM",
      });
    }
    if (!p.brand) {
      issues.push({
        productId: p.id,
        oem: p.oem,
        name: p.name,
        issue: "未填写品牌",
        severity: "MEDIUM",
      });
    }
    if (!p.category) {
      issues.push({
        productId: p.id,
        oem: p.oem,
        name: p.name,
        issue: "未填写分类",
        severity: "LOW",
      });
    }
  }

  return { products: products.length, issues };
}

export default async function QualityPage() {
  const data = await getQualityData();
  const severityColors: Record<string, string> = {
    HIGH: "bg-red-900/30 text-red-400 border-red-700",
    MEDIUM: "bg-amber-900/30 text-amber-400 border-amber-700",
    LOW: "bg-blue-900/30 text-primary border-blue-700",
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 py-12">
        <h1 className="text-2xl font-bold text-foreground mb-2">产品质量检查</h1>
        <p className="text-muted-foreground mb-8">
          共检查 {data.products} 条产品，发现 {data.issues.length} 个问题
        </p>

        {data.issues.length === 0 ? (
          <div className="rounded-2xl bg-card border border-border p-12 text-center">
            <p className="text-emerald-400 text-lg font-medium">所有产品数据无质量问题</p>
          </div>
        ) : (
          <div className="rounded-2xl bg-card border border-border overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">OEM</th>
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">产品名称</th>
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">问题</th>
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">严重程度</th>
                </tr>
              </thead>
              <tbody>
                {data.issues.map((issue, i) => (
                  <tr key={i} className="border-b border-border">
                    <td className="py-2.5 px-4 font-mono text-xs text-muted-foreground">{issue.oem}</td>
                    <td className="py-2.5 px-4 text-foreground">{issue.name}</td>
                    <td className="py-2.5 px-4 text-muted-foreground">{issue.issue}</td>
                    <td className="py-2.5 px-4">
                      <span className={`inline-flex text-xs px-2 py-0.5 rounded border ${severityColors[issue.severity]}`}>
                        {issue.severity}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}