"use client";

import Link from "next/link";
import { useActionState } from "react";
import { initialAdminActionState, type AdminActionState } from "@/features/admin/types/admin";
import type { AdminCategory } from "@/features/categories/types/category";

type CategoryFormProps = {
  action: (state: AdminActionState, formData: FormData) => Promise<AdminActionState>;
  category?: AdminCategory;
};

const inputClassName = "mt-2 w-full rounded-xl border border-brand-secondary/40 bg-white px-4 py-3 outline-none transition focus:border-brand-primary focus:ring-2 focus:ring-brand-secondary/20";

function FieldErrors({ messages = [] }: { messages?: string[] }) {
  return messages.map((message) => <p key={message} className="mt-1 text-sm text-red-700">{message}</p>);
}

export function CategoryForm({ action, category }: CategoryFormProps) {
  const [state, formAction, pending] = useActionState(action, initialAdminActionState);
  const prefixIsLocked = Boolean(category && (category.productCount > 0 || category.hasCodeHistory));

  return (
    <form action={formAction} className="space-y-6 rounded-3xl bg-white p-5 shadow-sm sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="text-sm font-semibold text-brand-primary">Nombre</label>
          <input id="name" name="name" required minLength={2} maxLength={80} defaultValue={category?.name} className={inputClassName} />
          <FieldErrors messages={state.fieldErrors?.name} />
        </div>
        <div>
          <label htmlFor="slug" className="text-sm font-semibold text-brand-primary">Slug</label>
          <input id="slug" name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={category?.slug} className={inputClassName} />
          <FieldErrors messages={state.fieldErrors?.slug} />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="codePrefix" className="text-sm font-semibold text-brand-primary">Prefijo de código</label>
          {prefixIsLocked ? <input type="hidden" name="codePrefix" value={category?.codePrefix} /> : null}
          <input id="codePrefix" name={prefixIsLocked ? undefined : "codePrefix"} required={!prefixIsLocked} readOnly={prefixIsLocked} minLength={2} maxLength={5} defaultValue={category?.codePrefix} className={`${inputClassName} uppercase ${prefixIsLocked ? "bg-brand-cream" : ""}`} />
          {prefixIsLocked ? <p className="mt-1 text-xs text-brand-secondary">Bloqueado porque ya existen productos o códigos históricos.</p> : null}
          <FieldErrors messages={state.fieldErrors?.codePrefix} />
        </div>
        <div>
          <label htmlFor="displayOrder" className="text-sm font-semibold text-brand-primary">Orden de visualización</label>
          <input id="displayOrder" name="displayOrder" type="number" min="0" max="9999" required defaultValue={category?.displayOrder ?? 0} className={inputClassName} />
          <FieldErrors messages={state.fieldErrors?.displayOrder} />
        </div>
      </div>

      <div>
        <label htmlFor="description" className="text-sm font-semibold text-brand-primary">Descripción (opcional)</label>
        <textarea id="description" name="description" rows={4} maxLength={500} defaultValue={category?.description ?? ""} className={inputClassName} />
        <FieldErrors messages={state.fieldErrors?.description} />
      </div>

      <label className="flex items-center gap-3 rounded-xl bg-brand-cream p-4 text-sm font-semibold text-brand-primary">
        <input name="isActive" type="checkbox" defaultChecked={category?.isActive ?? true} className="h-5 w-5 accent-brand-primary" />
        Categoría activa y disponible para nuevos productos
      </label>

      {state.message ? <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{state.message}</p> : null}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link href="/admin/categories" className="rounded-xl border border-brand-secondary/30 px-5 py-3 text-center font-semibold text-brand-primary hover:bg-brand-cream">Cancelar</Link>
        <button disabled={pending} className="rounded-xl bg-brand-primary px-6 py-3 font-bold text-white hover:bg-brand-secondary disabled:cursor-wait disabled:opacity-60">
          {pending ? "Guardando…" : category ? "Guardar cambios" : "Crear categoría"}
        </button>
      </div>
    </form>
  );
}
