import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";

function normalizeOem(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim();
    const page = Math.max(1, parseInt(searchParams.get("page") ?? "1"));
    const pageSize = Math.min(50, Math.max(1, parseInt(searchParams.get("pageSize") ?? "20")));

    if (!q) {
      return NextResponse.json({ error: "请提供搜索关键词 q" }, { status: 400 });
    }

    const keywords = q.split(/\s+/).filter(Boolean);

    // 构建参数和 WHERE 子句
    const params: string[] = [];
    const kwConditions: string[] = [];

    keywords.forEach((kw) => {
      const norm = normalizeOem(kw);
      const pIdx = params.length;

      const parts: string[] = [];

      // oem LIKE
      params.push(kw);
      parts.push(`LOWER(p.oem) LIKE LOWER('%' || $${pIdx + 1} || '%')`);

      // oem_normalized LIKE（仅当归一化后非空）
      if (norm.length > 0) {
        params.push(norm);
        parts.push(`LOWER(COALESCE(p.oem_normalized,'')) LIKE LOWER('%' || $${pIdx + 2} || '%')`);
      }

      // name LIKE
      params.push(kw);
      parts.push(`LOWER(p.name) LIKE LOWER('%' || $${params.length} || '%')`);

      // brand LIKE
      params.push(kw);
      parts.push(`LOWER(COALESCE(p.brand,'')) LIKE LOWER('%' || $${params.length} || '%')`);

      kwConditions.push(`(${parts.join(" OR ")})`);
    });

    const whereClause = kwConditions.join(" AND ");

    // 构建排序打分
    const scoreParts: string[] = [];
    keywords.forEach((kw) => {
      const kwUpper = kw.toUpperCase();
      const safeKw = kwUpper.replace(/'/g, "''");
      const norm = normalizeOem(kw);
      scoreParts.push(`+ CASE WHEN UPPER(p.oem) = '${safeKw}' THEN 100 ELSE 0 END`);
      if (norm.length > 0) {
        const safeNorm = norm.replace(/'/g, "''");
        scoreParts.push(`+ CASE WHEN UPPER(COALESCE(p.oem_normalized,'')) LIKE '%${safeNorm}%' THEN 80 ELSE 0 END`);
      }
      scoreParts.push(`+ CASE WHEN UPPER(p.oem) LIKE '%${safeKw}%' AND UPPER(p.oem) != '${safeKw}' THEN 60 ELSE 0 END`);
      scoreParts.push(`+ CASE WHEN LOWER(p.name) LIKE LOWER('%${kw.replace(/'/g, "''")}%') THEN 40 ELSE 0 END`);
      scoreParts.push(`+ CASE WHEN LOWER(COALESCE(p.brand,'')) LIKE LOWER('%${kw.replace(/'/g, "''")}%') THEN 20 ELSE 0 END`);
    });

    const scoreSQL = scoreParts.join(" ");

    const countSQL = `SELECT COUNT(*)::int as total FROM products p WHERE ${whereClause}`;
    const dataSQL = `
      SELECT p.id, p.oem, p.name, p.description, p.price, p.image_url as "imageUrl",
             p.brand, p.category,
             (0 ${scoreSQL}) as _score
      FROM products p
      WHERE ${whereClause}
      ORDER BY _score DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    const [countResult, dataResult] = await Promise.all([
      prisma.$queryRawUnsafe<{ total: number }[]>(countSQL, ...params),
      prisma.$queryRawUnsafe<any[]>(
        dataSQL,
        ...params,
        pageSize,
        (page - 1) * pageSize
      ),
    ]);

    const total = countResult[0]?.total ?? 0;
    const items = dataResult.map(({ _score, imageUrl, ...rest }) => ({
      ...rest,
      imageUrl: imageUrl ?? null,
    }));

    return NextResponse.json({
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (error) {
    console.error("Search API error:", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}
