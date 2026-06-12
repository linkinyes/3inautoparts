import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../src/generated/prisma/client";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// ─── EPC 分组树（7大系统, 32个节点） ──
const partGroupSeeds = [
  // Level 1: 系统
  { level: 1, system: "发动机系统", subsystem: null, groupCode: "ENG", groupName: "发动机系统", sortOrder: 1 },
  { level: 1, system: "底盘系统", subsystem: null, groupCode: "CHASSIS", groupName: "底盘系统", sortOrder: 2 },
  { level: 1, system: "电气系统", subsystem: null, groupCode: "ELEC", groupName: "电气系统", sortOrder: 3 },
  { level: 1, system: "空调系统", subsystem: null, groupCode: "HVAC", groupName: "空调系统", sortOrder: 4 },
  { level: 1, system: "车身系统", subsystem: null, groupCode: "BODY", groupName: "车身系统", sortOrder: 5 },
  { level: 1, system: "电机系统", subsystem: null, groupCode: "MOTOR", groupName: "电机驱动系统", sortOrder: 6 },
  { level: 1, system: "灯光系统", subsystem: null, groupCode: "LIGHT", groupName: "灯光系统", sortOrder: 7 },
  // Level 2: 子系统
  { level: 2, system: "发动机系统", subsystem: "缸体缸盖", groupCode: "ENG-001", groupName: "缸体缸盖组件", sortOrder: 10 },
  { level: 2, system: "发动机系统", subsystem: "曲轴连杆", groupCode: "ENG-002", groupName: "曲轴连杆机构", sortOrder: 11 },
  { level: 2, system: "发动机系统", subsystem: "配气机构", groupCode: "ENG-003", groupName: "配气机构", sortOrder: 12 },
  { level: 2, system: "发动机系统", subsystem: "燃油系统", groupCode: "ENG-004", groupName: "燃油供给系统", sortOrder: 13 },
  { level: 2, system: "底盘系统", subsystem: "悬架系统", groupCode: "CHASSIS-001", groupName: "悬架系统", sortOrder: 20 },
  { level: 2, system: "底盘系统", subsystem: "转向系统", groupCode: "CHASSIS-002", groupName: "转向系统", sortOrder: 21 },
  { level: 2, system: "底盘系统", subsystem: "制动系统", groupCode: "CHASSIS-003", groupName: "制动系统", sortOrder: 22 },
  { level: 2, system: "底盘系统", subsystem: "传动系统", groupCode: "CHASSIS-004", groupName: "传动系统", sortOrder: 23 },
  { level: 2, system: "电气系统", subsystem: "电源系统", groupCode: "ELEC-001", groupName: "电源及充电系统", sortOrder: 30 },
  { level: 2, system: "电气系统", subsystem: "仪表系统", groupCode: "ELEC-002", groupName: "仪表及显示系统", sortOrder: 31 },
  { level: 2, system: "电气系统", subsystem: "控制系统", groupCode: "ELEC-003", groupName: "整车控制系统", sortOrder: 32 },
  { level: 2, system: "空调系统", subsystem: "制冷系统", groupCode: "HVAC-001", groupName: "制冷系统", sortOrder: 40 },
  { level: 2, system: "空调系统", subsystem: "暖风系统", groupCode: "HVAC-002", groupName: "暖风系统", sortOrder: 41 },
  { level: 2, system: "车身系统", subsystem: "前保险杠", groupCode: "BODY-001", groupName: "前保险杠及附件", sortOrder: 50 },
  { level: 2, system: "车身系统", subsystem: "后保险杠", groupCode: "BODY-002", groupName: "后保险杠及附件", sortOrder: 51 },
  { level: 2, system: "车身系统", subsystem: "车门系统", groupCode: "BODY-003", groupName: "车门及附件", sortOrder: 52 },
  { level: 2, system: "电机系统", subsystem: "驱动电机", groupCode: "MOTOR-001", groupName: "驱动电机总成", sortOrder: 60 },
  { level: 2, system: "电机系统", subsystem: "电机控制", groupCode: "MOTOR-002", groupName: "电机控制器", sortOrder: 61 },
  { level: 2, system: "电机系统", subsystem: "电池系统", groupCode: "MOTOR-003", groupName: "动力电池系统", sortOrder: 62 },
  { level: 2, system: "灯光系统", subsystem: "前大灯", groupCode: "LIGHT-001", groupName: "前大灯总成", sortOrder: 70 },
  { level: 2, system: "灯光系统", subsystem: "尾灯", groupCode: "LIGHT-002", groupName: "尾灯总成", sortOrder: 71 },
  { level: 2, system: "灯光系统", subsystem: "雾灯", groupCode: "LIGHT-003", groupName: "雾灯", sortOrder: 72 },
  // Level 3: 子子系统
  { level: 3, system: "灯光系统", subsystem: "前大灯", groupCode: "LIGHT-001-001", groupName: "LED前大灯", sortOrder: 701 },
  { level: 3, system: "灯光系统", subsystem: "前大灯", groupCode: "LIGHT-001-002", groupName: "卤素前大灯", sortOrder: 702 },
  { level: 3, system: "灯光系统", subsystem: "前大灯", groupCode: "LIGHT-001-003", groupName: "前大灯灯泡", sortOrder: 703 },
  { level: 3, system: "灯光系统", subsystem: "尾灯", groupCode: "LIGHT-002-001", groupName: "LED尾灯", sortOrder: 711 },
];

