import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../src/generated/prisma/client";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// 已有的 3 条替换件 crossOem（来自 seed.ts）
const EXISTING_CROSS_OEMS = new Set([
  "BOSCH-HL-001",
  "TRW-CHAS-001",
  "REMY-MOTOR-001",
]);

interface CrossRefSeed {
  productOem: string; // 关联的产品 OEM
  crossOem: string;
  crossBrand: string;
  crossDescription: string;
  compatibility: string;
}

const crossRefs: CrossRefSeed[] = [
  // ── CHY-HL-001~006: 奇瑞大灯替换件 ──
  // CHY-HL-001: 瑞虎8 PRO 左前大灯总成
  {
    productOem: "CHY-HL-001",
    crossOem: "HEL-TG8-L001",
    crossBrand: "Hella",
    crossDescription: "Hella 左前大灯总成 适配瑞虎8 PRO 2024",
    compatibility: "直接替换",
  },
  {
    productOem: "CHY-HL-001",
    crossOem: "DEP-TG8-L001",
    crossBrand: "Depo",
    crossDescription: "Depo 左前大灯总成 适配瑞虎8 PRO",
    compatibility: "直接替换",
  },
  // CHY-HL-002: 瑞虎8 PRO 右前大灯总成
  {
    productOem: "CHY-HL-002",
    crossOem: "HEL-TG8-R001",
    crossBrand: "Hella",
    crossDescription: "Hella 右前大灯总成 适配瑞虎8 PRO 2024",
    compatibility: "直接替换",
  },
  {
    productOem: "CHY-HL-002",
    crossOem: "TYC-TG8-R001",
    crossBrand: "TYC",
    crossDescription: "TYC 右前大灯总成 适配瑞虎8 PRO",
    compatibility: "直接替换",
  },
  // CHY-HL-003: 艾瑞泽8 左前大灯总成
  {
    productOem: "CHY-HL-003",
    crossOem: "VAL-AR8-L001",
    crossBrand: "Valeo",
    crossDescription: "Valeo 左前大灯总成 适配艾瑞泽8",
    compatibility: "直接替换",
  },
  {
    productOem: "CHY-HL-003",
    crossOem: "DEP-AR8-L001",
    crossBrand: "Depo",
    crossDescription: "Depo 左前大灯总成 适配艾瑞泽8",
    compatibility: "直接替换",
  },
  // CHY-HL-004: 艾瑞泽8 右前大灯总成
  {
    productOem: "CHY-HL-004",
    crossOem: "VAL-AR8-R001",
    crossBrand: "Valeo",
    crossDescription: "Valeo 右前大灯总成 适配艾瑞泽8",
    compatibility: "直接替换",
  },
  // CHY-HL-005: 瑞虎9 左前大灯总成
  {
    productOem: "CHY-HL-005",
    crossOem: "HEL-TG9-L001",
    crossBrand: "Hella",
    crossDescription: "Hella 左前大灯总成 适配瑞虎9",
    compatibility: "直接替换",
  },
  {
    productOem: "CHY-HL-005",
    crossOem: "OSR-TG9-L001",
    crossBrand: "Osram",
    crossDescription: "Osram 左前大灯总成 适配瑞虎9",
    compatibility: "直接替换",
  },
  // CHY-HL-006: 瑞虎9 右前大灯总成
  {
    productOem: "CHY-HL-006",
    crossOem: "HEL-TG9-R001",
    crossBrand: "Hella",
    crossDescription: "Hella 右前大灯总成 适配瑞虎9",
    compatibility: "直接替换",
  },

  // ── CHY-ENG-001: 涡轮增压器 ──
  {
    productOem: "CHY-ENG-001",
    crossOem: "GAR-TG8-TC01",
    crossBrand: "Garrett",
    crossDescription: "Garrett 涡轮增压器 适配瑞虎8 PRO 1.6T",
    compatibility: "直接替换",
  },

  // ── CHY-ENG-002: 发动机ECU ──
  {
    productOem: "CHY-ENG-002",
    crossOem: "BOS-TG8-ECU01",
    crossBrand: "Bosch",
    crossDescription: "Bosch MED17 ECU 适配瑞虎8 PRO",
    compatibility: "需编程匹配",
  },

  // ── CHY-CHAS-001: 前减震器 ──
  {
    productOem: "CHY-CHAS-001",
    crossOem: "KYB-TG8-SH01",
    crossBrand: "KYB",
    crossDescription: "KYB Excel-G 前减震器 适配瑞虎8 PRO",
    compatibility: "直接替换",
  },

  // ── CHY-CHAS-002: 刹车片（前） ──
  {
    productOem: "CHY-CHAS-002",
    crossOem: "BOS-TG8-BP01",
    crossBrand: "Bosch",
    crossDescription: "Bosch 陶瓷刹车片 适配瑞虎8 PRO",
    compatibility: "直接替换",
  },

  // ── CHY-MOTOR-001: 驱动电机总成 ──
  {
    productOem: "CHY-MOTOR-001",
    crossOem: "NSK-ICR-MT01",
    crossBrand: "NSK",
    crossDescription: "NSK 驱动电机总成 适配iCAR 03",
    compatibility: "适配，需调整安装支架",
  },

  // ── CHY-MOTOR-002: 动力电池模组 ──
  {
    productOem: "CHY-MOTOR-002",
    crossOem: "CAT-OMD-BT01",
    crossBrand: "CATL",
    crossDescription: "CATL 动力电池模组 适配欧萌达EV",
    compatibility: "需BMS协议适配",
  },
];

async function main() {
  // 校验：确保没有与已有条目重复的 crossOem
  const allCrossOems = crossRefs.map((r) => r.crossOem);
  const conflictOems = allCrossOems.filter((o) => EXISTING_CROSS_OEMS.has(o));

  if (conflictOems.length > 0) {
    console.error(
      `错误：以下 crossOem 与 seed.ts 已有数据冲突：${conflictOems.join(", ")}`
    );
    process.exit(1);
  }

  // 校验：crossOem 自身不能重复
  const seen = new Set<string>();
  for (const o of allCrossOems) {
    if (seen.has(o)) {
      console.error(`错误：crossOem "${o}" 在种子数据中出现多次`);
      process.exit(1);
    }
    seen.add(o);
  }

  console.log(`校验通过，准备插入 ${crossRefs.length} 条替换件…\n`);

  let inserted = 0;
  let skipped = 0;

  for (const ref of crossRefs) {
    // 查找产品
    const product = await prisma.product.findUnique({
      where: { oem: ref.productOem },
      select: { id: true, name: true },
    });

    if (!product) {
      console.warn(`  跳过: 产品 ${ref.productOem} 不存在`);
      skipped++;
      continue;
    }

    // 检查 crossOem 是否已存在（按 productId + crossOem 唯一）
    const existing = await prisma.partCrossReference.findUnique({
      where: {
        productId_crossOem: {
          productId: product.id,
          crossOem: ref.crossOem,
        },
      },
    });

    if (existing) {
      console.log(`  跳过(已存在): ${ref.crossOem} → ${product.name}`);
      skipped++;
      continue;
    }

    // 插入
    await prisma.partCrossReference.create({
      data: {
        productId: product.id,
        crossOem: ref.crossOem,
        crossBrand: ref.crossBrand,
        crossDescription: ref.crossDescription,
        compatibility: ref.compatibility,
      },
    });

    console.log(`  ✓ ${ref.crossOem} (${ref.crossBrand}) → ${product.name}`);
    inserted++;
  }

  console.log(`\n完成: 成功插入 ${inserted} 条, 跳过 ${skipped} 条`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
