import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireAdminPage } from "@/features/admin/services/adminAuthService";
import { updateCategoryAction } from "@/features/categories/actions/categoryActions";
import { CategoryForm } from "@/features/categories/components/CategoryForm";
import { getAdminCategoryById } from "@/features/categories/services/categoryService";

async function EditCategoryContent({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage();
  const { id } = await params;
  const category = await getAdminCategoryById(id);
  if (!category) notFound();

  return (
    <>
      <h1 className="text-3xl font-bold text-brand-primary">Editar categoría</h1>
      <p className="mb-6 mt-2 text-brand-secondary">Actualiza la información sin alterar los códigos históricos.</p>
      <CategoryForm action={updateCategoryAction.bind(null, category.id)} category={category} />
    </>
  );
}

export default function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="h-[36rem] animate-pulse rounded-3xl bg-white" />}><EditCategoryContent params={params} /></Suspense>
    </main>
  );
}
