"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { label: "Dashboard", href: "/supplier/dashboard" },
  { label: "Products", href: "/supplier/products" },
  { label: "Import", href: "/supplier/import" },
  { label: "Orders", href: "/supplier/orders" },
];

export default function SupplierLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Don't show sidebar on login page
  if (pathname?.includes("/supplier/login")) {
    return <>{children}</>;
  }

  const isActive = (href: string) => {
    if (href === "/supplier/dashboard") {
      return pathname === "/supplier/dashboard" || pathname === "/supplier";
    }
    return pathname?.startsWith(href);
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f8fafc" }}>
      {/* Sidebar */}
      <aside style={{
        width: 220,
        background: "#fff",
        borderRight: "1px solid #e2e8f0",
        padding: "24px 0",
        flexShrink: 0,
      }}>
        {/* Logo / Brand */}
        <div style={{
          padding: "0 20px 24px",
          borderBottom: "1px solid #e2e8f0",
          marginBottom: 16,
        }}>
          <Link
            href="/supplier/dashboard"
            style={{
              fontSize: 18,
              fontWeight: 700,
              color: "#1e293b",
              textDecoration: "none",
            }}
          >
            Supplier Portal
          </Link>
        </div>

        {/* Navigation */}
        <nav>
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "10px 20px",
                  fontSize: 14,
                  fontWeight: active ? 600 : 400,
                  color: active ? "#2563eb" : "#475569",
                  background: active ? "#eff6ff" : "transparent",
                  borderRight: active ? "3px solid #2563eb" : "3px solid transparent",
                  textDecoration: "none",
                  transition: "all 0.15s",
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, overflow: "auto" }}>
        {children}
      </main>
    </div>
  );
}
