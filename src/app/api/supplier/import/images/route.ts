import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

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
    const productId = formData.get("productId")?.toString();

    if (!productId) {
      return NextResponse.json({ error: "productId is required" }, { status: 400 });
    }

    // Verify supplier has access to this product
    const sp = await prisma.supplierProduct.findUnique({
      where: {
        productId_supplierId: {
          productId,
          supplierId,
        },
      },
    });

    if (!sp) {
      return NextResponse.json({ error: "Product not found or access denied" }, { status: 403 });
    }

    // Collect image files
    const imageFiles: { blob: Blob; filename: string }[] = [];
    for (const [key, value] of formData.entries()) {
      if (key === "images" && value instanceof Blob) {
        // When multiple files are uploaded under the same field name,
        // each entry appears as a separate entry with the same key
        const filename = (value as File).name || `image_${Date.now()}_${Math.random().toString(36).slice(2)}.jpg`;
        imageFiles.push({ blob: value, filename });
      }
    }

    if (imageFiles.length === 0) {
      return NextResponse.json({ error: "No image files uploaded" }, { status: 400 });
    }

    // Create upload directory
    const uploadDir = path.join(process.cwd(), "public", "uploads", "products", productId);
    await mkdir(uploadDir, { recursive: true });

    const images: { id: string; url: string }[] = [];

    for (const { blob, filename } of imageFiles) {
      const buffer = Buffer.from(await blob.arrayBuffer());
      const uniqueName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${filename}`;
      const filePath = path.join(uploadDir, uniqueName);
      await writeFile(filePath, buffer);

      const url = `/uploads/products/${productId}/${uniqueName}`;

      const productImage = await prisma.productImage.create({
        data: {
          productId,
          url,
          sortOrder: 0,
        },
      });

      images.push({ id: productImage.id, url });
    }

    return NextResponse.json({
      uploaded: images.length,
      images,
    });
  } catch (e) {
    console.error("Import images error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
