"use client";

import { useState } from "react";

interface Props {
  productOem: string;
}

export function AddToCartButton({ productOem }: Props) {
  const [added, setAdded] = useState(false);

  function handleAdd() {
    try {
      const raw = localStorage.getItem("epc_cart");
      const cart: string[] = raw ? JSON.parse(raw) : [];
      if (!cart.includes(productOem)) {
        cart.push(productOem);
      }
      localStorage.setItem("epc_cart", JSON.stringify(cart));
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <button
      onClick={handleAdd}
      className={`rounded-lg px-6 py-2.5 text-sm font-semibold transition-colors ${
        added
          ? "bg-green-600 text-white"
          : "bg-primary text-primary-foreground hover:bg-primary hover:brightness-90"
      }`}
    >
      {added ? "已加入" : "加入购物车"}
    </button>
  );
}
