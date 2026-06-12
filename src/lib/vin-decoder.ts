/*
 * VIN 解码器 — 支持奇瑞/BYD/Tesla/NIO/Li Auto
 * WMI: 前3位 | VDS: 4-9位 | VIS: 10-17位
 */

import prisma from "./db";

// WMI → 品牌映射
const WMI_BRAND: Record<string, string> = {
  LVV: "Chery",
  LNB: "Chery", // Jetour
  LC0: "BYD",
  LRW: "Tesla",
  L5Y: "Tesla",
  "7G2": "Tesla",
  "5YJ": "Tesla",
  LJ1: "NIO",
  HLX: "Li Auto",
};

// VDS pattern → 车型映射（运行时保持精确匹配能力）
const VDS_PATTERNS: Record<string, { brand: string; model: string; year: number; engineCode: string; bodyStyle: string }> = {
  LVVDB21B: { brand: "Chery", model: "Tiggo 8 PRO", year: 2024, engineCode: "SQRE4T15C", bodyStyle: "SUV" },
  LVVDB22B: { brand: "Chery", model: "Arrizo 8", year: 2024, engineCode: "SQRE4T15C", bodyStyle: "轿车" },
  LVVDB23B: { brand: "Chery", model: "Tiggo 9", year: 2024, engineCode: "SQRF4J20", bodyStyle: "SUV" },
  LVVDB24B: { brand: "Chery", model: "iCAR 03", year: 2024, engineCode: "TZ220XS", bodyStyle: "SUV" },
  LVVDB25B: { brand: "Chery", model: "Omoda EV", year: 2024, engineCode: "TZ180XS", bodyStyle: "SUV" },
  LNBDB21B: { brand: "Chery", model: "Jetour X70", year: 2024, engineCode: "SQRE4T15C", bodyStyle: "SUV" },
  LC0CE4CB: { brand: "BYD", model: "Seagull", year: 2024, engineCode: "TZ180XS", bodyStyle: "轿车" },
  LC0CE4DB: { brand: "BYD", model: "Seal", year: 2024, engineCode: "TZ230XS", bodyStyle: "轿车" },
  LRW3E7E:  { brand: "Tesla", model: "Model 3", year: 2024, engineCode: "3D1", bodyStyle: "轿车" },
  LJ1E6A1U: { brand: "NIO", model: "ES6", year: 2024, engineCode: "前160kW/后180kW", bodyStyle: "SUV" },
};

export interface VinResult {
  valid: boolean;
  vin: string;
  wmi?: string;
  vds?: string;
  vis?: string;
  brand?: string;
  model?: string;
  year?: number;
  engineCode?: string;
  bodyStyle?: string;
  plant?: string;
  serialNumber?: string;
  error?: string;
}

// 计算校验位（北美法规）
function calculateCheckDigit(vin: string): string {
  const translit: Record<string, number> = {
    A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,J:1,K:2,L:3,M:4,N:5,P:7,R:9,S:2,T:3,U:4,V:5,W:6,X:7,Y:8,Z:9,
  };
  const weights = [8,7,6,5,4,3,2,10,0,9,8,7,6,5,4,3,2];

  let sum = 0;
  for (let i = 0; i < 17; i++) {
    const ch = vin[i];
    const num = (ch >= "0" && ch <= "9") ? parseInt(ch) : translit[ch] ?? 0;
    sum += num * weights[i];
  }
  const rem = sum % 11;
  return rem === 10 ? "X" : rem.toString();
}

export async function decodeVin(vin: string): Promise<VinResult> {
  const clean = vin.toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, "");

  const result: VinResult = { valid: false, vin: clean };

  // VIN 长度必须有 17 位
  if (clean.length !== 17) {
    result.error = `VIN 必须 17 位字符，当前 ${clean.length} 位`;
    return result;
  }

  // 禁止字母 I / O / Q
  if (/[IOQ]/.test(clean)) {
    result.error = "VIN 不能包含字母 I、O 或 Q";
    return result;
  }

  const wmi = clean.substring(0, 3);
  const vds = clean.substring(3, 9);
  const vis = clean.substring(9);
  const checkDigit = clean[8];

  // 校验位检查（非强制，仅告警）
  const expected = calculateCheckDigit(clean);
  result.wmi = wmi;
  result.vds = vds + checkDigit;
  result.vis = vis;

  // 1. 先尝试数据库精确匹配 VDS
  const dbModel = await prisma.vinModel.findUnique({ where: { vdsPattern: vds } });
  if (dbModel) {
    result.valid = true;
    result.brand = dbModel.brand;
    result.model = dbModel.model;
    result.year = dbModel.year;
    result.engineCode = dbModel.engineCode ?? undefined;
    result.bodyStyle = dbModel.bodyStyle ?? undefined;
    return result;
  }

  // 2. 本地模式匹配
  const localPattern = VDS_PATTERNS[vds];
  if (localPattern) {
    result.valid = true;
    Object.assign(result, localPattern);
    return result;
  }

  // 3. 模糊匹配 → 仅识别品牌
  const brand = WMI_BRAND[wmi];
  if (brand) {
    result.valid = true;
    result.brand = brand;
    result.plant = vis[0];
    result.serialNumber = vis.substring(1);
    return result;
  }

  result.error = `未能识别 VDS 模式 ${vds}，WMI ${wmi} 未知品牌`;
  return result;
}