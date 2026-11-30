"use client";

import Image from "next/image";
import { useActionState } from "react";
import { initialAdminActionState, type AdminActionState } from "@/features/admin/types/admin";
import type { BusinessSettings } from "@/features/settings/types/businessSettings";

type BusinessSettingsFormProps = {
  action: (state: AdminActionState, formData: FormData) => Promise<AdminActionState>;
  settings: BusinessSettings;
};

const inputClassName = "mt-2 w-full rounded-xl border border-brand-secondary/40 bg-white px-4 py-3 outline-none transition focus:border-brand-primary focus:ring-2 focus:ring-brand-secondary/20";

function FieldErrors({ messages = [] }: { messages?: string[] }) {
  return messages.map((message) => <p key={message} className="mt-1 text-sm text-red-700">{message}</p>);
}

export function BusinessSettingsForm({ action, settings }: BusinessSettingsFormProps) {
  const [state, formAction, pending] = useActionState(action, initialAdminActionState);

  return (
    <form action={formAction} className="space-y-8">
      <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-8">
        <h2 className="text-xl font-bold text-brand-primary">Información comercial</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="businessName" className="text-sm font-semibold text-brand-primary">Nombre comercial</label>
            <input id="businessName" name="businessName" required maxLength={100} defaultValue={settings.businessName} className={inputClassName} />
            <FieldErrors messages={state.fieldErrors?.businessName} />
          </div>
          <div>
            <label htmlFor="whatsappNumber" className="text-sm font-semibold text-brand-primary">Número de WhatsApp</label>
            <input id="whatsappNumber" name="whatsappNumber" inputMode="tel" required defaultValue={settings.whatsappNumber} className={inputClassName} />
            <FieldErrors messages={state.fieldErrors?.whatsappNumber} />
          </div>
        </div>
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-8">
        <h2 className="text-xl font-bold text-brand-primary">Reservas y servicios</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          <div>
            <label htmlFor="giftWrapPrice" className="text-sm font-semibold text-brand-primary">Envoltura (Bs)</label>
            <input id="giftWrapPrice" name="giftWrapPrice" type="number" min="0" max="10000" step="0.01" required defaultValue={settings.giftWrapPrice} className={inputClassName} />
            <FieldErrors messages={state.fieldErrors?.giftWrapPrice} />
          </div>
          <div>
            <label htmlFor="depositPercentage" className="text-sm font-semibold text-brand-primary">Anticipo (%)</label>
            <input id="depositPercentage" name="depositPercentage" type="number" min="0.01" max="100" step="0.01" required defaultValue={settings.depositPercentage} className={inputClassName} />
            <FieldErrors messages={state.fieldErrors?.depositPercentage} />
          </div>
          <div>
            <label htmlFor="reservationExpirationHours" className="text-sm font-semibold text-brand-primary">Vencimiento (horas)</label>
            <input id="reservationExpirationHours" name="reservationExpirationHours" type="number" min="1" max="720" step="1" required defaultValue={settings.reservationExpirationHours} className={inputClassName} />
            <FieldErrors messages={state.fieldErrors?.reservationExpirationHours} />
          </div>
        </div>
        <label className="mt-5 flex items-center gap-3 rounded-xl bg-brand-cream p-4 text-sm font-semibold text-brand-primary">
          <input name="homeDeliveryEnabled" type="checkbox" defaultChecked={settings.homeDeliveryEnabled} className="h-5 w-5 accent-brand-primary" />
          Permitir solicitudes de entrega a domicilio
        </label>
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-8">
        <h2 className="text-xl font-bold text-brand-primary">Instrucciones</h2>
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div>
            <label htmlFor="paymentInstructions" className="text-sm font-semibold text-brand-primary">Instrucciones de pago</label>
            <textarea id="paymentInstructions" name="paymentInstructions" rows={5} maxLength={2000} defaultValue={settings.paymentInstructions ?? ""} className={inputClassName} />
            <FieldErrors messages={state.fieldErrors?.paymentInstructions} />
          </div>
          <div>
            <label htmlFor="deliveryInstructions" className="text-sm font-semibold text-brand-primary">Instrucciones de entrega</label>
            <textarea id="deliveryInstructions" name="deliveryInstructions" rows={5} maxLength={2000} defaultValue={settings.deliveryInstructions ?? ""} className={inputClassName} />
            <FieldErrors messages={state.fieldErrors?.deliveryInstructions} />
          </div>
        </div>
      </section>

      <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-8">
        <h2 className="text-xl font-bold text-brand-primary">QR bancario</h2>
        {settings.bankQrPublicUrl ? (
          <Image src={settings.bankQrPublicUrl} alt="QR bancario configurado" width={220} height={220} className="mt-4 rounded-2xl border border-brand-secondary/20 object-contain" />
        ) : (
          <p className="mt-3 text-brand-secondary">Aún no existe un QR configurado.</p>
        )}
        <p className="mt-3 text-sm text-brand-secondary">La carga y reemplazo seguro se habilitarán en el bloque de gestión de pagos.</p>
      </section>

      {state.message ? (
        <p role={state.status === "error" ? "alert" : "status"} className={`rounded-xl p-4 text-sm font-semibold ${state.status === "error" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"}`}>
          {state.message}
        </p>
      ) : null}

      <div className="flex justify-end">
        <button disabled={pending} className="rounded-xl bg-brand-primary px-6 py-3 font-bold text-white hover:bg-brand-secondary disabled:cursor-wait disabled:opacity-60">
          {pending ? "Guardando…" : "Guardar configuración"}
        </button>
      </div>
    </form>
  );
}
