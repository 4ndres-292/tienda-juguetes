"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { AdminActionState } from "@/features/admin/types/admin";
import { categoryFormSchema } from "@/features/categories/schemas/categorySchema";
import {
  createCategory,
  deleteCategory,
  setCategoryActive,
  updateCategory,
} from "@/features/categories/services/categoryService";
import type { CategoryMutationStatus } from "@/features/categories/types/category";

function parseCategoryForm(formData: FormData) {
  return categoryFormSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    codePrefix: formData.get("codePrefix"),
    description: formData.get("description") ?? "",
    isActive: formData.get("isActive"),
    displayOrder: formData.get("displayOrder"),
  });
}

function mutationErrorState(status: CategoryMutationStatus): AdminActionState {
  if (status === "duplicate_slug") {
    return { status: "error", message: "El slug ya está en uso.", fieldErrors: { slug: ["Elige otro slug"] } };
  }
  if (status === "duplicate_prefix") {
    return { status: "error", message: "El prefijo ya está en uso.", fieldErrors: { codePrefix: ["Elige otro prefijo"] } };
  }
  if (status === "prefix_in_use") {
    return { status: "error", message: "El prefijo ya tiene productos o códigos históricos y no puede cambiarse." };
  }
  if (status === "not_found") return { status: "error", message: "La categoría ya no existe." };
  return { status: "error", message: "No se pudo guardar la categoría." };
}

function revalidateCategoryViews() {
  revalidatePath("/admin/categories");
  revalidatePath("/admin/products/new");
  revalidatePath("/admin");
  revalidatePath("/");
}

export async function createCategoryAction(
  _state: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = parseCategoryForm(formData);
  if (!parsed.success) {
    return { status: "error", message: "Revisa los datos ingresados.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const result = await createCategory(parsed.data);
  if (result.status !== "success") return mutationErrorState(result.status);

  revalidateCategoryViews();
  redirect("/admin/categories?created=1");
}

export async function updateCategoryAction(
  categoryId: string,
  _state: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = parseCategoryForm(formData);
  if (!parsed.success) {
    return { status: "error", message: "Revisa los datos ingresados.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const result = await updateCategory(categoryId, parsed.data);
  if (result.status !== "success") return mutationErrorState(result.status);

  revalidateCategoryViews();
  redirect("/admin/categories?updated=1");
}

export async function setCategoryActiveAction(categoryId: string, isActive: boolean): Promise<void> {
  const result = await setCategoryActive(categoryId, isActive);
  if (result.status !== "success") throw new Error("No se pudo cambiar el estado de la categoría");
  revalidateCategoryViews();
}

export async function deleteCategoryAction(categoryId: string): Promise<void> {
  const result = await deleteCategory(categoryId);
  if (result.status === "has_products") throw new Error("La categoría tiene productos asociados");
  if (result.status === "has_code_history") throw new Error("La categoría tiene códigos históricos");
  if (result.status !== "success") throw new Error("No se pudo eliminar la categoría");
  revalidateCategoryViews();
}
