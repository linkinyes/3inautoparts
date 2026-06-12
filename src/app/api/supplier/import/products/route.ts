import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/db";
import * as XLSX from "xlsx";

const EXPECTED_COLUMNS = [
  "oem", "name", "description", "category", "brand",
  "price", "qualityGrade", "weightKg", "lengthCm", "widthCm",
  "heightCm", "moq", "warrantyMonths",
];

function normalizeOem(oem: string): string {
  return oem.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

interface ImportRow {
  oem: string;
  name: string;
  description?: string;
  category?: string;
  brand?: string;
  price?: number;
  qualityGrade?: string;
  weightKg?: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  moq?: number;
  warrantyMonths?: number;
}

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

    const duplicates: string[] = [];
    const skipped: string[] = [];
    let imported = 0;
    const total = rows.length;

    for (const row of rows) {
      const oem = String(row["oem"] || "").trim();
      const name = String(row["name"] || "").trim();

      if (!oem || !name) {
        skipped.push(`Row missing oem or name: ${JSON.stringify(row)}`);
        continue;
      }

      const oemNormalized = normalizeOem(oem);

      // Check for duplicate OEM in DB (different from current)
      const existing = await prisma.product.findUnique({ where: { oem } });
      if (existing) {
        duplicates.push(oem);
      }

      // Build data object
      const qualityGradeRaw = row["qualityGrade"] ? String(row["qualityGrade"]).trim() : "";
      const validGrades = ["GENUINE", "OEM_QUALITY", "AFTERMARKET", "ECONOMY", "USED"];
      const qualityGrade = validGrades.includes(qualityGradeRaw)
        ? (qualityGradeRaw as "GENUINE" | "OEM_QUALITY" | "AFTERMARKET" | "ECONOMY" | "USED")
        : undefined;

      const productCreate = {
        oem,
        oemNormalized,
        name,
        description: row["description"] ? String(row["description"]).trim() : undefined,
        category: row["category"] ? String(row["category"]).trim() : undefined,
        brand: row["brand"] ? String(row["brand"]).trim() : undefined,
        price: row["price"] ? parseFloat(String(row["price"])) || undefined : undefined,
        qualityGrade: qualityGrade ?? "AFTERMARKET" as const,
        weightKg: row["weightKg"] ? parseFloat(String(row["weightKg"])) || undefined : undefined,
        lengthCm: row["lengthCm"] ? parseFloat(String(row["lengthCm"])) || undefined : undefined,
        widthCm: row["widthCm"] ? parseFloat(String(row["widthCm"])) || undefined : undefined,
        heightCm: row["heightCm"] ? parseFloat(String(row["heightCm"])) || undefined : undefined,
        moq: row["moq"] ? parseInt(String(row["moq"]), 10) || 1 : 1,
        warrantyMonths: row["warrantyMonths"] ? parseInt(String(row["warrantyMonths"]), 10) || undefined : undefined,
      };

      await prisma.$transaction(async (tx) => {
        // Upsert product
        const product = await tx.product.upsert({
          where: { oem },
          create: productCreate,
          update: {
            name: productCreate.name,
            oemNormalized,
            description: productCreate.description,
            category: productCreate.category,
            brand: productCreate.brand,
            price: productCreate.price,
            qualityGrade: productCreate.qualityGrade,
            weightKg: productCreate.weightKg,
            lengthCm: productCreate.lengthCm,
            widthCm: productCreate.widthCm,
            heightCm: productCreate.heightCm,
            moq: productCreate.moq,
            warrantyMonths: productCreate.warrantyMonths,
          },
        });

        // Create or update SupplierProduct
        await tx.supplierProduct.upsert({
          where: {
            productId_supplierId: {
              productId: product.id,
              supplierId,
            },
          },
          create: {
            productId: product.id,
            supplierId,
            costPrice: productCreate.price || 0,
            stockQty: 0,
          },
          update: {
            costPrice: productCreate.price || undefined,
          },
        });
      });

      imported++;
    }

    return NextResponse.json({
      total,
      imported,
      skipped: skipped.length,
      duplicates,
      skippedDetails: skipped,
    });
  } catch (e) {
    console.error("Import products error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
