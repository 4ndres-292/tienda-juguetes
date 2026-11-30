"use client";

import { useState } from "react";
import type { DeliveryMethod } from "@/features/reservations/schemas/reservationRequestSchema";

type DeliveryMethodSelectorProps = {
  addressErrors?: string[];
  deliveryMethodErrors?: string[];
};

const inputClassName =
  "mt-2 w-full rounded-xl border border-brand-secondary/40 px-4 py-3 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-secondary/20";

export function DeliveryMethodSelector({
  addressErrors = [],
  deliveryMethodErrors = [],
}: DeliveryMethodSelectorProps) {
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("pickup");

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold text-brand-primary">Modalidad de entrega</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-brand-secondary/30 p-4 has-checked:border-brand-primary has-checked:bg-brand-cream">
          <input
            type="radio"
            name="deliveryMethod"
            value="pickup"
            checked={deliveryMethod === "pickup"}
            onChange={() => setDeliveryMethod("pickup")}
            className="h-4 w-4 accent-brand-primary"
          />
          <span>
            <span className="block font-semibold text-brand-primary">Recoger el producto</span>
            <span className="text-xs text-brand-secondary">Coordinaremos el punto de recogida.</span>
          </span>
        </label>
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-brand-secondary/30 p-4 has-checked:border-brand-primary has-checked:bg-brand-cream">
          <input
            type="radio"
            name="deliveryMethod"
            value="delivery"
            checked={deliveryMethod === "delivery"}
            onChange={() => setDeliveryMethod("delivery")}
            className="h-4 w-4 accent-brand-primary"
          />
          <span>
            <span className="block font-semibold text-brand-primary">Solicitar entrega</span>
            <span className="text-xs text-brand-secondary">El costo se coordinará posteriormente.</span>
          </span>
        </label>
      </div>
      {deliveryMethodErrors.map((message) => (
        <p key={message} className="text-sm text-red-700">{message}</p>
      ))}

      {deliveryMethod === "delivery" ? (
        <div>
          <label htmlFor="deliveryAddress" className="text-sm font-semibold text-brand-primary">
            Dirección de entrega
          </label>
          <textarea
            id="deliveryAddress"
            name="deliveryAddress"
            rows={3}
            required
            maxLength={250}
            autoComplete="street-address"
            placeholder="Zona, calle, número y una referencia útil"
            className={inputClassName}
          />
          {addressErrors.map((message) => (
            <p key={message} className="mt-1 text-sm text-red-700">{message}</p>
          ))}
        </div>
      ) : null}
    </fieldset>
  );
}
