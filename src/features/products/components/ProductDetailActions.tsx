"use client";

import { useState } from "react";
import type { Product } from "@/features/products/types/product";
import { useReservation } from "@/features/reservations/components/ReservationProvider";

export function ProductDetailActions({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  const { addProduct, items } = useReservation();
  const currentQuantity = items.find((item) => item.productId === product.id)?.quantity ?? 0;
  const isAvailable = product.isActive && product.stock > 0;

  function addToReservation(): void {
    addProduct({
      productId: product.id,
      code: product.code,
      name: product.name,
      price: product.price,
      stock: product.stock,
      imageUrl: product.imageUrl,
      isActive: product.isActive,
    }, quantity);
  }

  return (
    <div className="mt-7">
      <label htmlFor="quantity" className="text-sm font-semibold text-brand-primary">Cantidad</label>
      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          onClick={() => setQuantity((current) => Math.max(1, current - 1))}
          className="grid h-11 w-11 place-items-center rounded-xl border border-brand-secondary/30 text-xl font-bold text-brand-primary"
          aria-label="Disminuir cantidad"
        >−</button>
        <input
          id="quantity"
          type="number"
          min={1}
          max={Math.max(1, product.stock)}
          value={quantity}
          onChange={(event) => setQuantity(Math.min(product.stock, Math.max(1, Number(event.target.value) || 1)))}
          className="h-11 w-20 rounded-xl border border-brand-secondary/30 text-center font-semibold outline-none focus:border-brand-primary"
        />
        <button
          type="button"
          onClick={() => setQuantity((current) => Math.min(product.stock, current + 1))}
          className="grid h-11 w-11 place-items-center rounded-xl border border-brand-secondary/30 text-xl font-bold text-brand-primary"
          aria-label="Aumentar cantidad"
        >+</button>
      </div>
      <button
        type="button"
        onClick={addToReservation}
        disabled={!isAvailable || currentQuantity + quantity > product.stock}
        className="mt-4 w-full rounded-xl bg-brand-primary px-5 py-3 font-bold text-white transition hover:bg-brand-secondary disabled:cursor-not-allowed disabled:bg-stone-300"
      >
        {!isAvailable ? "No disponible" : "Agregar a mi reserva"}
      </button>
      {currentQuantity > 0 ? (
        <p className="mt-2 text-sm text-brand-secondary">Ya tienes {currentQuantity} en tu lista.</p>
      ) : null}
    </div>
  );
}
