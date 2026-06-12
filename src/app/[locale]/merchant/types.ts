export type InquiryStatus = "PENDING" | "PROCESSING" | "QUOTED" | "SHIPPED" | "COMPLETED" | "CANCELLED";

export interface InquiryItem {
  id: string;
  vin: string | null;
  partOem: string | null;
  quantity: number;
  status: string;
  notes: string | null;
  quotedPrice: number | null;
  createdAt: string;
}