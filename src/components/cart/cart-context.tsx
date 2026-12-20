"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { toast } from "@/components/ui/toast";

export interface CartDrawerItem {
  cartItemId: string;
  variantId: string;
  variantSku: string;
  productId: string;
  productSlug: string;
  productName: string;
  packLabel: string;
  sizeSpec: string | null;
  unitsPerPack: number;
  moqPacks: number;
  stockPacks: number;
  hsnCode: string;
  gstRate: number;
  packsQty: number;
  buyerUnitPrice: number;
  baseBuyerPrice: number;
  tierLabel: string;
  savingsPercent: number;
  lineSubtotal: number;
  lineGstAmount: number;
  lineTotal: number;
  image: string | null;
}

export interface CartDrawerPayload {
  items: CartDrawerItem[];
  subtotal: number;
  gstAmount: number;
  shippingCost: number;
  grandTotal: number;
  totalSavings: number;
  totalWeightKg: number;
}

interface AuthUserSummary {
  id: string;
  email: string;
  role: string;
  verified: boolean;
}

interface CartDrawerContextValue {
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  user: AuthUserSummary | null;
  cart: CartDrawerPayload;
  itemCount: number;
  loading: boolean;
  mutatingId: string | null;
  refreshCart: () => Promise<void>;
  updateQuantity: (variantId: string, packsQty: number) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>;
}

const EMPTY_CART: CartDrawerPayload = {
  items: [],
  subtotal: 0,
  gstAmount: 0,
  shippingCost: 0,
  grandTotal: 0,
  totalSavings: 0,
  totalWeightKg: 0,
};

const CartDrawerContext = createContext<CartDrawerContextValue | null>(null);

export function CartDrawerProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [cart, setCart] = useState<CartDrawerPayload>(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [mutatingId, setMutatingId] = useState<string | null>(null);

  const fetchCartForBuyer = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (!res.ok) {
        setCart(EMPTY_CART);
        return;
      }
      const data = await res.json();
      setCart({
        items: Array.isArray(data?.items) ? data.items : [],
        subtotal: Number(data?.subtotal ?? 0),
        gstAmount: Number(data?.gstAmount ?? 0),
        shippingCost: Number(data?.shippingCost ?? 0),
        grandTotal: Number(data?.grandTotal ?? 0),
        totalSavings: Number(data?.totalSavings ?? 0),
        totalWeightKg: Number(data?.totalWeightKg ?? 0),
      });
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshSessionAndCart = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        setUser(null);
        setCart(EMPTY_CART);
        return;
      }
      const data = await res.json();
      const currentUser: AuthUserSummary | null = data?.user ?? null;
      setUser(currentUser);
      if (currentUser?.role === "BUYER") {
        await fetchCartForBuyer();
      } else {
        setCart(EMPTY_CART);
      }
    } catch {
      setUser(null);
      setCart(EMPTY_CART);
    }
  }, [fetchCartForBuyer]);

  useEffect(() => {
    refreshSessionAndCart();
  }, [pathname, refreshSessionAndCart]);

  const openCart = useCallback(() => {
    setIsOpen(true);
    if (user?.role === "BUYER") {
      fetchCartForBuyer();
    }
  }, [user, fetchCartForBuyer]);

  const closeCart = useCallback(() => setIsOpen(false), []);
  const toggleCart = useCallback(() => setIsOpen((prev) => !prev), []);

  const updateQuantity = useCallback(
    async (variantId: string, packsQty: number) => {
      setMutatingId(variantId);
      try {
        const res = await fetch("/api/cart", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ variantId, packsQty }),
        });
        const data = await res.json();
        if (!res.ok) {
          toast.error("Could not update quantity", data?.error || "Please check MOQ and stock limits.");
          return;
        }
        setCart({
          items: Array.isArray(data?.items) ? data.items : [],
          subtotal: Number(data?.subtotal ?? 0),
          gstAmount: Number(data?.gstAmount ?? 0),
          shippingCost: Number(data?.shippingCost ?? 0),
          grandTotal: Number(data?.grandTotal ?? 0),
          totalSavings: Number(data?.totalSavings ?? 0),
          totalWeightKg: Number(data?.totalWeightKg ?? 0),
        });
      } catch {
        toast.error("Network error", "Unable to update cart item right now.");
      } finally {
        setMutatingId(null);
      }
    },
    []
  );

  const removeItem = useCallback(async (variantId: string) => {
    setMutatingId(variantId);
    try {
      const res = await fetch(`/api/cart?variantId=${encodeURIComponent(variantId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Could not remove item", data?.error || "Please try again.");
        return;
      }
      setCart({
        items: Array.isArray(data?.items) ? data.items : [],
        subtotal: Number(data?.subtotal ?? 0),
        gstAmount: Number(data?.gstAmount ?? 0),
        shippingCost: Number(data?.shippingCost ?? 0),
        grandTotal: Number(data?.grandTotal ?? 0),
        totalSavings: Number(data?.totalSavings ?? 0),
        totalWeightKg: Number(data?.totalWeightKg ?? 0),
      });
    } catch {
      toast.error("Network error", "Unable to remove item right now.");
    } finally {
      setMutatingId(null);
    }
  }, []);

  const itemCount = cart.items.reduce((sum, item) => sum + item.packsQty, 0);

  return (
    <CartDrawerContext.Provider
      value={{
        isOpen,
        openCart,
        closeCart,
        toggleCart,
        user,
        cart,
        itemCount,
        loading,
        mutatingId,
        refreshCart: fetchCartForBuyer,
        updateQuantity,
        removeItem,
      }}
    >
      {children}
    </CartDrawerContext.Provider>
  );
}

export function useCartDrawer() {
  const ctx = useContext(CartDrawerContext);
  if (!ctx) {
    throw new Error("useCartDrawer must be used inside CartDrawerProvider");
  }
  return ctx;
}
