import type { Metadata } from "next";
import SupplierLayoutContent from "./SupplierLayoutContent";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function SupplierLayout({ children }: { children: React.ReactNode }) {
  return <SupplierLayoutContent>{children}</SupplierLayoutContent>;
}
