import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { verifyToken } from "@/lib/auth";

interface WorkloadEntry {
  supplierId: string;
  name: string;
  company: string | null;
  totalInquiries: number;
  pendingInquiries: number;
  responseRate: number;
  isPreferred: boolean;
}

interface Suggestion {
  type: "ROUTE" | "WARN";
  message: string;
  inquiryId?: string;
  supplierId?: string;
  supplierName?: string;
  reason?: string;
}

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("epc_token")?.value;
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const payload = await verifyToken(token);
    if (!payload || payload.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Get supplier workload from InquiryQuote
    const suppliers = await prisma.supplier.findMany({
      select: {
        id: true,
        name: true,
        company: true,
        supplierProducts: {
          where: { isPreferred: true },
          select: { isPreferred: true },
        },
        quotes: {
          select: {
            inquiryId: true,
            inquiry: { select: { status: true } },
          },
        },
      },
    });

    // Get unmatched inquiries (no quotes)
    const allInquiries = await prisma.inquiry.findMany({
      where: { status: { in: ["PENDING", "PROCESSING"] } },
      include: {
        quotes: { select: { id: true } },
        product: { select: { oem: true, name: true } },
      },
    });

    const unmatchedInquiries = allInquiries.filter((i) => i.quotes.length === 0);

    // Build workload report
    const workload: WorkloadEntry[] = suppliers.map((s) => {
      const totalInquiries = s.quotes.length;
      const pendingInquiries = s.quotes.filter(
        (q) => q.inquiry.status === "PENDING" || q.inquiry.status === "PROCESSING"
      ).length;
      const respondedInquiries = s.quotes.filter(
        (q) =>
          q.inquiry.status !== "PENDING"
      ).length;
      const responseRate =
        totalInquiries > 0 ? respondedInquiries / totalInquiries : 0;
      const isPreferred = s.supplierProducts.length > 0;

      return {
        supplierId: s.id,
        name: s.name,
        company: s.company,
        totalInquiries,
        pendingInquiries,
        responseRate: Math.round(responseRate * 10000) / 100,
        isPreferred,
      };
    });

    // Identify overloaded and underutilized suppliers
    const overloaded = workload.filter((w) => w.pendingInquiries > 10);
    const underutilized = workload.filter(
      (w) => w.totalInquiries < 3 && w.isPreferred
    );

    // Generate suggestions
    const suggestions: Suggestion[] = [];

    // Warn about overloaded
    for (const supplier of overloaded) {
      suggestions.push({
        type: "WARN",
        message: `${supplier.name} has ${supplier.pendingInquiries} pending inquiries (overloaded)`,
        supplierId: supplier.supplierId,
        supplierName: supplier.name,
      });
    }

    // Suggest routing unmatched inquiries to underutilized suppliers
    if (unmatchedInquiries.length > 0 && underutilized.length > 0) {
      for (let i = 0; i < Math.min(unmatchedInquiries.length, 5); i++) {
        const inquiry = unmatchedInquiries[i];
        const supplier = underutilized[i % underutilized.length];
        suggestions.push({
          type: "ROUTE",
          message: `Route inquiry #${inquiry.id.slice(0, 8)} to ${supplier.name} (low workload, preferred supplier)`,
          inquiryId: inquiry.id,
          supplierId: supplier.supplierId,
          supplierName: supplier.name,
          reason: `Low workload (${supplier.totalInquiries} total inquiries), preferred supplier with matching products`,
        });
      }
    }

    // Warn about unmatched inquiries
    if (unmatchedInquiries.length > 0) {
      suggestions.push({
        type: "WARN",
        message: `${unmatchedInquiries.length} inquiries have no quotes yet`,
      });
    }

    return NextResponse.json({
      workloadReport: workload.sort((a, b) => b.totalInquiries - a.totalInquiries),
      unmatchedInquiriesCount: unmatchedInquiries.length,
      overloadedSuppliers: overloaded.length,
      underutilizedSuppliers: underutilized.length,
      suggestions,
    });
  } catch (error) {
    console.error("Lead distribution error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
