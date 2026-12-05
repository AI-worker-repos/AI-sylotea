"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartLine {
  productId: number;
  slug: string;
  name: string;
  image: string;
  variantLabel: string;
  price: number;
  qty: number;
}

interface CartStore {
  lines: CartLine[];
  drawerOpen: boolean;
  drawerAutoCloseToken: number | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  addLine: (
    line: Omit<CartLine, "qty"> & { qty?: number },
    options?: { autoClose?: boolean }
  ) => void;
  updateQty: (productId: number, variantLabel: string, qty: number) => void;
  removeLine: (productId: number, variantLabel: string) => void;
  clearCart: () => void;
  totalItems: () => number;
  totalPrice: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      lines: [],
      drawerOpen: false,
      drawerAutoCloseToken: null,
      openDrawer: () => set({ drawerOpen: true, drawerAutoCloseToken: null }),
      closeDrawer: () => set({ drawerOpen: false, drawerAutoCloseToken: null }),
      toggleDrawer: () =>
        set({ drawerOpen: !get().drawerOpen, drawerAutoCloseToken: null }),

      addLine: (line, { autoClose = false } = {}) => {
        set((state) => {
          const drawerAutoCloseToken = autoClose
            ? (state.drawerAutoCloseToken ?? 0) + 1
            : null;
          const idx = state.lines.findIndex(
            (l) =>
              l.productId === line.productId &&
              l.variantLabel === line.variantLabel
          );
          if (idx !== -1) {
            const updated = [...state.lines];
            const newQty = Math.min(
              updated[idx].qty + (line.qty ?? 1),
              20 // MAX_LINE_QTY
            );
            updated[idx] = { ...updated[idx], qty: newQty };
            return { lines: updated, drawerOpen: true, drawerAutoCloseToken };
          }
          // Enforce max lines
          if (state.lines.length >= 15) {
            return { drawerOpen: true, drawerAutoCloseToken }; // silently skip; UI shows max reached
          }
          return {
            lines: [...state.lines, { ...line, qty: Math.min(line.qty ?? 1, 20) }],
            drawerOpen: true,
            drawerAutoCloseToken,
          };
        });
      },

      updateQty: (productId, variantLabel, qty) => {
        set((state) => {
          const clamped = Math.max(1, Math.min(qty, 20));
          if (qty < 1) {
            return {
              lines: state.lines.filter(
                (l) =>
                  !(l.productId === productId && l.variantLabel === variantLabel)
              ),
            };
          }
          return {
            lines: state.lines.map((l) =>
              l.productId === productId && l.variantLabel === variantLabel
                ? { ...l, qty: clamped }
                : l
            ),
          };
        });
      },

      removeLine: (productId, variantLabel) => {
        set((state) => ({
          lines: state.lines.filter(
            (l) =>
              !(l.productId === productId && l.variantLabel === variantLabel)
          ),
        }));
      },

      clearCart: () => set({ lines: [] }),

      totalItems: () => get().lines.reduce((s, l) => s + l.qty, 0),

      totalPrice: () =>
        get().lines.reduce((s, l) => s + l.price * l.qty, 0),
    }),
    {
      name: "sylotea-cart",
      partialize: (state) => ({ lines: state.lines }),
    }
  )
);