// ─── VIN 车型映射 ──
const vinModelSeeds = [
  { brand: "Chery", model: "Tiggo 8 PRO", year: 2024, vdsPattern: "LVVDB21B", engineCode: "SQRE4T15C", bodyStyle: "SUV" },
  { brand: "Chery", model: "Arrizo 8", year: 2024, vdsPattern: "LVVDB22B", engineCode: "SQRE4T15C", bodyStyle: "轿车" },
  { brand: "Chery", model: "Tiggo 9", year: 2024, vdsPattern: "LVVDB23B", engineCode: "SQRF4J20", bodyStyle: "SUV" },
  { brand: "Chery", model: "iCAR 03", year: 2024, vdsPattern: "LVVDB24B", engineCode: "TZ220XS", bodyStyle: "SUV" },
  { brand: "Chery", model: "Omoda EV", year: 2024, vdsPattern: "LVVDB25B", engineCode: "TZ180XS", bodyStyle: "SUV" },
  { brand: "Chery", model: "Jetour X70", year: 2024, vdsPattern: "LNBDB21B", engineCode: "SQRE4T15C", bodyStyle: "SUV" },
  { brand: "BYD", model: "Seagull", year: 2024, vdsPattern: "LC0CE4CB", engineCode: "TZ180XS", bodyStyle: "轿车" },
  { brand: "BYD", model: "Seal", year: 2024, vdsPattern: "LC0CE4DB", engineCode: "TZ230XS", bodyStyle: "轿车" },
  { brand: "Tesla", model: "Model 3", year: 2024, vdsPattern: "LRW3E7E", engineCode: "3D1", bodyStyle: "轿车" },
  { brand: "NIO", model: "ES6", year: 2024, vdsPattern: "LJ1E6A1U", engineCode: "前160kW/后180kW", bodyStyle: "SUV" },
];

