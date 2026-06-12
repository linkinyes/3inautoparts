import { NextRequest, NextResponse } from "next/server";
import { decodeVin } from "@/lib/vin-decoder";
import prisma from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { vin } = body as { vin?: string };

    if (!vin || typeof vin !== "string" || vin.trim().length === 0) {
      return NextResponse.json({ error: "缺少 VIN 码" }, { status: 400 });
    }

    // 1. 解码 VIN
    const vinResult = await decodeVin(vin.trim());

    if (!vinResult.valid) {
      return NextResponse.json({
        valid: false,
        vin: vinResult.vin,
        error: vinResult.error ?? "VIN 解码失败",
      });
    }

    // 2. 查询数据库中的 VinModel
    const vinModel = await prisma.vinModel.findFirst({
      where: {
        brand: vinResult.brand,
        model: vinResult.model,
      },
    });

    // 3. 通过 PartGroupMapping 直接按 brand 过滤查询零件（避免全表扫描后前端过滤）
    type PartResult = {
      id: string;
      oem: string;
      name: string;
      brand: string | null;
      price: number | null;
      imageUrl: string | null;
      category: string | null;
      groupName: string | null;
      groupCode: string | null;
    };

    let parts: PartResult[] = [];

    if (vinModel && vinResult.brand) {
      // 直接在数据库层面按 brand 过滤，避免 N+1 和全量拉取
      const mappings = await prisma.partGroupMapping.findMany({
        where: {
          product: {
            brand: { equals: vinResult.brand, mode: "insensitive" },
          },
          partGroup: {
            system: {
              in: ["灯光系统", "发动机系统", "底盘系统", "电气系统", "车身系统", "电机系统", "空调系统"],
            },
          },
        },
        include: {
          product: {
            select: {
              id: true,
              oem: true,
              name: true,
              brand: true,
              price: true,
              imageUrl: true,
              category: true,
            },
          },
          partGroup: {
            select: {
              groupName: true,
              groupCode: true,
            },
          },
        },
      });

      parts = mappings.map((m) => ({
        id: m.product.id,
        oem: m.product.oem,
        name: m.product.name,
        brand: m.product.brand,
        price: m.product.price,
        imageUrl: m.product.imageUrl,
        category: m.product.category,
        groupName: m.partGroup.groupName,
        groupCode: m.partGroup.groupCode,
      }));

      // 如果按品牌没匹配到，回退到所有有映射的产品（仍用 include 避免 N+1）
      if (parts.length === 0) {
        const fallbackMappings = await prisma.partGroupMapping.findMany({
          where: {
            partGroup: {
              system: {
                in: ["灯光系统", "发动机系统", "底盘系统", "电气系统", "车身系统", "电机系统", "空调系统"],
              },
            },
          },
          include: {
            product: {
              select: {
                id: true,
                oem: true,
                name: true,
                brand: true,
                price: true,
                imageUrl: true,
                category: true,
              },
            },
            partGroup: {
              select: {
                groupName: true,
                groupCode: true,
              },
            },
          },
        });

        parts = fallbackMappings.map((m) => ({
          id: m.product.id,
          oem: m.product.oem,
          name: m.product.name,
          brand: m.product.brand,
          price: m.product.price,
          imageUrl: m.product.imageUrl,
          category: m.product.category,
          groupName: m.partGroup.groupName,
          groupCode: m.partGroup.groupCode,
        }));
      }
    }

    return NextResponse.json({
      valid: true,
      vin: vinResult.vin,
      vehicle: {
        brand: vinResult.brand,
        model: vinResult.model,
        year: vinResult.year,
        engineCode: vinResult.engineCode,
        bodyStyle: vinResult.bodyStyle,
        wmi: vinResult.wmi,
        vds: vinResult.vds,
        vis: vinResult.vis,
        plant: vinResult.plant,
        serialNumber: vinResult.serialNumber,
      },
      vinModelId: vinModel?.id ?? null,
      parts,
    });
  } catch (error) {
    console.error("VIN decode API error:", error);
    return NextResponse.json(
      { error: "服务器内部错误" },
      { status: 500 }
    );
  }
}
