import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const cookie = request.headers.get("cookie") || "";
  const match = cookie.match(/epc_token=([^;]+)/);
  const token = match?.[1];
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const session = await verifyToken(token);
  if (!session || session.role !== "SUPPLIER") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const supplierId = session.userId;

  // Verify supplier has access to this product
  const sp = await prisma.supplierProduct.findFirst({
    where: { productId: id, supplierId },
  });
  if (!sp) {
    return NextResponse.json({ error: "Not found or unauthorized" }, { status: 404 });
  }

  try {
    const formData = await request.formData();
    const files = formData.getAll("files") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    const uploadDir = path.join(process.cwd(), "public", "uploads", "products", id);
    await mkdir(uploadDir, { recursive: true });

    const savedImages = [];

    for (const file of files) {
      const ext = path.extname(file.name) || ".jpg";
      const filename = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}${ext}`;
      const filePath = path.join(uploadDir, filename);

      const buffer = Buffer.from(await file.arrayBuffer());
      await writeFile(filePath, buffer);

      const url = `/uploads/products/${id}/${filename}`;

      const image = await prisma.productImage.create({
        data: {
          productId: id,
          url,
          isPrimary: false,
          sortOrder: 0,
        },
      });

      savedImages.push(image);
    }

    return NextResponse.json({ success: true, images: savedImages });
  } catch (e) {
    console.error("Upload images error:", e);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