// ─── 零件产品 ──
const productSeeds = [
  { oem: "CHY-HL-001", name: "瑞虎8 PRO 左前大灯总成", brand: "Chery", category: "灯光系统", price: 2800, imageUrl: "https://placehold.co/600x400?text=Tiggo8+PRO+Left+Headlight" },
  { oem: "CHY-HL-002", name: "瑞虎8 PRO 右前大灯总成", brand: "Chery", category: "灯光系统", price: 2800, imageUrl: "https://placehold.co/600x400?text=Tiggo8+PRO+Right+Headlight" },
  { oem: "CHY-HL-003", name: "艾瑞泽8 左前大灯总成", brand: "Chery", category: "灯光系统", price: 2200, imageUrl: "https://placehold.co/600x400?text=Arrizo8+Left+Headlight" },
  { oem: "CHY-HL-004", name: "艾瑞泽8 右前大灯总成", brand: "Chery", category: "灯光系统", price: 2200, imageUrl: "https://placehold.co/600x400?text=Arrizo8+Right+Headlight" },
  { oem: "CHY-HL-005", name: "瑞虎9 左前大灯总成", brand: "Chery", category: "灯光系统", price: 3200, imageUrl: "https://placehold.co/600x400?text=Tiggo9+Left+Headlight" },
  { oem: "CHY-HL-006", name: "瑞虎9 右前大灯总成", brand: "Chery", category: "灯光系统", price: 3200, imageUrl: "https://placehold.co/600x400?text=Tiggo9+Right+Headlight" },
  { oem: "CHY-HL-007", name: "瑞虎8 PRO 左LED尾灯总成", brand: "Chery", category: "灯光系统", price: 1600, imageUrl: "https://placehold.co/600x400?text=Tiggo8+Tail+Light" },
  { oem: "CHY-HL-008", name: "iCAR 03 左前大灯总成", brand: "Chery", category: "灯光系统", price: 3800, imageUrl: "https://placehold.co/600x400?text=iCAR03+Headlight" },
  { oem: "CHY-HL-009", name: "欧萌达EV 左前大灯总成", brand: "Chery", category: "灯光系统", price: 6800, imageUrl: "https://placehold.co/600x400?text=OmodaEV+Headlight" },
  { oem: "CHY-HL-010", name: "捷途X70 左前大灯总成", brand: "Chery", category: "灯光系统", price: 2500, imageUrl: "https://placehold.co/600x400?text=Jetour+X70+Headlight" },
  { oem: "CHY-ENG-001", name: "瑞虎8 PRO 涡轮增压器", brand: "Chery", category: "发动机系统", price: 4200, imageUrl: "https://placehold.co/600x400?text=Turbocharger" },
  { oem: "CHY-ENG-002", name: "瑞虎8 PRO 发动机ECU", brand: "Chery", category: "发动机系统", price: 5600, imageUrl: "https://placehold.co/600x400?text=ECU" },
  { oem: "CHY-CHAS-001", name: "瑞虎8 PRO 前减震器", brand: "Chery", category: "底盘系统", price: 1200, imageUrl: "https://placehold.co/600x400?text=Shock+Absorber" },
  { oem: "CHY-CHAS-002", name: "瑞虎8 PRO 刹车片（前）", brand: "Chery", category: "底盘系统", price: 580, imageUrl: "https://placehold.co/600x400?text=Brake+Pads" },
  { oem: "CHY-ELEC-001", name: "瑞虎8 PRO 仪表总成", brand: "Chery", category: "电气系统", price: 3800, imageUrl: "https://placehold.co/600x400?text=Instrument+Cluster" },
  { oem: "CHY-ELEC-002", name: "瑞虎8 PRO BCM车身控制模块", brand: "Chery", category: "电气系统", price: 2900, imageUrl: "https://placehold.co/600x400?text=BCM" },
  { oem: "CHY-BODY-001", name: "瑞虎8 PRO 前保险杠总成", brand: "Chery", category: "车身系统", price: 1800, imageUrl: "https://placehold.co/600x400?text=Front+Bumper" },
  { oem: "CHY-MOTOR-001", name: "iCAR 03 驱动电机总成", brand: "Chery", category: "电机系统", price: 12500, imageUrl: "https://placehold.co/600x400?text=Drive+Motor" },
  { oem: "CHY-MOTOR-002", name: "欧萌达EV 动力电池模组", brand: "Chery", category: "电机系统", price: 35000, imageUrl: "https://placehold.co/600x400?text=Battery+Pack" },
  { oem: "BYD-ELEC-001", name: "海鸥 12V启动电池", brand: "BYD", category: "电气系统", price: 680, imageUrl: "https://placehold.co/600x400?text=BYD+Battery" },
  { oem: "BYD-LIGHT-001", name: "海豹 左前大灯总成", brand: "BYD", category: "灯光系统", price: 4500, imageUrl: "https://placehold.co/600x400?text=Seal+Headlight" },
  { oem: "TSL-BODY-001", name: "Model 3 前保险杠总成", brand: "Tesla", category: "车身系统", price: 6800, imageUrl: "https://placehold.co/600x400?text=Model3+Bumper" },
  { oem: "TSL-MOTOR-001", name: "Model 3 驱动电机总成", brand: "Tesla", category: "电机系统", price: 18000, imageUrl: "https://placehold.co/600x400?text=Model3+Motor" },
  { oem: "NIO-CHAS-001", name: "ES6 空气悬架总成", brand: "NIO", category: "底盘系统", price: 8500, imageUrl: "https://placehold.co/600x400?text=ES6+Air+Suspension" },
  { oem: "NIO-LIGHT-001", name: "ES6 左前大灯总成", brand: "NIO", category: "灯光系统", price: 5200, imageUrl: "https://placehold.co/600x400?text=ES6+Headlight" },
  { oem: "LI-BODY-001", name: "理想L7 前保险杠总成", brand: "Li Auto", category: "车身系统", price: 4200, imageUrl: "https://placehold.co/600x400?text=L7+Bumper" },
];

