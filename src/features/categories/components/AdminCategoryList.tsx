"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  deleteCategoryAction,
  setCategoryActiveAction,
} from "@/features/categories/actions/categoryActions";
import { CategoryStatusBadge } from "@/features/categories/components/CategoryStatusBadge";
import type { AdminCategory } from "@/features/categories/types/category";

type StatusFilter = "all" | "active" | "inactive";

export function AdminCategoryList({ categories }: { categories: AdminCategory[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const filteredCategories = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("es");
    return categories.filter((category) => {
      const matchesSearch = !normalizedSearch
        || `${category.name} ${category.slug} ${category.codePrefix}`.toLocaleLowerCase("es").includes(normalizedSearch);
      const matchesStatus = status === "all" || category.isActive === (status === "active");
      return matchesSearch && matchesStatus;
    });
  }, [categories, search, status]);

  return (
    <div>
      <div className="mb-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <label>
          <span className="sr-only">Buscar categorías</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nombre, slug o prefijo" className="w-full rounded-xl border border-brand-secondary/30 bg-white px-4 py-3 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-secondary/20" />
        </label>
        <label>
          <span className="sr-only">Filtrar por estado</span>
          <select value={status} onChange={(event) => setStatus(event.target.value as StatusFilter)} className="w-full rounded-xl border border-brand-secondary/30 bg-white px-4 py-3 text-brand-primary outline-none focus:border-brand-primary">
            <option value="all">Todos los estados</option>
            <option value="active">Activas</option>
            <option value="inactive">Inactivas</option>
          </select>
        </label>
      </div>

      {filteredCategories.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center text-brand-secondary">No se encontraron categorías.</div>
      ) : (
        <div className="grid gap-4">
          {filteredCategories.map((category) => {
            const statusAction = setCategoryActiveAction.bind(null, category.id, !category.isActive);
            const removeAction = deleteCategoryAction.bind(null, category.id);
            const canDelete = category.productCount === 0 && !category.hasCodeHistory;

            return (
              <article key={category.id} className="grid gap-4 rounded-2xl bg-white p-5 shadow-sm lg:grid-cols-[1fr_auto] lg:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-brand-primary">{category.name}</h2>
                    <CategoryStatusBadge isActive={category.isActive} />
                    <span className="rounded-full bg-brand-cream px-2.5 py-1 text-xs font-bold text-brand-primary">{category.codePrefix}</span>
                  </div>
                  <p className="mt-2 text-sm text-brand-secondary">/{category.slug} · Orden: {category.displayOrder} · {category.productCount} producto{category.productCount === 1 ? "" : "s"}</p>
                  {category.description ? <p className="mt-2 text-sm text-brand-secondary">{category.description}</p> : null}
                </div>
                <div className="flex flex-wrap items-center gap-4 lg:justify-end">
                  <Link href={`/admin/categories/${category.id}/edit`} className="text-sm font-semibold text-brand-primary hover:underline">Editar</Link>
                  <form action={statusAction} onSubmit={(event) => {
                    if (!window.confirm(category.isActive ? "¿Desactivar esta categoría?" : "¿Reactivar esta categoría?")) event.preventDefault();
                  }}>
                    <button className={`text-sm font-semibold hover:underline ${category.isActive ? "text-amber-700" : "text-emerald-700"}`}>
                      {category.isActive ? "Desactivar" : "Reactivar"}
                    </button>
                  </form>
                  {canDelete ? (
                    <form action={removeAction} onSubmit={(event) => {
                      if (!window.confirm("¿Eliminar definitivamente esta categoría sin uso?")) event.preventDefault();
                    }}>
                      <button className="text-sm font-semibold text-red-700 hover:underline">Eliminar</button>
                    </form>
                  ) : (
                    <span title="Tiene productos o historial de códigos" className="cursor-not-allowed text-sm font-semibold text-stone-400">Eliminar</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
