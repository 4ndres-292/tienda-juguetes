import { Suspense } from "react";
import { requireAdminPage } from "@/features/admin/services/adminAuthService";
import { createCategoryAction } from "@/features/categories/actions/categoryActions";
import { CategoryForm } from "@/features/categories/components/CategoryForm";

async function NewCategoryContent() {
  await requireAdminPage();
  return (
    <>
      <h1 className="text-3xl font-bold text-brand-primary">Nueva categoría</h1>
      <p className="mb-6 mt-2 text-brand-secondary">El prefijo generará los códigos de sus futuros productos.</p>
      <CategoryForm action={createCategoryAction} />
    </>
  );
}

export default function NewCategoryPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="h-[36rem] animate-pulse rounded-3xl bg-white" />}><NewCategoryContent /></Suspense>
    </main>
  );
}
