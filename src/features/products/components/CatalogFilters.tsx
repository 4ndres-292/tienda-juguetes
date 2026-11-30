"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { PublicCategory } from "@/features/products/types/product";
import { buildCatalogUrl } from "@/features/products/utils/catalogFilters";

type CatalogFiltersProps = {
  categories: PublicCategory[];
  initialSearch: string;
  selectedCategory: string;
};

export function CatalogFilters({ categories, initialSearch, selectedCategory }: CatalogFiltersProps) {
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch);
  const [pending, startTransition] = useTransition();

  function navigate(categorySlug: string, searchValue = search) {
    startTransition(() => router.push(buildCatalogUrl({
      search: searchValue.trim(),
      categorySlug,
    })));
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate(selectedCategory);
  }

  function resetFilters() {
    setSearch("");
    navigate("", "");
  }

  const hasFilters = Boolean(initialSearch || selectedCategory);

  return (
    <div className="mb-7 space-y-4" aria-busy={pending}>
      <form onSubmit={submitSearch} className="flex flex-col gap-3 sm:flex-row">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Buscar juguetes</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nombre o código"
            maxLength={80}
            className="w-full rounded-xl border border-brand-secondary/30 bg-white px-4 py-3 text-brand-primary outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-secondary/20"
          />
        </label>
        <button disabled={pending} className="rounded-xl bg-brand-primary px-6 py-3 font-bold text-white transition hover:bg-brand-secondary disabled:opacity-60">
          Buscar
        </button>
        {hasFilters ? (
          <button type="button" onClick={resetFilters} disabled={pending} className="rounded-xl border border-brand-secondary/30 bg-white px-5 py-3 font-semibold text-brand-primary hover:bg-brand-cream disabled:opacity-60">
            Restablecer
          </button>
        ) : null}
      </form>

      <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" aria-label="Filtrar por categoría">
        <div className="flex w-max min-w-full gap-2">
          <button type="button" aria-pressed={!selectedCategory} onClick={() => navigate("")} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${!selectedCategory ? "bg-brand-primary text-white" : "bg-brand-cream text-brand-primary hover:bg-brand-secondary/20"}`}>
            Todos
          </button>
          {categories.map((category) => (
            <button key={category.id} type="button" aria-pressed={selectedCategory === category.slug} onClick={() => navigate(category.slug)} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${selectedCategory === category.slug ? "bg-brand-primary text-white" : "bg-brand-cream text-brand-primary hover:bg-brand-secondary/20"}`}>
              {category.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
