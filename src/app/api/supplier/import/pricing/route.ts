import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/db";
import * as XLSX from "xlsx";

export async function POST(request: Request) {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/epc_token=([^;]+)/);
  const token = match?.[1];
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const session = await verifyToken(token);
  if (!session || session.role !== "SUPPLIER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supplierId = session.userId;

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return NextResponse.json({ error: "Excel file has no sheets" }, { status: 400 });
    }

    const sheet = workbook.Sheets[sheetName];
    const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

    const notFound: string[] = [];
    let updated = 0;
    let created = 0;
    const total = rows.length;

    for (const row of rows) {
      const oem = String(row["oem"] || "").trim();
      const costPrice = parseFloat(String(row["costPrice"] || "0"));
      const currency = String(row["currency"] || "CNY").trim();
      const leadTimeDays = parseInt(String(row["leadTimeDays"] || "7"), 10);

      if (!oem || isNaN(costPrice)) {
        notFound.push(`Invalid row: missing oem or costPrice: ${JSON.stringify(row)}`);
        continue;
      }

      // Find product by OEM
      const product = await prisma.product.findUnique({ where: { oem } });
      if (!product) {
        notFound.push(oem);
        continue;
      }

      // Upsert SupplierProduct
      const existing = await prisma.supplierProduct.findUnique({
        where: {
          productId_supplierId: {
            productId: product.id,
            supplierId,
          },
        },
      });

      if (existing) {
        await prisma.supplierProduct.update({
          where: { id: existing.id },
          data: {
            costPrice,
            currency,
            leadTimeDays: isNaN(leadTimeDays) ? undefined : leadTimeDays,
          },
        });
        updated++;
      } else {
        await prisma.supplierProduct.create({
          data: {
            productId: product.id,
            supplierId,
            costPrice,
            currency,
            leadTimeDays: isNaN(leadTimeDays) ? 7 : leadTimeDays,
          },
        });
        created++;
      }
    }

    return NextResponse.json({
      total,
      updated,
      created,
      notFound,
    });
  } catch (e) {
    console.error("Import pricing error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
