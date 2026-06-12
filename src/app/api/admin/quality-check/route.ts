import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

interface QualityIssue {
  productId: string;
  oem: string;
  name: string;
  issue: string;
  severity: "HIGH" | "MEDIUM" | "LOW";
}

export async function GET(_request: NextRequest) {
  try {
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

    // OEM 唯一性检查
    const oemMap = new Map<string, string[]>();
    for (const p of products) {
      if (!oemMap.has(p.oem)) oemMap.set(p.oem, []);
      oemMap.get(p.oem)!.push(p.id);
    }
    for (const [oem, ids] of oemMap) {
      if (ids.length > 1) {
        for (const id of ids) {
          const p = products.find((x) => x.id === id)!;
          issues.push({
            productId: id,
            oem: p.oem,
            name: p.name,
            issue: `OEM 重复（共 ${ids.length} 条）`,
            severity: "HIGH",
          });
        }
      }
    }

    // 图片缺失检查
    for (const p of products) {
      if (!p.imageUrl || p.imageUrl.includes("placehold.co")) {
        issues.push({
          productId: p.id,
          oem: p.oem,
          name: p.name,
          issue: "图片缺失或为占位图",
          severity: "MEDIUM",
        });
      }
    }

    // 品牌关联检查
    for (const p of products) {
      if (!p.brand) {
        issues.push({
          productId: p.id,
          oem: p.oem,
          name: p.name,
          issue: "未填写品牌",
          severity: "MEDIUM",
        });
      }
    }

    // 分类关联检查
    for (const p of products) {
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

    return NextResponse.json({
      total: products.length,
      issues,
      summary: {
        oemDuplicates: [...oemMap.entries()].filter(([, ids]) => ids.length > 1).length,
        missingImages: issues.filter((i) => i.issue.startsWith("图片缺失")).length,
        missingBrand: issues.filter((i) => i.issue === "未填写品牌").length,
        missingCategory: issues.filter((i) => i.issue === "未填写分类").length,
      },
    });
  } catch (error) {
    console.error("Quality check error:", error);
    return NextResponse.json(
      { error: "服务器内部错误" },
      { status: 500 }
    );
  }
}