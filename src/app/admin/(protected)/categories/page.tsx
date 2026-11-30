import Link from "next/link";
import { Suspense } from "react";
import { requireAdminPage } from "@/features/admin/services/adminAuthService";
import { AdminCategoryList } from "@/features/categories/components/AdminCategoryList";
import { getAdminCategories } from "@/features/categories/services/categoryService";

type CategoriesPageProps = { searchParams: Promise<{ created?: string; updated?: string }> };

async function CategoriesContent({ searchParams }: CategoriesPageProps) {
  await requireAdminPage();
  const [categories, query] = await Promise.all([getAdminCategories(), searchParams]);
  const message = query.created === "1"
    ? "Categoría creada correctamente."
    : query.updated === "1" ? "Categoría actualizada correctamente." : null;

  return (
    <>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-secondary">Organización</p>
          <h1 className="mt-1 text-3xl font-bold text-brand-primary">Categorías</h1>
          <p className="mt-2 text-brand-secondary">Administra nombres, prefijos y disponibilidad.</p>
        </div>
        <Link href="/admin/categories/new" className="rounded-xl bg-brand-primary px-5 py-3 text-center font-bold text-white hover:bg-brand-secondary">Nueva categoría</Link>
      </div>
      {message ? <p role="status" className="mb-6 rounded-xl bg-emerald-50 p-4 font-semibold text-emerald-800">{message}</p> : null}
      <AdminCategoryList categories={categories} />
    </>
  );
}

export default function CategoriesPage(props: CategoriesPageProps) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-white" />}>
        <CategoriesContent {...props} />
      </Suspense>
    </main>
  );
}
