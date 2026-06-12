"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { label: "Dashboard", href: "/admin/dashboard" },
  { label: "Funnel", href: "/admin/analytics/funnel" },
  { label: "Suppliers", href: "/admin/analytics/suppliers" },
  { label: "Products", href: "/admin/analytics/products" },
  { label: "Leads", href: "/admin/analytics/leads" },
  { label: "Supplier Match", href: "/admin/supplier-match" },
];

export default function AdminLayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    return pathname?.startsWith(href);
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f8fafc" }}>
      {/* Sidebar */}
      <aside
        style={{
          width: 220,
          background: "#fff",
          borderRight: "1px solid #e2e8f0",
          padding: "24px 0",
          flexShrink: 0,
        }}
      >
        <div
          style={{
            padding: "0 20px 24px",
            borderBottom: "1px solid #e2e8f0",
            marginBottom: 16,
          }}
        >
          <Link
            href="/admin/dashboard"
            style={{
              fontSize: 18,
              fontWeight: 700,
              color: "#1e293b",
              textDecoration: "none",
            }}
          >
            Admin Panel
          </Link>
        </div>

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

      <main style={{ flex: 1, overflow: "auto" }}>{children}</main>
    </div>
  );
}
