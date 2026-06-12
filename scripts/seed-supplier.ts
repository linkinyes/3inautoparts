// Phase 7: Seed a test supplier with password
// Run: npx tsx scripts/seed-supplier.ts

import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hash } from "bcryptjs";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await hash("supplier123", 10);

  // Upsert test supplier
  const supplier = await prisma.supplier.upsert({
    where: { email: "supplier@epc-platform.com" },
    update: { passwordHash },
    create: {
      name: "Demo Supplier",
      company: "Demo Auto Parts Co.",
      email: "supplier@epc-platform.com",
      phone: "+86-13800138000",
      country: "CN",
      passwordHash,
    },
  });

  console.log("Supplier seeded:", supplier.email);

  // Link some existing products to this supplier
  const products = await prisma.product.findMany({ take: 5 });
  for (const p of products) {
    await prisma.supplierProduct.upsert({
      where: { productId_supplierId: { productId: p.id, supplierId: supplier.id } },
      update: {},
      create: {
        productId: p.id,
        supplierId: supplier.id,
        costPrice: Math.round(Math.random() * 500 + 50),
        currency: "CNY",
        stockQty: Math.floor(Math.random() * 100),
        leadTimeDays: Math.floor(Math.random() * 14 + 3),
      },
    });
  }

  console.log(`Linked ${products.length} products to supplier`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  prisma.$disconnect();
  process.exit(1);
});
