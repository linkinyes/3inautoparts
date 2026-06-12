"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SupplierLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await fetch("/api/supplier/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error || "Login failed");
      return;
    }

    router.push("/supplier/dashboard");
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#f5f7fa",
    }}>
      <form onSubmit={handleLogin} style={{
        width: 380,
        padding: 40,
        background: "#fff",
        borderRadius: 12,
        boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
      }}>
        <h1 style={{ textAlign: "center", marginBottom: 8, fontSize: 24 }}>
          Supplier Portal
        </h1>
        <p style={{ textAlign: "center", color: "#666", marginBottom: 32, fontSize: 14 }}>
          Sign in to manage your products
        </p>

        {error && (
          <div style={{
            background: "#fef2f2",
            color: "#dc2626",
            padding: "10px 14px",
            borderRadius: 8,
            marginBottom: 20,
            fontSize: 14,
          }}>
            {error}
          </div>
        )}

        <label style={{ display: "block", marginBottom: 6, fontWeight: 500, fontSize: 14 }}>
          Email
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="supplier@3inautoparts.com"
          required
          style={{
            width: "100%",
            padding: "10px 14px",
            border: "1px solid #ddd",
            borderRadius: 8,
            marginBottom: 18,
            fontSize: 14,
            boxSizing: "border-box",
          }}
        />

        <label style={{ display: "block", marginBottom: 6, fontWeight: 500, fontSize: 14 }}>
          Password
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter password"
          required
          style={{
            width: "100%",
            padding: "10px 14px",
            border: "1px solid #ddd",
            borderRadius: 8,
            marginBottom: 24,
            fontSize: 14,
            boxSizing: "border-box",
          }}
        />

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: "12px",
            background: loading ? "#93c5fd" : "#2563eb",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            fontSize: 16,
            fontWeight: 600,
            cursor: loading ? "not-allowed" : "pointer",
          }}
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>

        <p style={{ marginTop: 24, textAlign: "center", fontSize: 12, color: "#999" }}>
          Demo: supplier@3inautoparts.com / supplier123
        </p>
      </form>
    </div>
  );
}
