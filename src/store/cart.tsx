import React, { createContext, useContext, useMemo, useState } from "react";

export type CartMenuItem = {
  id: string;
  name: string;
  price: number;
  imageUrl?: string;
};

type CartLine = {
  shopId: string;
  item: CartMenuItem;
  qty: number;
};

type CartState = {
  lines: CartLine[];
  addItem: (shopId: string, item: CartMenuItem) => void;
  removeItem: (shopId: string, itemId: string) => void;
  clear: () => void;
  total: number;
  shopIdInCart: string | null;
};

const CartContext = createContext<CartState | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);

  const shopIdInCart = lines.length ? lines[0].shopId : null;

  const addItem = (shopId: string, item: CartMenuItem) => {
    setLines((prev) => {
      // one shop per cart
      if (prev.length > 0 && prev[0].shopId !== shopId) {
        return [{ shopId, item, qty: 1 }];
      }

      const idx = prev.findIndex(
        (l) => l.shopId === shopId && l.item.id === item.id
      );

      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          qty: copy[idx].qty + 1,
        };
        return copy;
      }

      return [...prev, { shopId, item, qty: 1 }];
    });
  };

  const removeItem = (shopId: string, itemId: string) => {
    setLines((prev) => {
      const idx = prev.findIndex(
        (l) => l.shopId === shopId && l.item.id === itemId
      );

      if (idx < 0) return prev;

      const line = prev[idx];

      if (line.qty <= 1) {
        return prev.filter((_, i) => i !== idx);
      }

      const copy = [...prev];
      copy[idx] = {
        ...copy[idx],
        qty: copy[idx].qty - 1,
      };
      return copy;
    });
  };

  const clear = () => setLines([]);

  const total = useMemo(() => {
    return lines.reduce((sum, line) => sum + line.qty * line.item.price, 0);
  }, [lines]);

  const value: CartState = {
    lines,
    addItem,
    removeItem,
    clear,
    total,
    shopIdInCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}