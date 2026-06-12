import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { QualityGrade } from "@/generated/prisma/client";

/** OEM 标准化：去除所有非字母数字字符，统一大写 */
function normalizeOem(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

/** 安全解析 QualityGrade 枚举 */
function parseQualityGrade(v: string | undefined): QualityGrade {
  const map: Record<string, QualityGrade> = {
    GENUINE: "GENUINE",
    OEM_QUALITY: "OEM_QUALITY",
    AFTERMARKET: "AFTERMARKET",
    ECONOMY: "ECONOMY",
    USED: "USED",
  };
  if (v && map[v.toUpperCase()]) return map[v.toUpperCase()];
  return "AFTERMARKET";
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { rows, fieldMap } = body as {
      rows: Record<string, string>[];
      fieldMap: Record<string, string>;
    };

    if (!fieldMap.oem || !fieldMap.name) {
      return NextResponse.json(
        { error: "OEM 和 名称 为必选映射字段" },
        { status: 400 }
      );
    }

    // 字段映射
    const mappedRows = rows.map((r) => ({
      oem: String(r[fieldMap.oem] || "").trim(),
      name: String(r[fieldMap.name] || "").trim(),
      brand: fieldMap.brand ? String(r[fieldMap.brand] || "").trim() || null : null,
      category: fieldMap.category ? String(r[fieldMap.category] || "").trim() || null : null,
      price: fieldMap.price ? parseFloat(r[fieldMap.price]) || null : null,
      description: fieldMap.description ? String(r[fieldMap.description] || "").trim() || null : null,
      vehicleModel: fieldMap.vehicleModel ? String(r[fieldMap.vehicleModel] || "").trim() || null : null,
      qualityGrade: fieldMap.qualityGrade ? String(r[fieldMap.qualityGrade] || "").trim() : undefined,
      weightKg: fieldMap.weightKg ? parseFloat(r[fieldMap.weightKg]) || null : null,
      moq: fieldMap.moq ? parseInt(r[fieldMap.moq]) || 1 : 1,
      warrantyMonths: fieldMap.warrantyMonths ? parseInt(r[fieldMap.warrantyMonths]) || null : null,
      imageUrls: fieldMap.imageUrls ? String(r[fieldMap.imageUrls] || "").trim() : "",
    }));

    // 过滤空行
    const validRows = mappedRows.filter((r) => r.oem && r.name);

    let created = 0;
    let skipped = 0;
    const errors: { row: number; oem: string; reason: string }[] = [];

    for (let i = 0; i < validRows.length; i++) {
      const row = validRows[i];
      try {
        // 检查 OEM 唯一性
        const existing = await prisma.product.findUnique({
          where: { oem: row.oem },
        });
        if (existing) {
          skipped++;
          continue;
        }

        const product = await prisma.product.create({
          data: {
            oem: row.oem,
            oemNormalized: normalizeOem(row.oem),
            name: row.name,
            brand: row.brand,
            category: row.category,
            price: row.price ?? null,
            description: row.description,
            qualityGrade: parseQualityGrade(row.qualityGrade),
            weightKg: row.weightKg,
            moq: row.moq,
            warrantyMonths: row.warrantyMonths,
          },
        });

        // 处理图片
        if (row.imageUrls) {
          const urls = row.imageUrls
            .split(/[;,]/)
            .map((u) => u.trim())
            .filter((u) => u.length > 0);
          if (urls.length > 0) {
            await prisma.productImage.createMany({
              data: urls.map((url, idx) => ({
                productId: product.id,
                url,
                isPrimary: idx === 0,
                sortOrder: idx,
              })),
            });
          }
        }

        created++;
      } catch (err: any) {
        errors.push({
          row: i + 1,
          oem: row.oem,
          reason: err?.message || String(err),
        });
      }
    }

    return NextResponse.json({
      total: validRows.length,
      created,
      skipped,
      errors,
    });
  } catch (error) {
    console.error("Import API error:", error);
    return NextResponse.json(
      { error: "服务器内部错误" },
      { status: 500 }
    );
  }
}