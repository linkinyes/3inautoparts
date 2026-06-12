import { NextResponse } from "next/server";

const FORMATS = {
  products: {
    description: "Bulk product import via Excel (.xlsx)",
    columns: {
      oem: { required: true, type: "string", description: "OEM part number (unique identifier)" },
      name: { required: true, type: "string", description: "Product name/title" },
      description: { required: false, type: "string", description: "Product description" },
      category: { required: false, type: "string", description: "Product category" },
      brand: { required: false, type: "string", description: "Brand name" },
      price: { required: false, type: "number", description: "Unit price" },
      qualityGrade: { required: false, type: "string", description: "Quality grade: GENUINE, OEM_QUALITY, AFTERMARKET, ECONOMY, USED" },
      weightKg: { required: false, type: "number", description: "Weight in kilograms" },
      lengthCm: { required: false, type: "number", description: "Length in centimeters" },
      widthCm: { required: false, type: "number", description: "Width in centimeters" },
      heightCm: { required: false, type: "number", description: "Height in centimeters" },
      moq: { required: false, type: "number", description: "Minimum order quantity" },
      warrantyMonths: { required: false, type: "number", description: "Warranty period in months" },
    },
  },
  images: {
    description: "Upload product images (multipart form, not Excel). Send multipart with fields: images (files) + productId (string).",
    columns: {} as Record<string, { required: boolean; type: string; description: string }>,
  },
  pricing: {
    description: "Bulk pricing import via Excel (.xlsx)",
    columns: {
      oem: { required: true, type: "string", description: "OEM part number (must exist in system)" },
      costPrice: { required: true, type: "number", description: "Supplier cost price" },
      currency: { required: false, type: "string", description: "Currency code, default: CNY" },
      leadTimeDays: { required: false, type: "number", description: "Lead time in days, default: 7" },
    },
  },
  stock: {
    description: "Bulk stock update via Excel (.xlsx)",
    columns: {
      oem: { required: true, type: "string", description: "OEM part number (must exist in system)" },
      stockQty: { required: true, type: "number", description: "Current stock quantity" },
    },
  },
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");

  if (type && type in FORMATS) {
    return NextResponse.json({ type, ...FORMATS[type as keyof typeof FORMATS] });
  }

  return NextResponse.json({
    types: Object.keys(FORMATS),
    formats: FORMATS,
  });
}
