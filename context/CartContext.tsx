"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { isSafeImageUrl, isValidUuid } from "@/lib/utils/validation";
import { Product } from "@/types/product";

export interface CartItem {
  product: Product;
  quantity: number;
}

function readCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  const items: unknown = JSON.parse(raw);
  if (!Array.isArray(items)) return [];
  return items.filter(item => {
    const { product, quantity } = item ?? {};
    return isValidUuid(product?.id) && isSafeImageUrl(product.image_url) &&
    typeof (product.name || product.title) === "string" &&
    typeof product.category === "string" &&
    Number.isFinite(product.price) && product.price > 0 &&
    Number.isInteger(quantity) && quantity > 0 && quantity <= 99;
  });
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  refreshProducts: (snapshot: CartItem[], updated: CartItem[]) => void;
  cartCount: number;
  cartSubtotal: number;
  isLoaded: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Storage may be blocked or full. Keep the in-memory cart usable in either case.
  const saved = React.useRef<string | null>(null);
  useEffect(() => {
    function restore(allowLegacy: boolean) {
      try {
        saved.current = localStorage.getItem("aaas_cart");
        const legacy = allowLegacy && saved.current === null ? localStorage.getItem("craftyminds_cart") : null;
        setCart(readCart(saved.current ?? legacy));
      } catch {
        // Ignore corrupted data and keep any current session items.
      }
    }
    restore(true);
    setIsLoaded(true);
    function sync(event: StorageEvent) {
      if (event.key === "aaas_cart" || event.key === null) restore(false);
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    const next = JSON.stringify(cart);
    if (next === saved.current) return;
    try {
      localStorage.setItem("aaas_cart", next);
      saved.current = next;
    } catch {
      // Session-only cart.
    }
  }, [cart, isLoaded]);

  const addToCart = (product: Product, quantity = 1) => {
    if (!Number.isInteger(quantity) || quantity < 1) return;
    setCart((prevCart) => {
      const existingItemIndex = prevCart.findIndex(
        (item) => item.product.id === product.id
      );

      if (existingItemIndex > -1) {
        const newCart = [...prevCart];
        const newQty = Math.min(newCart[existingItemIndex].quantity + quantity, 99);
        newCart[existingItemIndex] = {
          product,
          quantity: newQty
        };
        return newCart;
      } else {
        return [...prevCart, { product, quantity: Math.min(quantity, 99) }];
      }
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prevCart) => prevCart.filter((item) => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1) return;
    const cleanQty = Math.min(quantity, 99);
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.product.id === productId ? { ...item, quantity: cleanQty } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (total, item) => total + item.product.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        refreshProducts: (snapshot, updated) => setCart(current => current === snapshot ? updated : current),
        cartCount,
        cartSubtotal,
        isLoaded,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCartContext() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCartContext must be used within a CartProvider");
  }
  return context;
}