// ─── 替换件映射 ──
const crossRefSeeds = [
  { crossOem: "BOSCH-HL-001", crossBrand: "Bosch", crossDescription: "博世前大灯替换件 兼容CHY-HL-001", compatibility: "直接替换" },
  { crossOem: "TRW-CHAS-001", crossBrand: "TRW", crossDescription: "TRW刹车片替换件 兼容CHY-CHAS-002", compatibility: "直接替换" },
  { crossOem: "REMY-MOTOR-001", crossBrand: "Remy", crossDescription: "Remy驱动电机 兼容TSL-MOTOR-001", compatibility: "适配，需调整安装支架" },
];

async function main() {
  // 创建供应商
  let merchant = await prisma.user.findFirst({ where: { email: "supplier@epc-platform.com" } });
  if (!merchant) {
    merchant = await prisma.user.create({
      data: { email: "supplier@epc-platform.com", name: "奇瑞官方配件供应商", role: "MERCHANT" },
    });
  }
  console.log(`供应商: ${merchant.name}`);

  // 清空
  await prisma.partGroupMapping.deleteMany();
  await prisma.partCrossReference.deleteMany();
  await prisma.partApiCache.deleteMany();
  await prisma.partGroup.deleteMany();
  await prisma.inquiry.deleteMany();
  await prisma.product.deleteMany();
  await prisma.vinModel.deleteMany();
  console.log("已清空旧数据");

  // 创建 EPC 分组树
  const groupMap = new Map<string, string>(); // groupCode → id
  for (const g of partGroupSeeds) {
    let parentId: string | null = null;
    if (g.level > 1) {
      // 查找父级
      const parentCode = g.level === 2 ? g.system : g.groupCode.substring(0, g.groupCode.lastIndexOf("-"));
      // 对于 level 2，匹配系统名；level 3 匹配上级 groupCode
      const parent = await prisma.partGroup.findFirst({
        where: g.level === 2 ? { system: parentCode, level: 1 } : { groupCode: parentCode },
      });
      parentId = parent?.id ?? null;
    }
    const created = await prisma.partGroup.create({
      data: {
        system: g.system,
        subsystem: g.subsystem,
        groupCode: g.groupCode,
        groupName: g.groupName,
        level: g.level,
        sortOrder: g.sortOrder,
        parentId,
      },
    });
    groupMap.set(g.groupCode, created.id);
  }
  console.log(`EPC分组: ${groupMap.size} 个节点`);

  // 创建 VIN 车型
  for (const v of vinModelSeeds) {
    await prisma.vinModel.create({ data: v });
  }
  console.log(`VIN车型: ${vinModelSeeds.length} 条`);

  // 创建产品
  const productMap = new Map<string, string>(); // oem → id
  for (const p of productSeeds) {
    const created = await prisma.product.create({ data: p });
    productMap.set(p.oem, created.id);
  }
  console.log(`产品: ${productMap.size} 条`);

  // 创建分组映射 - 灯光类产品 → LIGHT-001（前大灯总成）
  const lightGroupId = groupMap.get("LIGHT-001")!;
  const tailGroupId = groupMap.get("LIGHT-002")!;
  const engGroupId = groupMap.get("ENG-002")!;
  const chasGroupId = groupMap.get("CHASSIS-001")!;
  const elecGroupId = groupMap.get("ELEC-001")!;
  const bodyGroupId = groupMap.get("BODY-001")!;
  const motorGroupId = groupMap.get("MOTOR-001")!;

  const productGroupMapping: Record<string, string> = {
    "CHY-HL-001": lightGroupId, "CHY-HL-002": lightGroupId, "CHY-HL-003": lightGroupId,
    "CHY-HL-004": lightGroupId, "CHY-HL-005": lightGroupId, "CHY-HL-006": lightGroupId,
    "CHY-HL-007": tailGroupId, "CHY-HL-008": lightGroupId, "CHY-HL-009": lightGroupId,
    "CHY-HL-010": lightGroupId, "BYD-LIGHT-001": lightGroupId, "NIO-LIGHT-001": lightGroupId,
    "CHY-ENG-001": engGroupId, "CHY-ENG-002": engGroupId,
    "CHY-CHAS-001": chasGroupId, "CHY-CHAS-002": chasGroupId,
    "CHY-ELEC-001": elecGroupId, "CHY-ELEC-002": elecGroupId, "BYD-ELEC-001": elecGroupId,
    "CHY-BODY-001": bodyGroupId, "TSL-BODY-001": bodyGroupId, "LI-BODY-001": bodyGroupId,
    "CHY-MOTOR-001": motorGroupId, "CHY-MOTOR-002": motorGroupId, "TSL-MOTOR-001": motorGroupId,
  };

  for (const [oem, groupId] of Object.entries(productGroupMapping)) {
    const productId = productMap.get(oem);
    if (productId) {
      await prisma.partGroupMapping.create({
        data: { partGroupId: groupId, productId, isPrimary: true },
      });
    }
  }
  console.log("分组映射已完成");

  // 创建替换件
  for (const ref of crossRefSeeds) {
    let productId: string;
    if (ref.crossOem === "BOSCH-HL-001") productId = productMap.get("CHY-HL-001")!;
    else if (ref.crossOem === "TRW-CHAS-001") productId = productMap.get("CHY-CHAS-002")!;
    else productId = productMap.get("TSL-MOTOR-001")!;
    const { crossOem, crossBrand, crossDescription, compatibility } = ref;
    await prisma.partCrossReference.create({
      data: { productId, crossOem, crossBrand, crossDescription, compatibility },
    });
  }
  console.log(`替换件: ${crossRefSeeds.length} 条`);

  // ─── 供应商 ──
  const supplierSeeds = [
    { name: "环球汽配", company: "Global Auto Parts Ltd", email: "supplier1@example.com", phone: "+86-13800138001", country: "CN" },
    { name: "中东汽配", company: "Middle East Parts Co", email: "supplier2@example.com", phone: "+971-501234567", country: "AE" },
    { name: "东欧汽配", company: "Eastern Euro Auto", email: "supplier3@example.com", phone: "+7-9161234567", country: "RU" },
  ];

  for (const s of supplierSeeds) {
    await prisma.supplier.upsert({
      where: { email: s.email },
      update: s,
      create: s,
    });
  }
  console.log(`供应商: ${supplierSeeds.length} 个`);

  console.log("\nSeed 完成！");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());